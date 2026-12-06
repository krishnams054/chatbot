import { useCallback, useEffect, useRef, useState } from 'react';
import { useSpeechRecognition } from './useSpeechRecognition.js';

/**
 * Orchestrates hands-free Voice Mode:
 * Listening -> Thinking (AI streaming) -> Speaking -> Listening
 * Supports tapping the orb while speaking for barge-in.
 */
export function useVoiceMode({
  apiBaseUrl,
  voiceSettings,
  uiLanguage,
  health,
  translations,
  isStreaming,
  messages,
  onSendMessage,
  onStopGenerating,
  speechSynthesis,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [phase, setPhase] = useState('idle'); // 'idle' | 'listening' | 'thinking' | 'speaking'
  const [liveTranscript, setLiveTranscript] = useState('');
  const [statusError, setStatusError] = useState('');

  const openRef = useRef(false);
  const awaitingReplyRef = useRef(false);
  const prevStreamingRef = useRef(false);
  const startListeningRef = useRef(null);

  useEffect(() => {
    openRef.current = isOpen;
  }, [isOpen]);

  const handleFinalTranscript = useCallback(
    async (text) => {
      const cleaned = (text || '').trim();
      if (!cleaned || !openRef.current) return;
      setLiveTranscript(cleaned);
      setPhase('thinking');
      awaitingReplyRef.current = true;
      await onSendMessage(cleaned, [], { voiceMode: true });
    },
    [onSendMessage]
  );

  const recognition = useSpeechRecognition({
    apiBaseUrl,
    voiceLanguage: voiceSettings.voiceLanguage,
    uiLanguage,
    engine: voiceSettings.engine,
    voiceFallbackEnabled: health.voiceFallbackEnabled,
    aiConfigured: health.aiConfigured,
    translations,
    onInterimResult: (txt) => {
      if (openRef.current) setLiveTranscript(txt);
    },
    onFinalResult: handleFinalTranscript,
  });

  useEffect(() => {
    startListeningRef.current = recognition.startListening;
  }, [recognition.startListening]);

  useEffect(() => {
    if (recognition.isListening) {
      setPhase('listening');
    } else if (recognition.isTranscribing) {
      setPhase('thinking');
    }
  }, [recognition.isListening, recognition.isTranscribing]);

  useEffect(() => {
    if (recognition.error) {
      setStatusError(recognition.error);
      if (openRef.current) setPhase('idle');
    }
  }, [recognition.error]);

  // When streaming finishes in Voice Mode, automatically speak the latest assistant reply and return to listening
  useEffect(() => {
    const wasStreaming = prevStreamingRef.current;
    prevStreamingRef.current = isStreaming;

    if (!isOpen || !awaitingReplyRef.current) return;
    if (wasStreaming && !isStreaming) {
      awaitingReplyRef.current = false;
      const lastMsg = messages[messages.length - 1];
      if (lastMsg?.role === 'assistant' && lastMsg.content) {
        setPhase('speaking');
        speechSynthesis.speak(lastMsg.id, lastMsg.content, {
          onEnded: () => {
            if (openRef.current) {
              setLiveTranscript('');
              setPhase('listening');
              startListeningRef.current?.();
            }
          },
        });
      } else {
        setPhase('idle');
      }
    }
  }, [isOpen, isStreaming, messages, speechSynthesis]);

  const openVoiceMode = useCallback(() => {
    speechSynthesis.stop();
    setStatusError('');
    setLiveTranscript('');
    setIsOpen(true);
    openRef.current = true;
    setPhase('listening');
    setTimeout(() => {
      startListeningRef.current?.();
    }, 120);
  }, [speechSynthesis]);

  const closeVoiceMode = useCallback(() => {
    openRef.current = false;
    awaitingReplyRef.current = false;
    setIsOpen(false);
    setPhase('idle');
    setLiveTranscript('');
    setStatusError('');
    recognition.cancelListening();
    speechSynthesis.stop();
    if (isStreaming) {
      onStopGenerating();
    }
  }, [isStreaming, onStopGenerating, recognition, speechSynthesis]);

  const handleOrbTap = useCallback(() => {
    setStatusError('');
    if (phase === 'speaking') {
      // Barge-in: interrupt speaking and immediately start listening
      speechSynthesis.stop();
      setLiveTranscript('');
      setPhase('listening');
      recognition.startListening();
    } else if (phase === 'listening') {
      recognition.stopListening();
    } else if (phase === 'thinking') {
      awaitingReplyRef.current = false;
      onStopGenerating();
      setPhase('idle');
    } else {
      setLiveTranscript('');
      setPhase('listening');
      recognition.startListening();
    }
  }, [onStopGenerating, phase, recognition, speechSynthesis]);

  const latestAssistantMessage = [...messages]
    .reverse()
    .find((m) => m.role === 'assistant' && m.content);

  return {
    isOpen,
    isSupported: recognition.isSupported,
    phase,
    liveTranscript,
    latestAssistantText: latestAssistantMessage?.content || '',
    error: statusError || speechSynthesis.error,
    openVoiceMode,
    closeVoiceMode,
    handleOrbTap,
  };
}

