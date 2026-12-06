import { AppError } from '../../middleware/errorHandler.js';

/**
 * Base interface for AI chat & voice providers.
 * Any new LLM provider must extend this class and implement streamChat(),
 * and may optionally override transcribe() and synthesize().
 */
export class AIProvider {
  constructor(name = 'unknown') {
    this.name = name;
  }

  isConfigured() {
    return false;
  }

  getInfo() {
    return {
      provider: this.name,
      model: 'unconfigured',
      aiConfigured: false,
      voiceFallbackEnabled: false,
      sttModel: 'unconfigured',
      ttsModel: 'unconfigured',
    };
  }

  /**
   * @param {Object} params
   * @param {Array<{role: string, content: string}>} params.messages
   * @param {Array<{name: string, mimeType: string, data: string}>} [params.attachments]
   * @param {string} params.systemPrompt
   * @param {AbortSignal} [params.signal]
   * @returns {AsyncGenerator<{type: 'token', text: string}>}
   */
  // eslint-disable-next-line require-yield
  async *streamChat(_params) {
    throw new Error('AIProvider.streamChat() must be implemented by subclasses.');
  }

  async transcribe(_params) {
    throw new AppError(
      `Speech-to-text is not supported by provider "${this.name}".`,
      { status: 501, code: 'VOICE_NOT_SUPPORTED' }
    );
  }

  async synthesize(_params) {
    throw new AppError(
      `Text-to-speech is not supported by provider "${this.name}".`,
      { status: 501, code: 'VOICE_NOT_SUPPORTED' }
    );
  }
}
