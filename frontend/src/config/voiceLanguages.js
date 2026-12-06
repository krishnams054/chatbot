/**
 * Config-driven voice & UI languages list.
 * Edit `enabled` or add new entries here to control available languages.
 */
export const VOICE_LANGUAGES = [
  {
    code: 'en-IN',
    uiCode: 'en',
    shortLabel: 'EN',
    label: 'English (India)',
    nativeLabel: 'English',
    speechRecognitionLang: 'en-IN',
    ttsLang: 'en-IN',
    enabled: true,
  },
  {
    code: 'hi-IN',
    uiCode: 'hi',
    shortLabel: 'हिं',
    label: 'Hindi',
    nativeLabel: 'हिन्दी',
    speechRecognitionLang: 'hi-IN',
    ttsLang: 'hi-IN',
    enabled: true,
  },
  {
    code: 'kn-IN',
    uiCode: 'kn',
    shortLabel: 'ಕ',
    label: 'Kannada',
    nativeLabel: 'ಕನ್ನಡ',
    speechRecognitionLang: 'kn-IN',
    ttsLang: 'kn-IN',
    enabled: true,
  },
  {
    code: 'ta-IN',
    uiCode: 'ta',
    shortLabel: 'த',
    label: 'Tamil',
    nativeLabel: 'தமிழ்',
    speechRecognitionLang: 'ta-IN',
    ttsLang: 'ta-IN',
    enabled: true,
  },
  {
    code: 'te-IN',
    uiCode: 'te',
    shortLabel: 'ತೆ',
    label: 'Telugu',
    nativeLabel: 'తెలుగు',
    speechRecognitionLang: 'te-IN',
    ttsLang: 'te-IN',
    enabled: true,
  },
  {
    code: 'ml-IN',
    uiCode: 'ml',
    shortLabel: 'മ',
    label: 'Malayalam',
    nativeLabel: 'മലയാളം',
    speechRecognitionLang: 'ml-IN',
    ttsLang: 'ml-IN',
    enabled: true,
  },
  {
    code: 'mr-IN',
    uiCode: 'mr',
    shortLabel: 'म',
    label: 'Marathi',
    nativeLabel: 'मराठी',
    speechRecognitionLang: 'mr-IN',
    ttsLang: 'mr-IN',
    enabled: true,
  },
  {
    code: 'bn-IN',
    uiCode: 'bn',
    shortLabel: 'বা',
    label: 'Bengali',
    nativeLabel: 'বাংলা',
    speechRecognitionLang: 'bn-IN',
    ttsLang: 'bn-IN',
    enabled: true,
  },
  {
    code: 'gu-IN',
    uiCode: 'gu',
    shortLabel: 'ગુ',
    label: 'Gujarati',
    nativeLabel: 'ગુજરાતી',
    speechRecognitionLang: 'gu-IN',
    ttsLang: 'gu-IN',
    enabled: true,
  },
  {
    code: 'pa-IN',
    uiCode: 'pa',
    shortLabel: 'ਪੰ',
    label: 'Punjabi',
    nativeLabel: 'ਪੰਜਾਬੀ',
    speechRecognitionLang: 'pa-IN',
    ttsLang: 'pa-IN',
    enabled: true,
  },
];

export function getEnabledVoiceLanguages() {
  return VOICE_LANGUAGES.filter((lang) => lang.enabled);
}

export function getVoiceLanguageByCode(code) {
  return (
    VOICE_LANGUAGES.find((lang) => lang.code === code) || VOICE_LANGUAGES[0]
  );
}

export function resolveRecognitionLang(voiceLangSetting, uiLanguage = 'en') {
  if (voiceLangSetting && voiceLangSetting !== 'auto') {
    return getVoiceLanguageByCode(voiceLangSetting).speechRecognitionLang;
  }
  const byUi = VOICE_LANGUAGES.find((lang) => lang.uiCode === uiLanguage);
  return byUi ? byUi.speechRecognitionLang : 'en-IN';
}
