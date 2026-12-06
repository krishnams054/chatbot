import { useCallback } from 'react';
import { useLocalStorage } from './useLocalStorage.js';

export function useVoiceSettings(storagePrefix = 'farmgridai') {
  const [voiceLanguage, setVoiceLanguage] = useLocalStorage(
    `${storagePrefix}:voice:language`,
    'auto'
  );
  const [autoSend, setAutoSend] = useLocalStorage(
    `${storagePrefix}:voice:autoSendEnabled`,
    true
  );
  const [autoRead, setAutoRead] = useLocalStorage(
    `${storagePrefix}:voice:autoRead`,
    false
  );
  const [rate, setRate] = useLocalStorage(`${storagePrefix}:voice:rate`, 1);
  const [pitch, setPitch] = useLocalStorage(`${storagePrefix}:voice:pitch`, 1);
  const [engine, setEngine] = useLocalStorage(
    `${storagePrefix}:voice:engine`,
    'auto'
  );
  const [voicesByLang, setVoicesByLang] = useLocalStorage(
    `${storagePrefix}:voice:voicesByLang`,
    {}
  );

  const setVoiceForLanguage = useCallback(
    (langCode, voiceURI) => {
      setVoicesByLang((prev) => ({
        ...(prev || {}),
        [langCode]: voiceURI,
      }));
    },
    [setVoicesByLang]
  );

  return {
    voiceLanguage,
    setVoiceLanguage,
    autoSend,
    setAutoSend,
    autoRead,
    setAutoRead,
    rate,
    setRate,
    pitch,
    setPitch,
    engine,
    setEngine,
    voicesByLang: voicesByLang || {},
    setVoiceForLanguage,
  };
}

