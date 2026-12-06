import { Router } from 'express';

export function createHealthRouter({ provider }) {
  const router = Router();

  router.get('/', (_req, res) => {
    const info = provider.getInfo();
    res.status(200).json({
      status: 'ok',
      aiConfigured: info.aiConfigured,
      provider: info.provider,
      model: info.model,
      voiceFallbackEnabled: Boolean(info.voiceFallbackEnabled),
      sttModel: info.sttModel || info.model,
      ttsModel: info.ttsModel || 'unconfigured',
    });
  });

  return router;
}
