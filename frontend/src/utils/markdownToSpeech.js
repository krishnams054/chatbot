/**
 * Strips Markdown formatting, code blocks, URLs, table syntax, and emojis
 * into natural spoken text.
 */
export function stripMarkdownForSpeech(rawText = '') {
  if (!rawText || typeof rawText !== 'string') return '';

  let text = rawText;

  // Replace fenced code blocks with a spoken placeholder
  text = text.replace(/```[\s\S]*?```/g, ' code block omitted. ');

  // Replace markdown links [label](url) with just label
  text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '$1');

  // Remove bare URLs
  text = text.replace(/https?:\/\/\S+/g, '');

  // Remove inline code backticks while preserving the identifier inside
  text = text.replace(/`([^`]+)`/g, '$1');

  // Remove markdown table separator rows (|---|---|)
  text = text.replace(/^\s*\|?(?:\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?\s*$/gm, '');

  // Replace table pipes with commas/spaces so rows read cleanly
  text = text.replace(/\|/g, ', ');

  // Strip heading markers (#, ##, ...)
  text = text.replace(/^\s{0,3}#{1,6}\s+/gm, '');

  // Strip blockquote markers
  text = text.replace(/^\s*>\s?/gm, '');

  // Strip unordered & ordered list markers
  text = text.replace(/^\s*[-*+]\s+/gm, '');
  text = text.replace(/^\s*\d+\.\s+/gm, '');

  // Strip bold/italic/strikethrough markers
  text = text.replace(/(\*\*|__|\*|_|~~)/g, '');

  // Strip emojis and pictographs
  text = text.replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '');

  // Collapse repeated punctuation and whitespace
  text = text.replace(/\s*,\s*,+/g, ', ');
  text = text.replace(/\n{2,}/g, '. ');
  text = text.replace(/\n/g, ' ');
  text = text.replace(/\s{2,}/g, ' ').trim();

  return text;
}

/**
 * Splits cleaned text into sentence-sized chunks (<= maxChunkLength chars)
 * so browser SpeechSynthesis avoids Chrome's ~15-second utterance cutoff bug.
 */
export function chunkSpeechText(text = '', maxChunkLength = 175) {
  const cleaned = (text || '').trim();
  if (!cleaned) return [];

  // Split at sentence endings (including Devanagari danda '।' and '॥')
  const rawSentences = cleaned
    .split(/(?<=[.!?।॥])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks = [];

  for (const sentence of rawSentences) {
    if (sentence.length <= maxChunkLength) {
      chunks.push(sentence);
      continue;
    }

    // Sub-split long sentences at commas or spaces
    const words = sentence.split(/\s+/);
    let current = '';

    for (const word of words) {
      if (!current) {
        current = word;
      } else if (current.length + 1 + word.length <= maxChunkLength) {
        current += ` ${word}`;
      } else {
        chunks.push(current);
        current = word;
      }
    }

    if (current) {
      chunks.push(current);
    }
  }

  return chunks;
}

