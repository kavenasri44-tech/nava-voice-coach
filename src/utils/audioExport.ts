function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function encodeMonoWavBuffer(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const numSamples = samples.length;
  const dataLength = numSamples * 2;
  const buffer = new ArrayBuffer(44 + dataLength);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataLength, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM linear
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeAscii(36, 'data');
  view.setUint32(40, dataLength, true);

  // Peak normalize slightly below full scale (-1 dBFS) for balanced Radio/YouTube loudness
  let peak = 0;
  for (let i = 0; i < numSamples; i++) {
    const abs = Math.abs(samples[i]);
    if (abs > peak) peak = abs;
  }
  const gain = peak > 0.02 ? Math.min(3.0, 0.89 / peak) : 1;

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i] * gain));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  return buffer;
}

/**
 * Converts recorded browser audio (commonly audio/webm on Chrome/Android) into
 * compact normalized 16-bit mono PCM WAV so Radio Nava tracks are natively playable
 * on all devices AND accepted by YouTube Podcast RSS ingestion.
 */
export async function preparePodcastCompatibleAudio(
  base64Audio: string,
  mimeType: string,
  durationSeconds: number
): Promise<{ base64Audio: string; mimeType: string }> {
  const cleanMime = String(mimeType || '').split(';')[0].trim().toLowerCase();
  if (cleanMime === 'audio/mpeg' || cleanMime === 'audio/wav') {
    return { base64Audio, mimeType: cleanMime };
  }

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx || typeof OfflineAudioContext === 'undefined') {
      return { base64Audio, mimeType };
    }

    const inputBytes = base64ToUint8Array(base64Audio);
    const decodeCtx = new AudioCtx();
    let decoded: AudioBuffer;
    try {
      const copy = inputBytes.buffer.slice(inputBytes.byteOffset, inputBytes.byteOffset + inputBytes.byteLength) as ArrayBuffer;
      decoded = await decodeCtx.decodeAudioData(copy);
    } finally {
      decodeCtx.close().catch(() => {});
    }

    const actualSeconds = decoded.duration > 0 ? decoded.duration : Math.max(1, durationSeconds);
    const candidateRates = actualSeconds > 55 ? [16000, 11025] : [22050, 16000, 11025];

    for (const targetRate of candidateRates) {
      const frameCount = Math.max(1, Math.ceil(decoded.duration * targetRate));
      const offline = new OfflineAudioContext(1, frameCount, targetRate);
      const source = offline.createBufferSource();
      source.buffer = decoded;
      source.connect(offline.destination);
      source.start(0);
      const rendered = await offline.startRendering();
      const wavBuffer = encodeMonoWavBuffer(rendered.getChannelData(0), targetRate);
      const wavBase64 = arrayBufferToBase64(wavBuffer);
      if (wavBase64.length <= 3_300_000) {
        return { base64Audio: wavBase64, mimeType: 'audio/wav' };
      }
    }

    return { base64Audio, mimeType };
  } catch {
    return { base64Audio, mimeType };
  }
}
