import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { pathToFileURL } from 'node:url';
import { createAIProvider } from './services/ai/index.js';
import { createHealthRouter } from './routes/health.routes.js';
import { createChatRouter } from './routes/chat.routes.js';
import { createVoiceRouter } from './routes/voice.routes.js';
import { chatRateLimiter, voiceRateLimiter } from './middleware/rateLimit.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

dotenv.config();

function parseOrigins(rawOrigins) {
  if (!rawOrigins || !rawOrigins.trim()) {
    return ['http://localhost:5173', 'http://127.0.0.1:5173'];
  }
  return rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function createApp(overrides = {}) {
  const env = overrides.env || process.env;
  const allowedOrigins = parseOrigins(env.CLIENT_ORIGIN);
  const maxMessageLength = parsePositiveInt(env.MAX_MESSAGE_LENGTH, 4000);
  const maxHistoryMessages = parsePositiveInt(env.MAX_HISTORY_MESSAGES, 24);
  const provider = overrides.provider || createAIProvider(env);
  const activeGenerations = overrides.activeGenerations || new Map();

  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          return callback(null, true);
        }
        if (allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json({ limit: '16mb' }));

  app.use('/api/health', createHealthRouter({ provider }));
  app.use(
    '/api/chat',
    createChatRouter({
      provider,
      rateLimiter: overrides.disableRateLimit ? null : chatRateLimiter,
      maxMessageLength,
      maxHistoryMessages,
      activeGenerations,
    })
  );
  app.use(
    '/api/voice',
    createVoiceRouter({
      provider,
      rateLimiter: overrides.disableRateLimit ? null : voiceRateLimiter,
    })
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const isDirectExecution =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectExecution) {
  const port = parsePositiveInt(process.env.PORT, 5000);
  const provider = createAIProvider(process.env);
  const info = provider.getInfo();
  const app = createApp({ provider });

  app.listen(port, () => {
    console.log(`[FarmGrid AI] Server listening on http://localhost:${port}`);
    console.log(
      `[FarmGrid AI] Provider: ${info.provider} | Chat: ${info.model} | STT: ${info.sttModel} | TTS: ${info.ttsModel}`
    );
    if (!info.aiConfigured) {
      console.warn(
        '[FarmGrid AI] GEMINI_API_KEY is not configured in backend/.env. Health endpoint is active; chat and voice fallback will return 503.'
      );
    }
  });
}
