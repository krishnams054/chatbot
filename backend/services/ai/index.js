import { GeminiProvider } from './geminiProvider.js';
import { AppError } from '../../middleware/errorHandler.js';

function parseBool(value, fallback = true) {
  if (value === undefined || value === null || value === '') return fallback;
  return !['false', '0', 'no', 'off'].includes(String(value).trim().toLowerCase());
}

export function createAIProvider(env = process.env) {
  const providerName = (env.AI_PROVIDER || 'gemini').trim().toLowerCase();

  switch (providerName) {
    case 'gemini':
      return new GeminiProvider({
        apiKey: env.GEMINI_API_KEY,
        model: env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
        sttModel: env.GEMINI_STT_MODEL || env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
        ttsModel: env.GEMINI_TTS_MODEL || 'gemini-2.5-flash-preview-tts',
        voiceFallbackEnabled: parseBool(env.VOICE_FALLBACK_ENABLED, true),
      });
    default:
      throw new AppError(`Unsupported AI_PROVIDER "${providerName}".`, {
        status: 500,
        code: 'UNSUPPORTED_AI_PROVIDER',
      });
  }
}
