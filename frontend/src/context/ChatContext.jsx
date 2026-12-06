import { createContext, useCallback, useContext, useEffect, useRef } from 'react';
import { useConversations } from '../hooks/useConversations.js';
import { useChat } from '../hooks/useChat.js';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis.js';
import { useVoiceMode } from '../hooks/useVoiceMode.js';
import { useSettings } from './SettingsContext.jsx';

const ChatContext = createContext(null);

export function ChatProvider({
  children,
  apiBaseUrl,
  storagePrefix = 'farmgridai',
}) {
  const { enableVoice, language, health, voiceSettings, t } = useSettings();
  const conversationsState = useConversations(storagePrefix);
  const chatState = useChat({ apiBaseUrl, conversationsState });

  const speechSynthesis = useSpeechSynthesis({
    apiBaseUrl,
    rate: voiceSettings.rate,
    pitch: voiceSettings.pitch,
    engine: voiceSettings.engine,
    voicesByLang: voiceSettings.voicesByLang,
    preferredLanguage: voiceSettings.voiceLanguage,
    voiceFallbackEnabled: health.voiceFallbackEnabled,
    aiConfigured: health.aiConfigured,
    translations: t,
  });

  // Wrap message sending & navigation so active TTS stops immediately on send, switch, new chat, or delete
  const sendMessage = useCallback(
    async (text, attachments = [], options = {}) => {
      speechSynthesis.stop();
      return chatState.sendMessage(text, attachments, options);
    },
    [chatState, speechSynthesis]
  );

  const handleNewChat = useCallback(() => {
    speechSynthesis.stop();
    return chatState.handleNewChat();
  }, [chatState, speechSynthesis]);

  const handleSelectConversation = useCallback(
    (id) => {
      speechSynthesis.stop();
      chatState.handleSelectConversation(id);
    },
    [chatState, speechSynthesis]
  );

  const handleDeleteConversation = useCallback(
    async (id) => {
      speechSynthesis.stop();
      return chatState.handleDeleteConversation(id);
    },
    [chatState, speechSynthesis]
  );

  const handleClearAll = useCallback(async () => {
    speechSynthesis.stop();
    return chatState.handleClearAll();
  }, [chatState, speechSynthesis]);

  const voiceMode = useVoiceMode({
    apiBaseUrl,
    voiceSettings,
    uiLanguage: language,
    health,
    translations: t,
    isStreaming: chatState.isStreaming,
    messages: chatState.messages,
    onSendMessage: sendMessage,
    onStopGenerating: chatState.stopGenerating,
    speechSynthesis,
  });

  // Auto-read new AI responses only AFTER streaming finishes (when voice overlay is not already handling TTS)
  const prevStreamingRef = useRef(false);
  useEffect(() => {
    const wasStreaming = prevStreamingRef.current;
    prevStreamingRef.current = chatState.isStreaming;

    if (
      !enableVoice ||
      !voiceSettings.autoRead ||
      voiceMode.isOpen ||
      !wasStreaming ||
      chatState.isStreaming
    ) {
      return;
    }

    const lastMsg = chatState.messages[chatState.messages.length - 1];
    if (lastMsg?.role === 'assistant' && lastMsg.content) {
      speechSynthesis.speak(lastMsg.id, lastMsg.content);
    }
  }, [
    chatState.isStreaming,
    chatState.messages,
    enableVoice,
    speechSynthesis,
    voiceMode.isOpen,
    voiceSettings.autoRead,
  ]);

  return (
    <ChatContext.Provider
      value={{
        ...conversationsState,
        ...chatState,
        sendMessage,
        handleNewChat,
        handleSelectConversation,
        handleDeleteConversation,
        handleClearAll,
        speechSynthesis,
        voiceMode,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChatContext() {
  const ctx = useContext(ChatContext);
  if (!ctx) {
    throw new Error('useChatContext must be used inside ChatProvider');
  }
  return ctx;
}
