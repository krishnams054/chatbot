import './index.css';

export { default as FarmGridAIChat } from './components/FarmGridAIChat.jsx';
export { default as FarmGridAIWidget } from './components/FarmGridAIWidget.jsx';
export { ChatProvider, useChatContext } from './context/ChatContext.jsx';
export { SettingsProvider, useSettings } from './context/SettingsContext.jsx';
export {
  streamChat,
  fetchHealth,
  deleteConversationRemote,
  ApiError,
} from './services/api.js';
export { transcribeAudio, synthesizeSpeech } from './services/voiceApi.js';
export {
  VOICE_LANGUAGES,
  getEnabledVoiceLanguages,
  getVoiceLanguageByCode,
} from './config/voiceLanguages.js';
export { detectLanguageByScript, pickBestVoice } from './utils/detectLanguage.js';
export { stripMarkdownForSpeech, chunkSpeechText } from './utils/markdownToSpeech.js';
