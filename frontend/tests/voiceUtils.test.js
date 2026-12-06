import test from 'node:test';
import assert from 'node:assert/strict';
import { detectLanguageByScript, pickBestVoice } from '../src/utils/detectLanguage.js';
import { chunkSpeechText, stripMarkdownForSpeech } from '../src/utils/markdownToSpeech.js';
import { UI_LANGUAGES, getTranslations } from '../src/utils/i18n.js';
import { getEnabledVoiceLanguages } from '../src/config/voiceLanguages.js';

test('detectLanguageByScript identifies English, Hindi, Kannada, and other Indian scripts', () => {
  assert.equal(detectLanguageByScript('How can I improve soil fertility?'), 'en-IN');
  assert.equal(detectLanguageByScript('मिट्टी की उर्वरता कैसे सुधारें?'), 'hi-IN');
  assert.equal(detectLanguageByScript('मिट्टी की उर्वरता', 'mr-IN'), 'mr-IN');
  assert.equal(detectLanguageByScript('ಮಣ್ಣಿನ ಫಲವತ್ತತೆಯನ್ನು ಹೇಗೆ ಹೆಚ್ಚಿಸುವುದು?'), 'kn-IN');
  assert.equal(detectLanguageByScript('வணக்கம் விவசாயி'), 'ta-IN');
  assert.equal(detectLanguageByScript('రైతులకు నಮಸ್కారం'), 'te-IN');
  assert.equal(detectLanguageByScript('കർഷകർക്ക് നമസ്കാരം'), 'ml-IN');
  assert.equal(detectLanguageByScript('কৃষকদের জন্য'), 'bn-IN');
  assert.equal(detectLanguageByScript('ખેડૂતો માટે'), 'gu-IN');
  assert.equal(detectLanguageByScript('ਕਿਸਾਨਾਂ ਲਈ'), 'pa-IN');
});

test('pickBestVoice prefers exact match, then language prefix, and returns null when missing', () => {
  const voices = [
    { name: 'English US', lang: 'en-US', voiceURI: 'en-us' },
    { name: 'Hindi India', lang: 'hi-IN', voiceURI: 'hi-in' },
  ];

  assert.equal(pickBestVoice(voices, 'hi-IN')?.voiceURI, 'hi-in');
  assert.equal(pickBestVoice(voices, 'en-IN')?.voiceURI, 'en-us');
  assert.equal(pickBestVoice(voices, 'kn-IN'), null);
});

test('stripMarkdownForSpeech removes code blocks, tables, URLs, headings, and emojis', () => {
  const md = [
    '# Soil Tips 🌱',
    '',
    '**Compost** helps retain water. Visit [FarmGrid](https://farmgrid-wine.vercel.app/) or https://example.com.',
    '',
    '| Crop | Season |',
    '| --- | --- |',
    '| Paddy | Kharif |',
    '',
    '```python',
    'print("secret code")',
    '```',
  ].join('\n');

  const spoken = stripMarkdownForSpeech(md);
  assert.ok(spoken.includes('Soil Tips'));
  assert.ok(spoken.includes('Compost helps retain water.'));
  assert.ok(spoken.includes('Visit FarmGrid'));
  assert.ok(spoken.includes('code block omitted'));
  assert.ok(!spoken.includes('https://'));
  assert.ok(!spoken.includes('print("secret code")'));
  assert.ok(!spoken.includes('🌱'));
  assert.ok(!spoken.includes('---'));
  assert.ok(!spoken.includes('#'));
});

test('chunkSpeechText splits long responses into sentence-sized chunks under maxChunkLength', () => {
  const longText =
    'First sentence about soil preparation. Second sentence about irrigation methods! Third sentence has many words, including organic compost, vermicompost, green manure, crop rotation, mulching, and balanced NPK fertilization for healthy harvests.';
  const chunks = chunkSpeechText(longText, 90);
  assert.ok(chunks.length >= 3);
  for (const chunk of chunks) {
    assert.ok(chunk.length <= 90, `Chunk too long: ${chunk.length}`);
  }
});

test('All 10 UI and voice languages are enabled and resolve complete translations', () => {
  assert.equal(UI_LANGUAGES.length, 10);
  assert.equal(getEnabledVoiceLanguages().length, 10);

  for (const { id } of UI_LANGUAGES) {
    const t = getTranslations(id);
    assert.ok(t.welcomeTitle.length > 0);
    assert.equal(t.suggestions.length, 4);
    assert.ok(t.voiceSettings.tabVoice.length > 0);
    assert.ok(t.settingsModal.languageLabel.length > 0);
  }
});

