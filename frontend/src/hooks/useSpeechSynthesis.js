import { useCallback, useEffect, useRef, useState } from 'react';
import { detectLanguageByScript, pickBestVoice } from '../utils/detectLanguage.js';
import { chunkSpeechText, stripMarkdownForSpeech } from '../utils/markdownToSpeech.js';
import { synthesizeSpeech } from '../services/voiceApi.js';
import { getVoiceLanguageByCode } from '../config/voiceLanguages.js';

export function useSpeechSynthesis({
  apiBaseUrl,
  rate = 1,
  pitch = 1,
  engine = 'auto',
  voicesByLang = {},
  preferredLanguage = 'auto',
  voiceFallbackEnabled = false,
  aiConfigured = false,
  translations,
}) {
  const hasNativeSynthesis =
    typeof window !== 'undefined' && 'speechSynthesis' in window;
  const canUseServerTts = voiceFallbackEnabled && aiConfigured;
  const isSupported = hasNativeSynthesis || canUseServerTts;

  const [voices, setVoices] = useState(() =>
    hasNativeSynthesis ? window.speechSynthesis.getVoices() : []
  );
  const [speakingMessageId, setSpeakingMessageId] = useState(null);
  const [status, setStatus] = useState('idle'); // 'idle' | 'loading' | 'speaking' | 'paused'
  const [missingVoiceNotice, setMissingVoiceNotice] = useState('');
  const [error, setError] = useState('');

  const sessionIdRef = useRef(0);
  const audioRef = useRef(null);
  const audioUrlRef = useRef(null);
  const fetchAbortRef = useRef(null);
  const onEndedCallbackRef = useRef(null);

  useEffect(() => {
    if (!hasNativeSynthesis) return;
    const syncVoices = () => {
      setVoices(window.speechSynthesis.getVoices());
    };
    syncVoices();
    window.speechSynthesis.addEventListener('voiceschanged', syncVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', syncVoices);
    };
  }, [hasNativeSynthesis]);

  const stop = useCallback(() => {
    sessionIdRef.current += 1;
    fetchAbortRef.current?.abort();
    fetchAbortRef.current = null;

    if (hasNativeSynthesis) {
      window.speechSynthesis.cancel();
    }

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }

    onEndedCallbackRef.current = null;
    setSpeakingMessageId(null);
    setStatus('idle');
  }, [hasNativeSynthesis]);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  const speakViaServer = useCallback(
    async ({ messageId, cleanText, langCode, sessionId }) => {
      const controller = new AbortController();
      fetchAbortRef.current = controller;
      setStatus('loading');

      try {
        const blob = await synthesizeSpeech({
          apiBaseUrl,
          text: cleanText.slice(0, 2900),
          language: langCode,
          signal: controller.signal,
        });

        if (sessionIdRef.current !== sessionId) return;

        const objectUrl = URL.createObjectURL(blob);
        audioUrlRef.current = objectUrl;
        const audio = new Audio(objectUrl);
        audio.playbackRate = Math.min(1.5, Math.max(0.75, rate));
        audioRef.current = audio;

        audio.onended = () => {
          if (sessionIdRef.current !== sessionId) return;
          const cb = onEndedCallbackRef.current;
          stop();
          cb?.();
        };

        audio.onerror = () => {
          if (sessionIdRef.current !== sessionId) return;
          setError('Unable to play synthesized audio.');
          stop();
        };

        await audio.play();
        if (sessionIdRef.current === sessionId) {
          setStatus('speaking');
        }
      } catch (err) {
        if (err?.code !== 'ABORTED' && sessionIdRef.current === sessionId) {
          setError(err?.message || 'Unable to generate speech audio.');
          stop();
        }
      }
    },
    [apiBaseUrl, rate, stop]
  );

  const speak = useCallback(
    async (messageId, rawMarkdown, { onEnded } = {}) => {
      stop();
      setError('');
      setMissingVoiceNotice('');

      const cleanText = stripMarkdownForSpeech(rawMarkdown);
      if (!cleanText) return;

      const langCode = detectLanguageByScript(cleanText, preferredLanguage);
      const sessionId = sessionIdRef.current;
      onEndedCallbackRef.current = onEnded || null;
      setSpeakingMessageId(messageId);

      const useServerDirectly = engine === 'server' && canUseServerTts;
      if (useServerDirectly) {
        await speakViaServer({ messageId, cleanText, langCode, sessionId });
        return;
      }

      const availableVoices = hasNativeSynthesis
        ? window.speechSynthesis.getVoices()
        : [];
      const selectedVoice = pickBestVoice(
        availableVoices,
        langCode,
        voicesByLang?.[langCode]
      );

      // If a non-English language voice is missing on this device
      if (!selectedVoice && langCode !== 'en-IN') {
        const langMeta = getVoiceLanguageByCode(langCode);
        const missingTemplate =
          translations?.noVoiceInstalled ||
          'No {language} voice installed on this device';
        const hint =
          translations?.installVoiceHint ||
          'Install it in OS Speech Settings or enable server voice fallback.';
        setMissingVoiceNotice(
          `${missingTemplate.replace('{language}', langMeta.label)}. ${hint}`
        );

        if (canUseServerTts) {
          await speakViaServer({ messageId, cleanText, langCode, sessionId });
          return;
        }
      }

      if (!hasNativeSynthesis) {
        if (canUseServerTts) {
          await speakViaServer({ messageId, cleanText, langCode, sessionId });
          return;
        }
        setError('Text-to-speech is not supported in this browser.');
        stop();
        return;
      }

      const chunks = chunkSpeechText(cleanText, 175);
      if (chunks.length === 0) {
        stop();
        return;
      }

      setStatus('speaking');

      const speakChunk = (index) => {
        if (sessionIdRef.current !== sessionId) return;
        if (index >= chunks.length) {
          const cb = onEndedCallbackRef.current;
          stop();
          cb?.();
          return;
        }

        const utterance = new SpeechSynthesisUtterance(chunks[index]);
        utterance.lang = langCode;
        utterance.rate = Math.min(1.5, Math.max(0.75, rate));
        utterance.pitch = Math.min(1.3, Math.max(0.7, pitch));
        if (selectedVoice) {
          utterance.voice = selectedVoice;
        }

        utterance.onend = () => {
          if (sessionIdRef.current !== sessionId) return;
          speakChunk(index + 1);
        };

        utterance.onerror = (ev) => {
          if (sessionIdRef.current !== sessionId) return;
          if (ev.error === 'interrupted' || ev.error === 'canceled') return;
          setError('Speech playback encountered an error.');
          stop();
        };

        window.speechSynthesis.speak(utterance);
      };

      speakChunk(0);
    },
    [
      canUseServerTts,
      engine,
      hasNativeSynthesis,
      pitch,
      preferredLanguage,
      rate,
      speakViaServer,
      stop,
      translations,
      voicesByLang,
    ]
  );

  const pause = useCallback(() => {
    if (status !== 'speaking') return;
    if (audioRef.current) {
      audioRef.current.pause();
      setStatus('paused');
    } else if (hasNativeSynthesis) {
      window.speechSynthesis.pause();
      setStatus('paused');
    }
  }, [hasNativeSynthesis, status]);

  const resume = useCallback(() => {
    if (status !== 'paused') return;
    if (audioRef.current) {
      audioRef.current.play();
      setStatus('speaking');
    } else if (hasNativeSynthesis) {
      window.speechSynthesis.resume();
      setStatus('speaking');
    }
  }, [hasNativeSynthesis, status]);

  const togglePlayPause = useCallback(
    (messageId, rawMarkdown) => {
      if (speakingMessageId === messageId) {
        if (status === 'speaking') {
          pause();
          return;
        }
        if (status === 'paused') {
          resume();
          return;
        }
        if (status === 'loading') {
          stop();
          return;
        }
      }
      speak(messageId, rawMarkdown);
    },
    [pause, resume, speak, speakingMessageId, status, stop]
  );

  return {
    isSupported,
    hasNativeSynthesis,
    voices,
    speakingMessageId,
    status,
    missingVoiceNotice,
    error,
    clearNotice: () => setMissingVoiceNotice(''),
    clearError: () => setError(''),
    speak,
    pause,
    resume,
    stop,
    togglePlayPause,
  };
}

