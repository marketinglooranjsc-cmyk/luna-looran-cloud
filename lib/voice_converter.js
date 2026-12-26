import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getSettings } from './storage.js';
import { synthesizeVietnameseFemale } from './tts.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const VOICES_DIR = path.join(DATA_DIR, 'generated_voices');
const HISTORY_FILE = path.join(DATA_DIR, 'voice_conversions.json');

function ensureDirs() {
  if (!fs.existsSync(VOICES_DIR)) {
    fs.mkdirSync(VOICES_DIR, { recursive: true });
  }
}

export function getConvertedVoiceFilePath(fileName) {
  const safe = path.basename(String(fileName || ''));
  return path.join(VOICES_DIR, safe);
}

export function listConvertedVoices() {
  ensureDirs();
  if (!fs.existsSync(HISTORY_FILE)) return [];
  try {
    const list = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'));
    return Array.isArray(list) ? list.filter((x) => x.fileName && fs.existsSync(path.join(VOICES_DIR, x.fileName))) : [];
  } catch {
    return [];
  }
}

function saveHistory(list) {
  ensureDirs();
  const trimmed = list.slice(0, 25);
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(trimmed, null, 2), 'utf8');
  return trimmed;
}

function normalizeAudioMime(mimeType, fileName = '') {
  const m = String(mimeType || '').toLowerCase();
  const ext = path.extname(String(fileName || '')).toLowerCase();
  if (m.includes('mpeg') || m.includes('mp3') || ext === '.mp3') return 'audio/mp3';
  if (m.includes('wav') || ext === '.wav') return 'audio/wav';
  if (m.includes('ogg') || ext === '.ogg') return 'audio/ogg';
  if (m.includes('mp4') || m.includes('m4a') || m.includes('aac') || ext === '.m4a' || ext === '.aac') return 'audio/mp4';
  if (m.includes('webm') || ext === '.webm') return 'audio/webm';
  return 'audio/mp3';
}

export async function transcribeAudioWithGemini(audioBase64, mimeType, apiKey) {
  if (!apiKey) {
    throw new Error('Chưa có Gemini API Key để nhận diện lời thoại từ file MP3.');
  }

  const models = ['gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-3.5-transcribe'];
  const prompt =
    'Hãy nghe kỹ đoạn âm thanh này và chép lại CHÍNH XÁC 100% nguyên văn lời nói tiếng Việt trong file (có chấm câu, ngắt nhịp tự nhiên để đọc lại bằng TTS). Chỉ xuất ra đúng nội dung lời thoại, tuyệt đối không viết thêm tiêu đề, dấu ngoặc kép hay lời giải thích nào.';

  let lastErr = null;
  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { inlineData: { mimeType, data: audioBase64 } },
                { text: prompt },
              ],
            },
          ],
          generationConfig: { temperature: 0.1 },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error?.message || `Gemini (${model}) HTTP ${res.status}`);
      }
      const transcript = (data?.candidates?.[0]?.content?.parts || [])
        .map((p) => p.text || '')
        .join('')
        .trim();
      if (!transcript) {
        throw new Error('Không nghe thấy lời thoại rõ ràng trong file âm thanh.');
      }
      return { transcript, transcribeModel: model };
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Không thể bóc tách lời thoại từ file âm thanh.');
}

function splitLongTranscriptForTts(text, maxChars = 420) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= maxChars) return [clean];

  const sentences = clean.split(/(?<=[.!?…;\n])\s+/);
  const chunks = [];
  let cur = '';
  for (const s of sentences) {
    if ((cur + ' ' + s).trim().length <= maxChars) {
      cur = (cur + ' ' + s).trim();
    } else {
      if (cur) chunks.push(cur);
      cur = s;
    }
  }
  if (cur) chunks.push(cur);
  return chunks;
}

function concatWavBuffers(wavBuffers) {
  if (wavBuffers.length === 1) return wavBuffers[0];
  const pcmParts = [];
  let sampleRate = 24000;
  let numChannels = 1;
  let bitsPerSample = 16;

  for (const buf of wavBuffers) {
    if (buf.length > 44 && buf.toString('ascii', 0, 4) === 'RIFF') {
      sampleRate = buf.readUInt32LE(24) || 24000;
      numChannels = buf.readUInt16LE(22) || 1;
      bitsPerSample = buf.readUInt16LE(34) || 16;
      pcmParts.push(buf.subarray(44));
    } else {
      pcmParts.push(buf);
    }
  }

  const pcm = Buffer.concat(pcmParts);
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);

  return Buffer.concat([header, pcm]);
}

export async function convertAudioToLunaVoice({
  fileName = 'voice_input.mp3',
  mimeType = 'audio/mp3',
  audioBase64 = '',
  customTranscript = '',
} = {}) {
  ensureDirs();
  const settings = getSettings();

  let transcript = String(customTranscript || '').trim();
  let transcribeModel = 'custom-text';

  if (!transcript) {
    const cleanBase64 = String(audioBase64 || '').replace(/^data:[^;]+;base64,/, '').trim();
    if (!cleanBase64) {
      throw new Error('Vui lòng chọn file MP3/WAV hoặc nhập nội dung lời thoại cần chuyển sang giọng Luna.');
    }
    const normMime = normalizeAudioMime(mimeType, fileName);
    const tr = await transcribeAudioWithGemini(cleanBase64, normMime, settings.geminiApiKey);
    transcript = tr.transcript;
    transcribeModel = tr.transcribeModel;
  }

  const chunks = splitLongTranscriptForTts(transcript, 420);
  if (chunks.length === 0) {
    throw new Error('Nội dung lời thoại trống.');
  }

  const audioBuffers = [];
  let outMime = 'audio/wav';
  let outSource = '';

  for (let i = 0; i < chunks.length; i++) {
    const res = await synthesizeVietnameseFemale(chunks[i]);
    audioBuffers.push(res.buffer);
    outMime = res.mimeType || 'audio/wav';
    outSource = res.source || 'gemini-saigon';
  }

  const finalBuffer =
    outMime.includes('wav') && audioBuffers.length > 1
      ? concatWavBuffers(audioBuffers)
      : Buffer.concat(audioBuffers);

  const ext = outMime.includes('mpeg') || outMime.includes('mp3') ? '.mp3' : '.wav';
  const baseSafe = path
    .basename(fileName, path.extname(fileName))
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32) || 'voice';
  const stamp = Date.now();
  const outFileName = `luna_${baseSafe}_${stamp}${ext}`;
  const outFullPath = path.join(VOICES_DIR, outFileName);

  fs.writeFileSync(outFullPath, finalBuffer);

  const byteRate =
    outMime.includes('wav') && finalBuffer.length > 44
      ? finalBuffer.readUInt32LE(28) || 48000
      : 48000;
  const durationSec = outMime.includes('wav')
    ? Number((Math.max(0, finalBuffer.length - 44) / byteRate).toFixed(1))
    : null;

  const item = {
    id: `vc_${stamp}`,
    originalName: fileName,
    fileName: outFileName,
    url: `/generated-voices/${outFileName}`,
    mimeType: outMime,
    transcript,
    transcribeModel,
    voiceSource: outSource,
    durationSec,
    createdAt: new Date().toISOString(),
  };

  const history = listConvertedVoices();
  const updated = saveHistory([item, ...history]);

  return {
    ok: true,
    item,
    items: updated,
    message: `Đã chuyển đổi "${fileName}" sang giọng của Luna thành công!`,
  };
}
