import { GoogleGenAI } from '@google/genai';
import { AIProvider } from './provider.js';
import { AppError } from '../../middleware/errorHandler.js';
import { parseSampleRate, wrapPcmAsWav } from '../../utils/wav.js';

const PLACEHOLDER_KEYS = new Set([
  '',
  'your_api_key',
  'your_gemini_api_key',
  'your_gemini_api_key_here',
  'REPLACE_ME',
]);

const DEFAULT_PREBUILT_VOICE = 'Kore';

const TRANSCRIPTION_INSTRUCTION =
  'Transcribe the spoken audio accurately in the original spoken language and native script (e.g., English in Latin, Hindi in Devanagari, Kannada in Kannada script). Return ONLY the plain transcript text with no explanations, timestamps, or extra formatting. If there is no intelligible speech, return an empty string.';

export function buildGeminiContents(messages = [], attachments = []) {
  const contents = [];

  for (let i = 0; i < messages.length; i += 1) {
    const msg = messages[i];
    const isLastUser = i === messages.length - 1 && msg.role === 'user';
    const parts = [];

    if (msg.content && msg.content.trim()) {
      parts.push({ text: msg.content });
    }

    if (isLastUser && Array.isArray(attachments) && attachments.length > 0) {
      for (const file of attachments) {
        parts.push({
          inlineData: {
            mimeType: file.mimeType,
            data: file.data,
          },
        });
      }
    }

    if (parts.length > 0) {
      contents.push({
        role: msg.role === 'assistant' || msg.role === 'model' ? 'model' : 'user',
        parts,
      });
    }
  }

  return contents;
}

export function detectTranscriptLanguage(text = '') {
  if (/[\u0900-\u097F]/.test(text)) return 'hi-IN';
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn-IN';
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta-IN';
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te-IN';
  if (/[\u0D00-\u0D7F]/.test(text)) return 'ml-IN';
  if (/[\u0980-\u09FF]/.test(text)) return 'bn-IN';
  if (/[\u0A80-\u0AFF]/.test(text)) return 'gu-IN';
  if (/[\u0A00-\u0A7F]/.test(text)) return 'pa-IN';
  return 'en-IN';
}

export function mapGeminiError(error) {
  if (error instanceof AppError) {
    return error;
  }

  if (error?.name === 'AbortError' || /abort/i.test(String(error?.message || ''))) {
    return new AppError('Generation stopped by user.', {
      status: 499,
      code: 'STREAM_ABORTED',
    });
  }

  const rawMessage = String(error?.message || '');
  const status = error?.status || error?.statusCode;

  if (
    status === 401 ||
    status === 403 ||
    /api key|permission|unauthenticated|unauthorized/i.test(rawMessage)
  ) {
    return new AppError(
      'The Gemini API key appears invalid or lacks permission. Please verify GEMINI_API_KEY in backend/.env.',
      { status: 502, code: 'GEMINI_AUTH_ERROR' }
    );
  }

  if (status === 429 || /quota|rate limit|resource exhausted/i.test(rawMessage)) {
    return new AppError(
      'FarmGrid AI is temporarily busy due to rate or quota limits. Please wait a moment and try again.',
      { status: 429, code: 'GEMINI_RATE_LIMIT' }
    );
  }

  if (status === 404 || /model.*not found|no longer available|not supported/i.test(rawMessage)) {
    return new AppError(
      'The configured Gemini model is unavailable. Check GEMINI_MODEL / voice model settings in backend/.env.',
      { status: 502, code: 'GEMINI_MODEL_ERROR' }
    );
  }

  if (/audio|mime|invalid argument|unreadable|decode/i.test(rawMessage) && status === 400) {
    return new AppError(
      'The recorded audio could not be processed. Please try speaking again.',
      { status: 400, code: 'AUDIO_UNREADABLE' }
    );
  }

  if (/safety|blocked|prohibited/i.test(rawMessage)) {
    return new AppError(
      'The request could not be completed due to AI safety filters. Please rephrase your question.',
      { status: 400, code: 'SAFETY_BLOCKED' }
    );
  }

  if (/timeout|timed out/i.test(rawMessage)) {
    return new AppError(
      'The AI service timed out while responding. Please try again.',
      { status: 504, code: 'GEMINI_TIMEOUT' }
    );
  }

  if (/fetch failed|enotfound|econnrefused|network/i.test(rawMessage)) {
    return new AppError(
      'Unable to reach Google Gemini servers. Check your internet connection and try again.',
      { status: 503, code: 'GEMINI_NETWORK_ERROR' }
    );
  }

  return new AppError(
    'Unable to generate a response right now. Please try again.',
    { status: 502, code: 'GEMINI_UPSTREAM_ERROR' }
  );
}

export class GeminiProvider extends AIProvider {
  constructor({
    apiKey,
    model = 'gemini-3.5-flash-lite',
    sttModel = 'gemini-3.5-flash-lite',
    ttsModel = 'gemini-2.5-flash-preview-tts',
    voiceFallbackEnabled = true,
    client = null,
  } = {}) {
    super('gemini');
    this.apiKey = (apiKey || '').trim();
    this.model = (model || 'gemini-3.5-flash-lite').trim();
    this.sttModel = (sttModel || this.model).trim();
    this.ttsModel = (ttsModel || 'gemini-2.5-flash-preview-tts').trim();
    this.voiceFallbackEnabled = Boolean(voiceFallbackEnabled);
    this.client = client;
  }

  isConfigured() {
    return this.apiKey.length > 0 && !PLACEHOLDER_KEYS.has(this.apiKey);
  }

  getInfo() {
    return {
      provider: this.name,
      model: this.model,
      aiConfigured: this.isConfigured(),
      voiceFallbackEnabled: this.voiceFallbackEnabled,
      sttModel: this.sttModel,
      ttsModel: this.ttsModel,
    };
  }

  getClient() {
    if (!this.client) {
      this.client = new GoogleGenAI({ apiKey: this.apiKey });
    }
    return this.client;
  }

  assertReadyForVoice() {
    if (!this.voiceFallbackEnabled) {
      throw new AppError(
        'Server-side voice fallback is disabled by server configuration.',
        { status: 503, code: 'VOICE_FALLBACK_DISABLED' }
      );
    }
    if (!this.isConfigured() && !this.client) {
      throw new AppError(
        'Gemini API key is not configured. Add GEMINI_API_KEY in backend/.env to enable server voice.',
        { status: 503, code: 'AI_NOT_CONFIGURED' }
      );
    }
  }

  async *streamChat({ messages, attachments = [], systemPrompt, signal }) {
    if (!this.isConfigured() && !this.client) {
      throw new AppError(
        'Gemini API key is not configured. Add GEMINI_API_KEY in backend/.env and restart the backend.',
        { status: 503, code: 'AI_NOT_CONFIGURED' }
      );
    }

    const client = this.getClient();
    const contents = buildGeminiContents(messages, attachments);

    try {
      const stream = await client.models.generateContentStream({
        model: this.model,
        contents,
        config: {
          systemInstruction: systemPrompt,
          abortSignal: signal,
          temperature: 0.6,
          maxOutputTokens: 2048,
        },
      });

      for await (const chunk of stream) {
        if (signal?.aborted) {
          break;
        }

        const blockReason = chunk?.promptFeedback?.blockReason;
        if (blockReason) {
          throw new AppError(
            'The request could not be completed due to AI safety filters. Please rephrase your question.',
            { status: 400, code: 'SAFETY_BLOCKED' }
          );
        }

        const finishReason = chunk?.candidates?.[0]?.finishReason;
        if (finishReason === 'SAFETY' || finishReason === 'RECITATION') {
          throw new AppError(
            'The response was interrupted by AI safety filters. Please try phrasing your question differently.',
            { status: 400, code: 'SAFETY_BLOCKED' }
          );
        }

        const text = chunk?.text;
        if (typeof text === 'string' && text.length > 0) {
          yield { type: 'token', text };
        }
      }
    } catch (error) {
      if (signal?.aborted) {
        return;
      }
      throw mapGeminiError(error);
    }
  }

  async transcribe({ audioBase64, mimeType, languageHint, signal }) {
    this.assertReadyForVoice();
    const client = this.getClient();

    const languageNote =
      languageHint && languageHint !== 'auto'
        ? `Expected language code hint: ${languageHint}. `
        : '';

    try {
      const response = await client.models.generateContent({
        model: this.sttModel,
        contents: [
          {
            role: 'user',
            parts: [
              { text: `${languageNote}${TRANSCRIPTION_INSTRUCTION}` },
              {
                inlineData: {
                  mimeType,
                  data: audioBase64,
                },
              },
            ],
          },
        ],
        config: {
          abortSignal: signal,
          temperature: 0,
        },
      });

      const text = (response?.text || '').trim();
      const detectedLanguage = text
        ? detectTranscriptLanguage(text)
        : languageHint && languageHint !== 'auto'
          ? languageHint
          : 'en-IN';

      return { text, detectedLanguage };
    } catch (error) {
      throw mapGeminiError(error);
    }
  }

  async synthesize({ text, language = 'en-IN', voiceName, signal }) {
    this.assertReadyForVoice();
    const client = this.getClient();
    const selectedVoice = (voiceName || DEFAULT_PREBUILT_VOICE).trim();

    try {
      const response = await client.models.generateContent({
        model: this.ttsModel,
        contents: text,
        config: {
          abortSignal: signal,
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: selectedVoice,
              },
            },
          },
        },
      });

      const parts = response?.candidates?.[0]?.content?.parts || [];
      const audioPart = parts.find((part) => part?.inlineData?.data);
      const inlineData = audioPart?.inlineData;

      if (!inlineData?.data) {
        throw new AppError(
          'Speech generation did not return audio. Please try again.',
          { status: 502, code: 'TTS_EMPTY_AUDIO' }
        );
      }

      const rawBuffer = Buffer.from(inlineData.data, 'base64');
      const sampleRate = parseSampleRate(inlineData.mimeType || '');
      const wavBuffer = wrapPcmAsWav(rawBuffer, { sampleRate });

      return {
        audioBuffer: wavBuffer,
        mimeType: 'audio/wav',
        voiceName: selectedVoice,
      };
    } catch (error) {
      throw mapGeminiError(error);
    }
  }
}
