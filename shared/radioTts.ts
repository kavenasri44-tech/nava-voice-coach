// Real radio TTS via Gemini native speech generation.
// Docs: POST /v1beta/models/{model}:generateContent with
// generationConfig.responseModalities=["AUDIO"] and
// speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName.
// Response: candidates[0].content.parts[].inlineData.data = base64 raw PCM
// (signed 16-bit little-endian, 24 kHz, mono). We wrap concatenated PCM in WAV.

export const GEMINI_TTS_MODEL_CANDIDATES = [
  'gemini-3.1-flash-tts-preview',
  'gemini-2.5-flash-preview-tts',
] as const;

export const RADIO_TTS_VOICE = 'Sulafat'; // warm prebuilt voice
export const RADIO_TTS_SAMPLE_RATE = 24000;
export const RADIO_TTS_MAX_SCRIPT_CHARS = 6000;
const TTS_CHUNK_MAX_CHARS = 900;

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
