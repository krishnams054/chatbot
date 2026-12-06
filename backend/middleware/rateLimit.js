import rateLimit from 'express-rate-limit';

export const chatRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 90,
  standardHeaders: true,
  legacyHeaders: false,
  handler(_req, res) {
    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many chat requests. Please wait a few minutes and try again.',
      },
    });
  },
});

export const voiceRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  handler(_req, res) {
    res.status(429).json({
      success: false,
      error: {
        code: 'VOICE_RATE_LIMIT_EXCEEDED',
        message: 'Too many voice requests. Please wait a moment and try again.',
      },
    });
  },
});
