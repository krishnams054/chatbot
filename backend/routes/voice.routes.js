import { Router } from 'express';
import {
  validateSpeakRequest,
  validateTranscribeRequest,
} from '../middleware/validate.js';

export function createVoiceRouter({ provider, rateLimiter } = {}) {
  const router = Router();

  const applyRateLimit = (middlewares) =>
    rateLimiter ? [rateLimiter, ...middlewares] : middlewares;

  router.post(
    '/transcribe',
    ...applyRateLimit([validateTranscribeRequest]),
    async (req, res, next) => {
      const controller = new AbortController();
      const onClose = () => {
        if (!res.writableEnded) {
          controller.abort('client_disconnected');
        }
      };
      res.on('close', onClose);

      try {
        const result = await provider.transcribe({
          ...req.validatedTranscribe,
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          res.status(200).json({
            success: true,
            text: result.text,
            detectedLanguage: result.detectedLanguage,
          });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          next(error);
        }
      } finally {
        res.off('close', onClose);
      }
    }
  );

  router.post(
    '/speak',
    ...applyRateLimit([validateSpeakRequest]),
    async (req, res, next) => {
      const controller = new AbortController();
      const onClose = () => {
        if (!res.writableEnded) {
          controller.abort('client_disconnected');
        }
      };
      res.on('close', onClose);

      try {
        const result = await provider.synthesize({
          ...req.validatedSpeak,
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          res.setHeader('Content-Type', result.mimeType || 'audio/wav');
          res.setHeader('Content-Length', result.audioBuffer.length);
          res.setHeader('Cache-Control', 'no-store');
          res.status(200).send(result.audioBuffer);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          next(error);
        }
      } finally {
        res.off('close', onClose);
      }
    }
  );

  return router;
}

