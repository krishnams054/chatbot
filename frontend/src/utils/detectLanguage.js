const SCRIPT_PATTERNS = [
  { regex: /[\u0C80-\u0CFF]/g, lang: 'kn-IN' }, // Kannada
  { regex: /[\u0B80-\u0BFF]/g, lang: 'ta-IN' }, // Tamil
  { regex: /[\u0C00-\u0C7F]/g, lang: 'te-IN' }, // Telugu
  { regex: /[\u0D00-\u0D7F]/g, lang: 'ml-IN' }, // Malayalam
  { regex: /[\u0980-\u09FF]/g, lang: 'bn-IN' }, // Bengali
  { regex: /[\u0A80-\u0AFF]/g, lang: 'gu-IN' }, // Gujarati
  { regex: /[\u0A00-\u0A7F]/g, lang: 'pa-IN' }, // Gurmukhi (Punjabi)
  { regex: /[\u0900-\u097F]/g, lang: 'hi-IN' }, // Devanagari (Hindi / Marathi)
];

/**
 * Detects the dominant language of text by counting Unicode script matches.
 * Devanagari maps to Hindi (or Marathi if preferredLanguage === 'mr-IN').
 */
export function detectLanguageByScript(text = '', preferredLanguage = 'auto') {
  if (!text || typeof text !== 'string') {
    return 'en-IN';
  }

  let bestLang = 'en-IN';
  let bestCount = 0;

  for (const { regex, lang } of SCRIPT_PATTERNS) {
    const matches = text.match(regex);
    const count = matches ? matches.length : 0;
    if (count > bestCount) {
      bestCount = count;
      bestLang = lang;
    }
  }

  if (bestLang === 'hi-IN' && preferredLanguage === 'mr-IN') {
    return 'mr-IN';
  }

  return bestLang;
}

/**
 * Picks the best matching SpeechSynthesisVoice for a BCP-47 language tag (e.g. 'kn-IN').
 * Returns null if no voice matches the target language family (e.g. missing Kannada/Hindi voice).
 */
export function pickBestVoice(voices = [], langCode = 'en-IN', preferredVoiceURI = '') {
  if (!Array.isArray(voices) || voices.length === 0) {
    return null;
  }

  const normalizedTarget = langCode.toLowerCase();
  const baseLang = normalizedTarget.split('-')[0];

  if (preferredVoiceURI) {
    const saved = voices.find((v) => v.voiceURI === preferredVoiceURI);
    if (saved && saved.lang?.toLowerCase().startsWith(baseLang)) {
      return saved;
    }
  }

  const exact = voices.find(
    (v) => v.lang?.toLowerCase().replace('_', '-') === normalizedTarget
  );
  if (exact) return exact;

  const baseMatch = voices.find(
    (v) =>
      v.lang?.toLowerCase().replace('_', '-').startsWith(`${baseLang}-`) ||
      v.lang?.toLowerCase() === baseLang
  );
  if (baseMatch) return baseMatch;

  return null;
}
