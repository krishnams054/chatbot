import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import { useTheme } from '../hooks/useTheme.js';
import { useVoiceSettings } from '../hooks/useVoiceSettings.js';
import { fetchHealth } from '../services/api.js';
import { getTranslations } from '../utils/i18n.js';

const SettingsContext = createContext(null);

export function SettingsProvider({
  children,
  apiBaseUrl,
  storagePrefix = 'farmgridai',
  enableVoice = true,
}) {
  const [language, setLanguage] = useLocalStorage(
    `${storagePrefix}:language`,
    'en'
  );
  const { theme, setTheme, resolvedTheme, isDark } = useTheme(
    `${storagePrefix}:theme`
  );
  const voiceSettings = useVoiceSettings(storagePrefix);

  const [health, setHealth] = useState({
    checked: false,
    reachable: false,
    aiConfigured: false,
    provider: 'gemini',
    model: 'gemini-3.5-flash-lite',
    voiceFallbackEnabled: false,
    sttModel: 'gemini-3.5-flash-lite',
    ttsModel: 'gemini-2.5-flash-preview-tts',
  });

  const refreshHealth = useCallback(
    async (signal) => {
      const result = await fetchHealth(apiBaseUrl, signal);
      if (!signal?.aborted) {
        setHealth({ checked: true, ...result });
      }
      return result;
    },
    [apiBaseUrl]
  );

  useEffect(() => {
    const controller = new AbortController();
    refreshHealth(controller.signal);
    return () => controller.abort();
  }, [refreshHealth]);

  const t = getTranslations(language);

  return (
    <SettingsContext.Provider
      value={{
        apiBaseUrl,
        enableVoice,
        language,
        setLanguage,
        theme,
        setTheme,
        resolvedTheme,
        isDark,
        health,
        refreshHealth,
        voiceSettings,
        t,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used inside SettingsProvider');
  }
  return ctx;
}
