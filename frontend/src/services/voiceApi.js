import { ApiError, normalizeApiBaseUrl } from './api.js';

const MAX_CACHE_ENTRIES = 30;
const ttsAudioCache = new Map();

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const idx = dataUrl.indexOf(',');
      resolve(idx >= 0 ? dataUrl.slice(idx + 1) : '');
    };
    reader.onerror = () => reject(new Error('Failed to encode audio recording.'));
    reader.readAsDataURL(blob);
  });
}

export async function transcribeAudio({
  apiBaseUrl,
  audioBlob,
  durationSeconds,
  language = 'auto',
  signal,
}) {
  const url = `${normalizeApiBaseUrl(apiBaseUrl)}/api/voice/transcribe`;
  const audioBase64 = await blobToBase64(audioBlob);

  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        audioBase64,
        mimeType: audioBlob.type || 'audio/webm',
        durationSeconds,
        language,
      }),
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError' || signal?.aborted) {
      throw new ApiError('Transcription cancelled.', { code: 'ABORTED' });
    }
    throw new ApiError(
      'Unable to reach the voice transcription server. Check your connection and try again.',
      { code: 'NETWORK_ERROR' }
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw new ApiError(
      payload?.error?.message || `Transcription failed (status ${response.status}).`,
      {
        code: payload?.error?.code || 'TRANSCRIBE_ERROR',
        status: response.status,
      }
    );
  }

  return {
    text: payload?.text || '',
    detectedLanguage: payload?.detectedLanguage || 'en-IN',
  };
}

export async function synthesizeSpeech({
  apiBaseUrl,
  text,
  language = 'en-IN',
  voiceName,
  signal,
}) {
  const cacheKey = `${language}::${voiceName || 'default'}::${text}`;
  const cachedBlob = ttsAudioCache.get(cacheKey);
  if (cachedBlob) {
    return cachedBlob;
  }

  const url = `${normalizeApiBaseUrl(apiBaseUrl)}/api/voice/speak`;

  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text,
        language,
        ...(voiceName ? { voiceName } : {}),
      }),
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError' || signal?.aborted) {
      throw new ApiError('Speech generation cancelled.', { code: 'ABORTED' });
    }
    throw new ApiError(
      'Unable to reach the voice synthesis server. Check your connection and try again.',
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
      payload?.error?.message || `Speech synthesis failed (status ${response.status}).`,
      {
        code: payload?.error?.code || 'SPEAK_ERROR',
        status: response.status,
      }
    );
  }

  const blob = await response.blob();
  if (ttsAudioCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = ttsAudioCache.keys().next().value;
    ttsAudioCache.delete(oldestKey);
  }
  ttsAudioCache.set(cacheKey, blob);

  return blob;
}

