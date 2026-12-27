// Real radio TTS via Gemini native speech generation.
// Docs: POST /v1beta/models/{model}:generateContent with
// generationConfig.responseModalities=["AUDIO"] and
// speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName.
// Response: candidates[0].content.parts[].inlineData.data = base64 raw PCM
// (signed 16-bit little-endian, 24 kHz, mono).
//
// Long-form (قصه شب / خلاصه کتاب, 20–30 min): raw WAV would be ~72MB for
// 25 minutes, far beyond D1-chunk storage and podcast download norms. So
// production is segmented and resumable: each script chunk (~900 chars,
// ~100s of speech, one per request; more per request hits Worker limits) is voiced, MP3-encoded in the Worker (48kbps mono
// speech ≈ 0.36MB/min, ~9MB per 25-min episode) and appended to chunk
// storage; a later request resumes at the next unfinished segment.

import { Mp3Encoder } from '@breezystack/lamejs';

export const GEMINI_TTS_MODEL_CANDIDATES = [
  'gemini-3.1-flash-tts-preview',
  'gemini-2.5-pro-preview-tts',
  'gemini-2.5-flash-preview-tts',
] as const;

export const RADIO_TTS_VOICE = 'Sulafat'; // warm prebuilt voice
export const RADIO_TTS_SAMPLE_RATE = 24000;
/** ~37 minutes of narration at the measured rate below. */
export const RADIO_TTS_MAX_SCRIPT_CHARS = 20000;
export const TTS_CHUNK_MAX_CHARS = 900;
/** Segments voiced per generate-tts request (keeps Worker CPU/time bounded). */
export const TTS_SEGMENTS_PER_REQUEST = 1;
export const RADIO_TTS_MP3_KBPS = 48;

/**
 * Measured on published episodes 2026-12-26: ~750 Persian chars ≈ 85s of
 * Sulafat narration => ~530 chars/minute.
 */
export const PERSIAN_TTS_CHARS_PER_MINUTE = 530;
/** Kave's long-form standard for قصه شب and خلاصه کتاب: 20–30 minutes. */
export const LONGFORM_TARGET_MINUTES = { min: 20, max: 30 } as const;
export const LONGFORM_TARGET_CHARS = {
  min: LONGFORM_TARGET_MINUTES.min * PERSIAN_TTS_CHARS_PER_MINUTE, // 10600
  max: LONGFORM_TARGET_MINUTES.max * PERSIAN_TTS_CHARS_PER_MINUTE, // 15900
} as const;

export function estimateNarrationMinutes(script: string): number {
  return cleanScriptForTts(script).length / PERSIAN_TTS_CHARS_PER_MINUTE;
}

/** Encode 16-bit mono PCM to MP3 bytes (speech bitrate, Worker-safe). */
export function encodePcmToMp3(
  pcm: Uint8Array,
  sampleRate = RADIO_TTS_SAMPLE_RATE,
  kbps = RADIO_TTS_MP3_KBPS
): Uint8Array {
  const raw = new Int16Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.byteLength / 2));
  // Downsample 24kHz -> 16kHz before encoding: speech stays clear at
  // 48kbps and Worker CPU for the MP3 encode drops by a third (1102s).
  let samples = raw;
  let encodeRate = sampleRate;
  if (sampleRate === 24000) {
    const out = new Int16Array(Math.floor(raw.length * 2 / 3));
    for (let i = 0; i < out.length; i += 1) {
      const pos = i * 1.5;
      const lo = Math.floor(pos);
      const hi = Math.min(raw.length - 1, lo + 1);
      out[i] = Math.round(raw[lo] + (raw[hi] - raw[lo]) * (pos - lo));
    }
    samples = out;
    encodeRate = 16000;
  }
  const encoder = new Mp3Encoder(1, encodeRate, kbps);
  const parts: Uint8Array[] = [];
  const BLOCK = 1152;
  for (let i = 0; i < samples.length; i += BLOCK) {
    const out = encoder.encodeBuffer(samples.subarray(i, i + BLOCK));
    if (out.length) parts.push(Uint8Array.from(out));
  }
  const tail = encoder.flush();
  if (tail.length) parts.push(Uint8Array.from(tail));
  const total = parts.reduce((s, p) => s + p.byteLength, 0);
  const mp3 = new Uint8Array(total);
  let off = 0;
  for (const part of parts) {
    mp3.set(part, off);
    off += part.byteLength;
  }
  return mp3;
}

export function cleanScriptForTts(script: string): string {
  return String(script || '')
    .replace(/\r\n/g, '\n')
    // Drop stage directions in brackets/parentheses on their own lines.
    .replace(/^\s*[\[(][^\])\n]{0,80}[\])]\s*$/gm, '')
    // Strip speaker labels like «مجری:» / «گوینده ۱:» at line starts.
    .replace(/^\s*(?:مجری|گوینده|راوی|مهمان|کارشناس)(?:\s*[۰-۹0-9]+)?\s*[:：]\s*/gm, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function splitScriptForTts(script: string, maxChars = TTS_CHUNK_MAX_CHARS): string[] {
  const text = cleanScriptForTts(script);
  if (!text) return [];
  const sentences = text
    .split(/(?<=[.!؟?؛\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const chunks: string[] = [];
  let current = '';
  const push = () => {
    if (current.trim()) chunks.push(current.trim());
    current = '';
  };
  for (const sentence of sentences) {
    if (sentence.length > maxChars) {
      push();
      // Hard-split an over-long sentence on word boundaries.
      let rest = sentence;
      while (rest.length > maxChars) {
        let cut = rest.lastIndexOf(' ', maxChars);
        if (cut < maxChars * 0.5) cut = maxChars;
        chunks.push(rest.slice(0, cut).trim());
        rest = rest.slice(cut).trim();
      }
      if (rest) current = rest;
      continue;
    }
    if (current && current.length + 1 + sentence.length > maxChars) push();
    current = current ? `${current} ${sentence}` : sentence;
  }
  push();
  return chunks;
}

export function pcmDurationSeconds(pcmByteLength: number, sampleRate = RADIO_TTS_SAMPLE_RATE): number {
  // 16-bit mono => 2 bytes per sample.
  return pcmByteLength / 2 / sampleRate;
}

export function buildWavFromPcmChunks(
  pcmChunks: Uint8Array[],
  sampleRate = RADIO_TTS_SAMPLE_RATE
): Uint8Array {
  const pcmLength = pcmChunks.reduce((sum, c) => sum + c.byteLength, 0);
  const wav = new Uint8Array(44 + pcmLength);
  const view = new DataView(wav.buffer);
  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) wav[offset + i] = text.charCodeAt(i);
  };
  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + pcmLength, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM fmt chunk size
  view.setUint16(20, 1, true); // audio format PCM
  view.setUint16(22, 1, true); // channels: mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeAscii(36, 'data');
  view.setUint32(40, pcmLength, true);
  let offset = 44;
  for (const chunk of pcmChunks) {
    wav.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return wav;
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export interface RadioTtsResult {
  wavBytes: Uint8Array;
  durationSeconds: number;
  model: string;
  chunkCount: number;
}

export class RadioTtsError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

async function ttsChunk(
  apiKey: string,
  text: string,
  voiceName: string
): Promise<{ pcm: Uint8Array; model: string }> {
  let lastDetail = 'خطای نامشخص سرویس TTS جمینای';
  let lastStatus = 502;
  for (const model of GEMINI_TTS_MODEL_CANDIDATES) {
    let res: Response;
    try {
      res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey.trim() },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text:
                      'با صدای گرم، صمیمی و حرفه‌ای گوینده رادیوی فارسی بخوان؛ شمرده، با مکث‌های طبیعی و حس شاعرانه. فقط متن زیر را بخوان و چیزی اضافه نکن:\n\n' +
                      text,
                  },
                ],
              },
            ],
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName } },
              },
            },
          }),
          signal: AbortSignal.timeout(90000),
        }
      );
    } catch (err) {
      lastDetail = err instanceof Error ? err.message : String(err);
      lastStatus = 504;
      continue;
    }
    const data = (await res.json().catch(() => ({}))) as {
      candidates?: Array<{ content?: { parts?: Array<{ inlineData?: { data?: string } }> } }>;
      error?: { message?: string };
    };
    if (res.ok) {
      const parts = data.candidates?.[0]?.content?.parts || [];
      const pcmParts = parts
        .map((p) => p.inlineData?.data)
        .filter((d): d is string => Boolean(d))
        .map(base64ToBytes);
      if (pcmParts.length) {
        const total = pcmParts.reduce((s, c) => s + c.byteLength, 0);
        const pcm = new Uint8Array(total);
        let off = 0;
        for (const part of pcmParts) {
          pcm.set(part, off);
          off += part.byteLength;
        }
        return { pcm, model };
      }
      lastDetail = 'پاسخ TTS جمینای بدون داده صوتی بود.';
      lastStatus = 502;
      continue;
    }
    lastDetail = data.error?.message || `HTTP ${res.status}`;
    lastStatus = res.status;
    // Only fall through to the next model for availability-style errors.
    if (![404, 429, 500, 503].includes(res.status)) break;
  }
  throw new RadioTtsError(`تولید صدا با TTS جمینای ناموفق بود: ${lastDetail}`, lastStatus);
}

export async function generateRadioTtsWav(
  apiKey: string,
  script: string,
  voiceName: string = RADIO_TTS_VOICE
): Promise<RadioTtsResult> {
  const cleaned = cleanScriptForTts(script);
  if (!cleaned) throw new RadioTtsError('متن سناریو برای تولید صدا خالی است.', 409);
  if (cleaned.length > RADIO_TTS_MAX_SCRIPT_CHARS) {
    throw new RadioTtsError(
      `متن سناریو برای TTS بیش از حد بلند است (${cleaned.length} نویسه؛ حداکثر ${RADIO_TTS_MAX_SCRIPT_CHARS}). سناریو را کوتاه‌تر کنید یا فایل صوتی بارگذاری کنید.`,
      409
    );
  }
  const chunks = splitScriptForTts(cleaned);
  const pcmChunks: Uint8Array[] = [];
  let model = '';
  for (const chunk of chunks) {
    const result = await ttsChunk(apiKey, chunk, voiceName);
    pcmChunks.push(result.pcm);
    model = result.model;
  }
  const wavBytes = buildWavFromPcmChunks(pcmChunks);
  const pcmLength = wavBytes.byteLength - 44;
  return {
    wavBytes,
    durationSeconds: Math.round(pcmDurationSeconds(pcmLength)),
    model,
    chunkCount: chunks.length,
  };
}

export interface RadioTtsSegmentResult {
  mp3Bytes: Uint8Array;
  durationSeconds: number;
  model: string;
}

/**
 * Voice ONE script chunk and return MP3 bytes. Concatenated segment MP3s
 * form one playable episode file (frame-aligned, no Xing header needed).
 */
export async function generateRadioTtsSegmentMp3(
  apiKey: string,
  chunkText: string,
  voiceName: string = RADIO_TTS_VOICE
): Promise<RadioTtsSegmentResult> {
  const { pcm, model } = await ttsChunk(apiKey, chunkText, voiceName);
  return {
    mp3Bytes: encodePcmToMp3(pcm),
    durationSeconds: pcmDurationSeconds(pcm.byteLength),
    model,
  };
}

/** Stable fingerprint so resumable production never mixes two scripts. */
export function ttsScriptFingerprint(script: string): string {
  const text = cleanScriptForTts(script);
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
  }
  return `${text.length}-${h1.toString(16)}${h2.toString(16)}`;
}

export interface TtsProductionProgress {
  scriptFingerprint: string;
  segmentsTotal: number;
  segmentsDone: number;
  /** Next storage row index to write (rows >= this are stale on resume). */
  nextRowIndex: number;
  byteSize: number;
  durationSeconds: number;
  complete: boolean;
  model?: string;
  updatedAt: string;
}

export function parseTtsProgress(raw: unknown): TtsProductionProgress | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const p = JSON.parse(raw) as Partial<TtsProductionProgress>;
    if (!p.scriptFingerprint || typeof p.segmentsTotal !== 'number') return null;
    return {
      scriptFingerprint: String(p.scriptFingerprint),
      segmentsTotal: Number(p.segmentsTotal) || 0,
      segmentsDone: Number(p.segmentsDone) || 0,
      nextRowIndex: Number(p.nextRowIndex) || 0,
      byteSize: Number(p.byteSize) || 0,
      durationSeconds: Number(p.durationSeconds) || 0,
      complete: Boolean(p.complete),
      model: p.model ? String(p.model) : undefined,
      updatedAt: String(p.updatedAt || ''),
    };
  } catch {
    return null;
  }
}
