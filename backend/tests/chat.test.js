import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../server.js';
import { createAIProvider } from '../services/ai/index.js';
import { AIProvider } from '../services/ai/provider.js';
import {
  GeminiProvider,
  buildGeminiContents,
  mapGeminiError,
} from '../services/ai/geminiProvider.js';
import {
  BASE_SYSTEM_PROMPT,
  FARMGRID_PLATFORM_CONTEXT,
  VOICE_MODE_INSTRUCTION,
  buildSystemPrompt,
} from '../services/systemPrompt.js';
import { parseSampleRate, wrapPcmAsWav } from '../utils/wav.js';

function startServer(app) {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

test('System prompt includes required FarmGrid AI instructions, platform context, and optional voiceMode', () => {
  const prompt = buildSystemPrompt('How does FarmGrid work?');
  assert.ok(prompt.includes(BASE_SYSTEM_PROMPT));
  assert.ok(prompt.includes(FARMGRID_PLATFORM_CONTEXT));
  assert.ok(!prompt.includes(VOICE_MODE_INSTRUCTION));
  assert.ok(prompt.includes('reply ONLY in English'));

  const voicePrompt = buildSystemPrompt('How does FarmGrid work?', { voiceMode: true });
  assert.ok(voicePrompt.includes(VOICE_MODE_INSTRUCTION));
  assert.ok(buildSystemPrompt('मैं क्या उगाऊँ?').includes('Hindi'));
  assert.ok(buildSystemPrompt('ನಾನು ಯಾವ ಬೆಳೆ ಬೆಳೆಯಲಿ?').includes('Kannada'));
  assert.ok(buildSystemPrompt('நான் என்ன பயிர் செய்யலாம்?').includes('Tamil'));
  assert.ok(buildSystemPrompt('నేను ఏ పంట వేయాలి?').includes('Telugu'));
  assert.ok(buildSystemPrompt('আমি কী চাষ করব?').includes('Bengali'));
});

test('Provider factory selects GeminiProvider with voice models and rejects unknown providers', () => {
  const provider = createAIProvider({
    AI_PROVIDER: 'gemini',
    GEMINI_API_KEY: 'test-key',
    GEMINI_MODEL: 'gemini-3.5-flash-lite',
    GEMINI_STT_MODEL: 'gemini-3.5-flash-lite',
    GEMINI_TTS_MODEL: 'gemini-2.5-flash-preview-tts',
    VOICE_FALLBACK_ENABLED: 'true',
  });
  const info = provider.getInfo();
  assert.equal(info.provider, 'gemini');
  assert.equal(info.aiConfigured, true);
  assert.equal(info.voiceFallbackEnabled, true);
  assert.equal(info.ttsModel, 'gemini-2.5-flash-preview-tts');

  assert.throws(() => createAIProvider({ AI_PROVIDER: 'other' }), {
    code: 'UNSUPPORTED_AI_PROVIDER',
  });
});

test('Base AIProvider returns VOICE_NOT_SUPPORTED for transcribe and synthesize', async () => {
  const custom = new AIProvider('custom-mock');
  await assert.rejects(() => custom.transcribe({}), { code: 'VOICE_NOT_SUPPORTED' });
  await assert.rejects(() => custom.synthesize({}), { code: 'VOICE_NOT_SUPPORTED' });
});

test('wrapPcmAsWav adds a valid 44-byte RIFF/WAVE header and preserves existing WAV', () => {
  assert.equal(parseSampleRate('audio/L16;codec=pcm;rate=24000'), 24000);
  assert.equal(parseSampleRate('audio/pcm;rate=16000'), 16000);

  const pcm = Buffer.from([1, 2, 3, 4]);
  const wav = wrapPcmAsWav(pcm, { sampleRate: 24000 });
  assert.equal(wav.length, 48);
  assert.equal(wav.subarray(0, 4).toString('ascii'), 'RIFF');
  assert.equal(wav.subarray(8, 12).toString('ascii'), 'WAVE');
  assert.equal(wav.readUInt32LE(24), 24000);

  // Calling wrapPcmAsWav again does not double-wrap
  const alreadyWav = wrapPcmAsWav(wav, { sampleRate: 24000 });
  assert.equal(alreadyWav.length, 48);
});

test('buildGeminiContents maps assistant to model and attaches inlineData to final user message', () => {
  const contents = buildGeminiContents(
    [
      { role: 'user', content: 'Hi' },
      { role: 'assistant', content: 'Hello farmer!' },
      { role: 'user', content: 'Check this leaf photo' },
    ],
    [{ name: 'leaf.png', mimeType: 'image/png', data: 'AQID' }]
  );

  assert.equal(contents.length, 3);
  assert.equal(contents[1].role, 'model');
  assert.equal(contents[2].parts.length, 2);
  assert.deepEqual(contents[2].parts[1], {
    inlineData: { mimeType: 'image/png', data: 'AQID' },
  });
});

test('mapGeminiError maps auth, quota, safety, and network errors cleanly', () => {
  assert.equal(mapGeminiError({ status: 401, message: 'API key invalid' }).code, 'GEMINI_AUTH_ERROR');
  assert.equal(mapGeminiError({ status: 429, message: 'quota exceeded' }).code, 'GEMINI_RATE_LIMIT');
  assert.equal(mapGeminiError({ message: 'blocked by safety filter' }).code, 'SAFETY_BLOCKED');
  assert.equal(mapGeminiError({ message: 'fetch failed' }).code, 'GEMINI_NETWORK_ERROR');
});

test('GET /api/health reports voice fallback info without leaking API key', async () => {
  const providerWithKey = new GeminiProvider({
    apiKey: 'secret-key-should-never-appear',
    model: 'gemini-3.5-flash-lite',
    ttsModel: 'gemini-2.5-flash-preview-tts',
    voiceFallbackEnabled: true,
  });
  const app = createApp({ provider: providerWithKey, disableRateLimit: true });
  const { server, baseUrl } = await startServer(app);

  try {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const text = await res.text();
    assert.ok(!text.includes('secret-key-should-never-appear'));
    const json = JSON.parse(text);
    assert.equal(json.status, 'ok');
    assert.equal(json.aiConfigured, true);
    assert.equal(json.voiceFallbackEnabled, true);
    assert.equal(json.ttsModel, 'gemini-2.5-flash-preview-tts');
  } finally {
    await new Promise((r) => server.close(r));
  }
});

test('POST /api/chat validates voiceMode and streams SSE token + done events', async () => {
  let capturedSystemInstruction = '';
  const mockClient = {
    models: {
      async generateContentStream({ contents, config }) {
        assert.ok(contents.length <= 2);
        capturedSystemInstruction = config.systemInstruction;
        async function* gen() {
          yield { text: 'Soil ' };
          yield { text: 'fertility improves with compost.' };
        }
        return gen();
      },
    },
  };

  const provider = new GeminiProvider({
    apiKey: 'test-key',
    model: 'gemini-3.5-flash-lite',
    client: mockClient,
  });

  const app = createApp({
    provider,
    disableRateLimit: true,
    env: { MAX_HISTORY_MESSAGES: '2', MAX_MESSAGE_LENGTH: '100' },
  });
  const { server, baseUrl } = await startServer(app);

  try {
    const badRes = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [{ role: 'user', content: '   ' }] }),
    });
    assert.equal(badRes.status, 400);

    const okRes = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        conversationId: 'conv-1',
        voiceMode: true,
        messages: [
          { role: 'user', content: 'Old 1' },
          { role: 'assistant', content: 'Old 2' },
          { role: 'user', content: 'How can I improve soil fertility?' },
        ],
      }),
    });

    assert.equal(okRes.status, 200);
    assert.match(okRes.headers.get('content-type'), /text\/event-stream/);
    const bodyText = await okRes.text();
    assert.ok(bodyText.includes('event: token'));
    assert.ok(bodyText.includes('event: done'));
    assert.ok(capturedSystemInstruction.includes('VOICE CONVERSATION MODE'));
  } finally {
    await new Promise((r) => server.close(r));
  }
});

test('Voice endpoints validate input, transcribe audio, synthesize WAV, and fail gracefully when unconfigured', async () => {
  const mockClient = {
    models: {
      async generateContent({ model }) {
        if (model === 'gemini-2.5-flash-preview-tts') {
          return {
            candidates: [
              {
                content: {
                  parts: [
                    {
                      inlineData: {
                        mimeType: 'audio/L16;codec=pcm;rate=24000',
                        data: Buffer.from([0, 0, 1, 0]).toString('base64'),
                      },
                    },
                  ],
                },
              },
            ],
          };
        }
        return { text: 'ನಮಸ್ಕಾರ ರೈತರೇ' };
      },
    },
  };

  const configuredProvider = new GeminiProvider({
    apiKey: 'test-key',
    sttModel: 'gemini-3.5-flash-lite',
    ttsModel: 'gemini-2.5-flash-preview-tts',
    voiceFallbackEnabled: true,
    client: mockClient,
  });

  const app = createApp({ provider: configuredProvider, disableRateLimit: true });
  const { server, baseUrl } = await startServer(app);

  try {
    // Invalid MIME rejected
    const badMime = await fetch(`${baseUrl}/api/voice/transcribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        audioBase64: 'AAAAAAAAAAAAAAAAAAAA',
        mimeType: 'video/mp4',
      }),
    });
    assert.equal(badMime.status, 400);

    // Duration > 60s rejected
    const tooLong = await fetch(`${baseUrl}/api/voice/transcribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        audioBase64: 'AAAAAAAAAAAAAAAAAAAA',
        mimeType: 'audio/webm;codecs=opus',
        durationSeconds: 75,
      }),
    });
    assert.equal(tooLong.status, 400);

    // Valid STT
    const sttRes = await fetch(`${baseUrl}/api/voice/transcribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        audioBase64: 'AAAAAAAAAAAAAAAAAAAA',
        mimeType: 'audio/webm;codecs=opus',
        durationSeconds: 3,
      }),
    });
    assert.equal(sttRes.status, 200);
    const sttJson = await sttRes.json();
    assert.equal(sttJson.text, 'ನಮಸ್ಕಾರ ರೈತರೇ');
    assert.equal(sttJson.detectedLanguage, 'kn-IN');

    // Empty speak text rejected
    const emptySpeak = await fetch(`${baseUrl}/api/voice/speak`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: '   ' }),
    });
    assert.equal(emptySpeak.status, 400);

    // Valid TTS returns WAV
    const ttsRes = await fetch(`${baseUrl}/api/voice/speak`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Hello farmer', language: 'en-IN' }),
    });
    assert.equal(ttsRes.status, 200);
    assert.equal(ttsRes.headers.get('content-type'), 'audio/wav');
    const wavBuf = Buffer.from(await ttsRes.arrayBuffer());
    assert.equal(wavBuf.subarray(0, 4).toString('ascii'), 'RIFF');
  } finally {
    await new Promise((r) => server.close(r));
  }

  // Unconfigured key returns 503
  const unconfigured = new GeminiProvider({ apiKey: '' });
  const app2 = createApp({ provider: unconfigured, disableRateLimit: true });
  const { server: server2, baseUrl: baseUrl2 } = await startServer(app2);
  try {
    const res = await fetch(`${baseUrl2}/api/voice/speak`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Hello' }),
    });
    assert.equal(res.status, 503);
    const json = await res.json();
    assert.equal(json.error.code, 'AI_NOT_CONFIGURED');
  } finally {
    await new Promise((r) => server2.close(r));
  }
});

test('DELETE /api/chat/:id aborts active generation cleanly', async () => {
  const activeGenerations = new Map();
  const controller = new AbortController();
  activeGenerations.set('conv-abort-1', controller);

  const provider = new GeminiProvider({ apiKey: '' });
  const app = createApp({ provider, activeGenerations, disableRateLimit: true });
  const { server, baseUrl } = await startServer(app);

  try {
    const res = await fetch(`${baseUrl}/api/chat/conv-abort-1`, {
      method: 'DELETE',
    });
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.aborted, true);
    assert.equal(controller.signal.aborted, true);
  } finally {
    await new Promise((r) => server.close(r));
  }
});
