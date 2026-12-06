import { z } from 'zod';
import { AppError } from './errorHandler.js';

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
]);

const ALLOWED_AUDIO_MIME_PREFIXES = [
  'audio/webm',
  'audio/mp4',
  'audio/ogg',
  'audio/wav',
  'audio/mpeg',
  'audio/aac',
];

function isAllowedAudioMime(mimeType = '') {
  const normalized = mimeType.trim().toLowerCase();
  return ALLOWED_AUDIO_MIME_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix};`)
  );
}

export function createChatValidator({
  maxMessageLength = 4000,
  maxHistoryMessages = 24,
} = {}) {
  const messageSchema = z.object({
    role: z.enum(['user', 'assistant', 'model']),
    content: z
      .string({ required_error: 'Message content must be a string.' })
      .max(maxMessageLength * 2, `Message exceeds maximum length of ${maxMessageLength * 2} characters.`),
  });

  const attachmentSchema = z.object({
    name: z.string().min(1).max(200),
    mimeType: z.string().refine((val) => ALLOWED_MIME_TYPES.has(val), {
      message: 'Unsupported attachment type. Allowed: PNG, JPEG, WebP, PDF.',
    }),
    data: z
      .string()
      .min(1, 'Attachment data cannot be empty.')
      .max(6_000_000, 'Attachment exceeds 4 MB limit.'),
  });

  const chatRequestSchema = z.object({
    conversationId: z.string().min(1).max(128).optional(),
    voiceMode: z.boolean().optional().default(false),
    messages: z
      .array(messageSchema)
      .min(1, 'At least one message is required.')
      .max(200, 'Too many messages in conversation payload.'),
    attachments: z
      .array(attachmentSchema)
      .max(3, 'Maximum of 3 attachments per message.')
      .optional()
      .default([]),
  });

  return function validateChatRequest(req, _res, next) {
    const parsed = chatRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return next(
        new AppError(firstIssue?.message || 'Invalid chat request payload.', {
          status: 400,
          code: 'VALIDATION_ERROR',
        })
      );
    }

    const { conversationId, voiceMode, messages, attachments } = parsed.data;

    const normalized = messages
      .map((item, idx) => ({
        role: item.role === 'model' ? 'assistant' : item.role,
        content: item.content.trim(),
        isLast: idx === messages.length - 1,
      }))
      .filter((item) => item.content.length > 0 || (item.isLast && attachments.length > 0));

    if (normalized.length === 0) {
      return next(
        new AppError('Message content cannot be empty.', {
          status: 400,
          code: 'EMPTY_MESSAGE',
        })
      );
    }

    const lastMessage = normalized[normalized.length - 1];
    if (lastMessage.role !== 'user') {
      return next(
        new AppError('The latest message in the conversation must be from the user.', {
          status: 400,
          code: 'INVALID_TURN_ORDER',
        })
      );
    }

    if (lastMessage.content.length > maxMessageLength) {
      return next(
        new AppError(
          `Message exceeds maximum allowed length of ${maxMessageLength} characters.`,
          {
            status: 400,
            code: 'MESSAGE_TOO_LONG',
          }
        )
      );
    }

    const windowedMessages = normalized
      .slice(-maxHistoryMessages)
      .map(({ role, content }) => ({ role, content }));

    req.validatedChat = {
      conversationId: conversationId || null,
      voiceMode,
      messages: windowedMessages,
      attachments,
    };

    return next();
  };
}

const transcribeSchema = z.object({
  audioBase64: z
    .string({ required_error: 'Audio data is required.' })
    .min(16, 'Recorded audio is too short.')
    .max(10_500_000, 'Audio recording exceeds size limit (max ~7 MB).'),
  mimeType: z
    .string({ required_error: 'Audio MIME type is required.' })
    .refine(isAllowedAudioMime, {
      message: 'Unsupported audio format. Supported: webm, mp4, ogg, wav, mpeg.',
    }),
  durationSeconds: z
    .number()
    .min(0)
    .max(65, 'Audio recording exceeds the 60-second limit.')
    .optional(),
  language: z.string().min(2).max(20).optional(),
});

export function validateTranscribeRequest(req, _res, next) {
  const parsed = transcribeSchema.safeParse(req.body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return next(
      new AppError(firstIssue?.message || 'Invalid transcription request.', {
        status: 400,
        code: 'VOICE_VALIDATION_ERROR',
      })
    );
  }

  // Strip codec parameter (e.g. "audio/webm;codecs=opus" -> "audio/webm") for Gemini inlineData compatibility
  const cleanMimeType = parsed.data.mimeType.split(';')[0].trim().toLowerCase();

  req.validatedTranscribe = {
    audioBase64: parsed.data.audioBase64,
    mimeType: cleanMimeType,
    durationSeconds: parsed.data.durationSeconds,
    languageHint: parsed.data.language || 'auto',
  };

  return next();
}

const speakSchema = z.object({
  text: z
    .string({ required_error: 'Text to speak is required.' })
    .transform((s) => s.trim())
    .refine((s) => s.length > 0, { message: 'Text to speak cannot be empty.' })
    .refine((s) => s.length <= 3000, {
      message: 'Text exceeds maximum 3000 characters for speech synthesis.',
    }),
  language: z.string().min(2).max(20).optional().default('en-IN'),
  voiceName: z.string().min(1).max(40).optional(),
});

export function validateSpeakRequest(req, _res, next) {
  const parsed = speakSchema.safeParse(req.body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return next(
      new AppError(firstIssue?.message || 'Invalid speech synthesis request.', {
        status: 400,
        code: 'VOICE_VALIDATION_ERROR',
      })
    );
  }

  req.validatedSpeak = parsed.data;
  return next();
}
