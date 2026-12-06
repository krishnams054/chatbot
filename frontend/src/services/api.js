const DEFAULT_API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

export function normalizeApiBaseUrl(apiBaseUrl) {
  return (apiBaseUrl || DEFAULT_API_BASE_URL).replace(/\/+$/, '');
}

export class ApiError extends Error {
  constructor(message, { code = 'API_ERROR', status = 0 } = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

export async function fetchHealth(apiBaseUrl, signal) {
  const url = `${normalizeApiBaseUrl(apiBaseUrl)}/api/health`;
  try {
    const res = await fetch(url, { method: 'GET', signal });
    if (!res.ok) {
      return {
        reachable: false,
        aiConfigured: false,
        provider: 'unknown',
        model: 'unknown',
        voiceFallbackEnabled: false,
      };
    }
    const data = await res.json();
    return {
      reachable: true,
      aiConfigured: Boolean(data?.aiConfigured),
      provider: data?.provider || 'gemini',
      model: data?.model || 'gemini-3.5-flash-lite',
      voiceFallbackEnabled: Boolean(data?.voiceFallbackEnabled),
      sttModel: data?.sttModel || data?.model || 'gemini-3.5-flash-lite',
      ttsModel: data?.ttsModel || 'gemini-2.5-flash-preview-tts',
    };
  } catch {
    return {
      reachable: false,
      aiConfigured: false,
      provider: 'unknown',
      model: 'unknown',
      voiceFallbackEnabled: false,
    };
  }
}

export async function deleteConversationRemote(apiBaseUrl, conversationId) {
  if (!conversationId) return;
  const url = `${normalizeApiBaseUrl(apiBaseUrl)}/api/chat/${encodeURIComponent(conversationId)}`;
  try {
    await fetch(url, { method: 'DELETE' });
  } catch {
    // Backend may be offline while user cleans local history; local deletion still succeeds.
  }
}

function parseSseFrame(rawFrame) {
  let eventName = 'message';
  const dataLines = [];

  for (const line of rawFrame.split(/\r?\n/)) {
    if (!line || line.startsWith(':')) continue;
    if (line.startsWith('event:')) {
      eventName = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trimStart());
    }
  }

  if (dataLines.length === 0) return null;
  const dataStr = dataLines.join('\n');
  try {
    return { event: eventName, data: JSON.parse(dataStr) };
  } catch {
    return { event: eventName, data: { text: dataStr } };
  }
}

/**
 * Streams chat tokens via fetch + ReadableStream SSE over POST /api/chat.
 */
export async function streamChat({
  apiBaseUrl,
  conversationId,
  voiceMode = false,
  messages,
  attachments = [],
  signal,
  onToken,
  onDone,
}) {
  const url = `${normalizeApiBaseUrl(apiBaseUrl)}/api/chat`;

  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      },
      body: JSON.stringify({
        conversationId,
        voiceMode,
        messages: messages.map((m) => ({
          role: m.role,
          content: m.content,
        })),
        attachments: attachments.map((a) => ({
          name: a.name,
          mimeType: a.mimeType,
          data: a.data,
        })),
      }),
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError' || signal?.aborted) {
      throw new ApiError('Generation stopped.', { code: 'ABORTED' });
    }
    throw new ApiError(
      'Unable to reach the FarmGrid AI backend. Verify the server is running and try again.',
      { code: 'NETWORK_ERROR' }
    );
  }

  if (!response.ok) {
    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    throw new ApiError(
      payload?.error?.message || `Server returned status ${response.status}.`,
      {
        code: payload?.error?.code || 'HTTP_ERROR',
        status: response.status,
      }
    );
  }

  if (!response.body) {
    throw new ApiError('Streaming response body is unavailable.', {
      code: 'NO_STREAM_BODY',
    });
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const frames = buffer.split(/\r?\n\r?\n/);
      buffer = frames.pop() || '';

      for (const frame of frames) {
        const parsed = parseSseFrame(frame);
        if (!parsed) continue;

        if (parsed.event === 'token' && typeof parsed.data?.text === 'string') {
          onToken?.(parsed.data.text);
        } else if (parsed.event === 'error') {
          throw new ApiError(
            parsed.data?.message || 'An error occurred while streaming.',
            { code: parsed.data?.code || 'STREAM_ERROR' }
          );
        } else if (parsed.event === 'done') {
          onDone?.(parsed.data);
        }
      }
    }

    // Flush any remaining buffered frame
    if (buffer.trim()) {
      const parsed = parseSseFrame(buffer);
      if (parsed?.event === 'token' && typeof parsed.data?.text === 'string') {
        onToken?.(parsed.data.text);
      } else if (parsed?.event === 'error') {
        throw new ApiError(
          parsed.data?.message || 'An error occurred while streaming.',
          { code: parsed.data?.code || 'STREAM_ERROR' }
        );
      } else if (parsed?.event === 'done') {
        onDone?.(parsed.data);
      }
    }
  } catch (err) {
    if (err?.name === 'AbortError' || signal?.aborted) {
      throw new ApiError('Generation stopped.', { code: 'ABORTED' });
    }
    if (err instanceof ApiError) {
      throw err;
    }
    throw new ApiError(
      'Connection interrupted while streaming response. Please try again.',
      { code: 'STREAM_INTERRUPTED' }
    );
  } finally {
    reader.releaseLock();
  }
}

