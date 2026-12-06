export class AppError extends Error {
  constructor(message, { status = 500, code = 'INTERNAL_ERROR' } = {}) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
  }
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} was not found.`,
    },
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_JSON',
        message: 'Request body must be valid JSON.',
      },
    });
  }

  if (err?.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request payload is too large. Reduce attachment size and try again.',
      },
    });
  }

  const status = err.status || err.statusCode || 500;
  const code = err.code || (status >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR');
  const message =
    status >= 500 && code === 'INTERNAL_ERROR'
      ? 'Something went wrong on the server. Please try again.'
      : err.message || 'An unexpected error occurred.';

  if (status >= 500) {
    console.error(`[FarmGrid AI Error] ${code}: ${err.message}`);
  }

  if (res.headersSent) {
    return res.end();
  }

  return res.status(status).json({
    success: false,
    error: {
      code,
      message,
    },
  });
}
