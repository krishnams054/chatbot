/**
 * Parses a sample rate from a Gemini audio mimeType such as
 * "audio/L16;codec=pcm;rate=24000" (defaults to 24000 Hz).
 */
export function parseSampleRate(mimeType = '') {
  const match = /rate=(\d+)/i.exec(mimeType);
  const parsed = match ? Number.parseInt(match[1], 10) : 24000;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 24000;
}

/**
 * Wraps raw signed 16-bit little-endian PCM bytes in a standard 44-byte RIFF/WAVE header.
 */
export function wrapPcmAsWav(pcmBuffer, { sampleRate = 24000, channels = 1, bitsPerSample = 16 } = {}) {
  // If buffer is already a RIFF/WAVE file, return as-is
  if (
    pcmBuffer.length >= 12 &&
    pcmBuffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    pcmBuffer.subarray(8, 12).toString('ascii') === 'WAVE'
  ) {
    return pcmBuffer;
  }

  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // PCM audio format = 1
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

