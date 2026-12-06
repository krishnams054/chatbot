import { useCallback, useEffect, useRef, useState } from 'react';
import { transcribeAudio } from '../services/voiceApi.js';
import { resolveRecognitionLang } from '../config/voiceLanguages.js';

const MAX_RECORDING_SECONDS = 60;

function getSpeechRecognitionCtor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

function getSupportedRecorderMime() {
  if (typeof window === 'undefined' || typeof window.MediaRecorder === 'undefined') {
    return null;
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  for (const type of candidates) {
    if (
      typeof window.MediaRecorder.isTypeSupported !== 'function' ||
      window.MediaRecorder.isTypeSupported(type)
    ) {
      return type;
    }
  }
  return '';
}

export function useSpeechRecognition({
  apiBaseUrl,
  voiceLanguage = 'auto',
  uiLanguage = 'en',
  engine = 'auto',
  voiceFallbackEnabled = false,
  aiConfigured = false,
  translations,
  onInterimResult,
  onFinalResult,
}) {
  const SpeechRecognitionCtor = getSpeechRecognitionCtor();
  const hasNativeSpeech = Boolean(SpeechRecognitionCtor);
  const hasMediaRecorder =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof window !== 'undefined' &&
    typeof window.MediaRecorder !== 'undefined';

  const canUseServerStt = voiceFallbackEnabled && aiConfigured && hasMediaRecorder;
  const shouldUseServer =
    (engine === 'server' && canUseServerStt) ||
    (!hasNativeSpeech && canUseServerStt);
  const isSupported = hasNativeSpeech || canUseServerStt;

  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [error, setError] = useState('');
  const [announcement, setAnnouncement] = useState('');

  const recognitionRef = useRef(null);
  const recorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const chunksRef = useRef([]);
  const recordStartRef = useRef(0);
  const maxTimerRef = useRef(null);
  const transcribeAbortRef = useRef(null);
  const cancelledRef = useRef(false);
  const switchedToServerRef = useRef(false);
  const latestInterimRef = useRef('');
  const onInterimResultRef = useRef(onInterimResult);
  const onFinalResultRef = useRef(onFinalResult);

  useEffect(() => {
    onInterimResultRef.current = onInterimResult;
  }, [onInterimResult]);

  useEffect(() => {
    onFinalResultRef.current = onFinalResult;
  }, [onFinalResult]);

  const mapSpeechError = useCallback(
    (code) => {
      const ve = translations?.voiceErrors || {};
      switch (code) {
        case 'not-allowed':
        case 'service-not-allowed':
        case 'PermissionDeniedError':
        case 'NotAllowedError':
          return ve.permissionDenied || 'Microphone permission was denied. Please allow access in your browser settings.';
        case 'no-speech':
          return ve.noSpeech || 'No speech was detected. Please try speaking closer to the microphone.';
        case 'network':
          return ve.network || 'Voice recognition requires a network connection.';
        case 'language-not-supported':
          return ve.languageUnsupported || 'This language is not supported by your browser speech engine.';
        case 'audio-capture':
        case 'NotFoundError':
          return ve.noMic || 'No working microphone was found on this device.';
        default:
          return ve.generic || 'Voice input stopped unexpectedly. Please try again.';
      }
    },
    [translations]
  );

  const cleanupMediaRecorder = useCallback(() => {
    if (maxTimerRef.current) {
      clearTimeout(maxTimerRef.current);
      maxTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }
    recorderRef.current = null;
  }, []);

  const stopListening = useCallback(() => {
    cancelledRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if already stopped
      }
    }
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      try {
        recorderRef.current.stop();
      } catch {
        cleanupMediaRecorder();
      }
    }
  }, [cleanupMediaRecorder]);

  const cancelListening = useCallback(() => {
    cancelledRef.current = true;
    latestInterimRef.current = '';
    setError('');
    setIsListening(false);
    setAnnouncement(translations?.voiceStoppedAnnouncement || 'Stopped listening');

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }

    if (recorderRef.current && recorderRef.current.state === 'recording') {
      try {
        recorderRef.current.stop();
      } catch {
        cleanupMediaRecorder();
      }
    } else {
      cleanupMediaRecorder();
    }

    transcribeAbortRef.current?.abort();
    onInterimResultRef.current?.('');
  }, [cleanupMediaRecorder, translations]);

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore
      }
      cleanupMediaRecorder();
      transcribeAbortRef.current?.abort();
    };
  }, [cleanupMediaRecorder]);

  const startServerRecording = useCallback(async () => {
    const langCode = resolveRecognitionLang(voiceLanguage, uiLanguage);
    setError('');
    cancelledRef.current = false;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const mimeType = getSupportedRecorderMime();
      const recorder = mimeType
        ? new window.MediaRecorder(stream, { mimeType })
        : new window.MediaRecorder(stream);

      chunksRef.current = [];
      recordStartRef.current = Date.now();
      recorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const durationSeconds = Math.max(
          1,
          Math.round((Date.now() - recordStartRef.current) / 1000)
        );
        const recordedMime = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: recordedMime });
        cleanupMediaRecorder();
        setIsListening(false);
        setAnnouncement(translations?.voiceStoppedAnnouncement || 'Stopped listening');

        if (cancelledRef.current || blob.size < 100) {
          return;
        }

        const controller = new AbortController();
        transcribeAbortRef.current = controller;
        setIsTranscribing(true);

        try {
          const result = await transcribeAudio({
            apiBaseUrl,
            audioBlob: blob,
            durationSeconds,
            language: voiceLanguage === 'auto' ? 'auto' : langCode,
            signal: controller.signal,
          });

          if (!result.text) {
            setError(mapSpeechError('no-speech'));
            return;
          }

          onFinalResultRef.current?.(result.text, result.detectedLanguage);
        } catch (err) {
          if (err?.code !== 'ABORTED') {
            setError(err?.message || mapSpeechError('generic'));
          }
        } finally {
          setIsTranscribing(false);
          if (transcribeAbortRef.current === controller) {
            transcribeAbortRef.current = null;
          }
        }
      };

      recorder.start(250);
      setIsListening(true);
      setAnnouncement(translations?.voiceListeningAnnouncement || 'Listening');

      maxTimerRef.current = setTimeout(() => {
        if (recorderRef.current?.state === 'recording') {
          recorderRef.current.stop();
        }
      }, MAX_RECORDING_SECONDS * 1000);
    } catch (err) {
      cleanupMediaRecorder();
      setIsListening(false);
      const msg = mapSpeechError(err?.name || 'not-allowed');
      setError(msg);
      setAnnouncement(msg);
    }
  }, [
    apiBaseUrl,
    cleanupMediaRecorder,
    mapSpeechError,
    onFinalResult,
    translations,
    uiLanguage,
    voiceLanguage,
  ]);

  const startNativeRecognition = useCallback(() => {
    const langCode = resolveRecognitionLang(voiceLanguage, uiLanguage);
    setError('');
    cancelledRef.current = false;
    switchedToServerRef.current = false;
    latestInterimRef.current = '';

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.lang = langCode;

      let committedFinal = '';

      recognition.onstart = () => {
        setIsListening(true);
        setAnnouncement(translations?.voiceListeningAnnouncement || 'Listening');
      };

      recognition.onresult = (event) => {
        if (cancelledRef.current) return;
        let interim = '';
        let finalChunk = '';

        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const res = event.results[i];
          const text = res[0]?.transcript || '';
          if (res.isFinal) {
            finalChunk += text;
          } else {
            interim += text;
          }
        }

        if (finalChunk) {
          committedFinal = `${committedFinal} ${finalChunk}`.trim();
        }
        latestInterimRef.current = `${committedFinal} ${interim}`.trim();
        onInterimResultRef.current?.(latestInterimRef.current);
      };

      recognition.onerror = (event) => {
        if (cancelledRef.current) return;
        if (event.error === 'aborted') return;

        // If native language or network fails and server STT fallback is available, switch transparently
        if (
          (event.error === 'language-not-supported' ||
            event.error === 'service-not-allowed' ||
            event.error === 'network') &&
          canUseServerStt
        ) {
          switchedToServerRef.current = true;
          recognitionRef.current = null;
          setIsListening(false);
          startServerRecording();
          return;
        }

        const msg = mapSpeechError(event.error);
        setError(msg);
        setAnnouncement(msg);
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        if (switchedToServerRef.current) {
          switchedToServerRef.current = false;
          return;
        }
        setIsListening(false);
        setAnnouncement(translations?.voiceStoppedAnnouncement || 'Stopped listening');

        if (cancelledRef.current) return;
        const output = (committedFinal || latestInterimRef.current).trim();
        if (output) {
          onFinalResultRef.current?.(output, langCode);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      setIsListening(false);
      const msg = mapSpeechError(err?.name || 'generic');
      setError(msg);
      setAnnouncement(msg);
    }
  }, [
    SpeechRecognitionCtor,
    canUseServerStt,
    mapSpeechError,
    onFinalResult,
    onInterimResult,
    startServerRecording,
    translations,
    uiLanguage,
    voiceLanguage,
  ]);

  const startListening = useCallback(() => {
    if (isListening || isTranscribing) return;
    if (!isSupported) {
      const msg =
        translations?.voiceErrors?.unsupported ||
        'Voice input is not supported in this browser. Try Chrome or Edge, or enable server voice fallback.';
      setError(msg);
      setAnnouncement(msg);
      return;
    }

    if (shouldUseServer) {
      startServerRecording();
    } else {
      startNativeRecognition();
    }
  }, [
    isListening,
    isSupported,
    isTranscribing,
    shouldUseServer,
    startNativeRecognition,
    startServerRecording,
    translations,
  ]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  return {
    isSupported,
    hasNativeSpeech,
    usingServerStt: shouldUseServer,
    isListening,
    isTranscribing,
    error,
    announcement,
    clearError: () => setError(''),
    startListening,
    stopListening,
    cancelListening,
    toggleListening,
  };
}

