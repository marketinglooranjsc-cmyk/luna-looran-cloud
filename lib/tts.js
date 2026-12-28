import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { getSettings } from './storage.js';
import { dispatchToHostBridge } from './host_bridge.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DISK_CACHE_DIR = path.join(ROOT_DIR, 'data', 'tts_cache');
const BUNDLED_CACHE_DIR = path.join(ROOT_DIR, 'public', 'assets', 'voice_cache');
const CLONE_PYTHON_EXE = path.join(ROOT_DIR, '.voice-venv', 'Scripts', 'python.exe');
const CLONE_WORKER_SCRIPT = path.join(__dirname, 'voice_clone_worker.py');
const HF_CACHE_DIR = path.resolve(ROOT_DIR, '..', '.hf-cache');

// In-memory LRU cache + Persistent Disk Cache so approved greetings & room announcements play in 0ms forever
const audioCache = new Map();
const MAX_CACHE_ITEMS = 80;

function ensureDiskCacheDir() {
  if (!fs.existsSync(DISK_CACHE_DIR)) {
    fs.mkdirSync(DISK_CACHE_DIR, { recursive: true });
  }
}

export function getCacheKey(engine, voice, text) {
  return `${engine}::${voice}::${text}`;
}

function getDiskPaths(key) {
  const hash = crypto.createHash('sha1').update(key).digest('hex');
  return {
    audioPath: path.join(DISK_CACHE_DIR, `${hash}.bin`),
    metaPath: path.join(DISK_CACHE_DIR, `${hash}.json`),
  };
}

function readCache(key) {
  if (audioCache.has(key)) {
    return { ...audioCache.get(key), cached: true };
  }
  const hash = crypto.createHash('sha1').update(key).digest('hex');
  for (const dir of [DISK_CACHE_DIR, BUNDLED_CACHE_DIR]) {
    try {
      const audioPath = path.join(dir, `${hash}.bin`);
      const metaPath = path.join(dir, `${hash}.json`);
      if (fs.existsSync(audioPath) && fs.existsSync(metaPath)) {
        const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
        const buffer = fs.readFileSync(audioPath);
        if (buffer.length > 256) {
          const entry = {
            buffer,
            mimeType: meta.mimeType || 'audio/wav',
            source: `${meta.source || 'disk-cache'} [disk]`,
          };
          audioCache.set(key, entry);
          return { ...entry, cached: true };
        }
      }
    } catch {
      // ignore corrupt disk cache entry
    }
  }
  return null;
}

export function putCache(key, value, { persistDisk = true } = {}) {
  if (audioCache.has(key)) audioCache.delete(key);
  audioCache.set(key, value);
  while (audioCache.size > MAX_CACHE_ITEMS) {
    const oldest = audioCache.keys().next().value;
    audioCache.delete(oldest);
  }
  if (!persistDisk) return;
  try {
    ensureDiskCacheDir();
    const { audioPath, metaPath } = getDiskPaths(key);
    fs.writeFileSync(audioPath, value.buffer);
    fs.writeFileSync(
      metaPath,
      JSON.stringify({ mimeType: value.mimeType, source: value.source, savedAt: new Date().toISOString() }),
      'utf8'
    );
  } catch {
    // ignore write error
  }
}

export function applyVietnamesePronunciationRules(text) {
  return String(text || '')
    // Quy tắc phát âm thương hiệu cố định của anh Hiếu: LOORAN / Looran -> "Lô Rừn"
    .replace(/@?looran\.official\b/gi, 'Lô Rừn chấm official')
    .replace(/@?\blooran\b/gi, 'Lô Rừn');
}

export function cleanTextForSpeech(rawText) {
  const cleaned = String(rawText || '')
    .replace(/https?:\/\/[^\s)]+/g, '')
    .replace(/[*_`#~>|]/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  return applyVietnamesePronunciationRules(cleaned).replace(/\s+/g, ' ').trim();
}

function pcm16ToWav(pcmBuffer, sampleRate = 24000, numChannels = 1) {
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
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
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

/* =========================================================
   0. LOCAL 48KHZ LUNA CLONED VOICE (VIENEU-TTS V3 TURBO)
========================================================= */
let cloneWorkerProc = null;
let cloneWorkerReadyPromise = null;
let cloneReqCounter = 0;
const clonePendingReqs = new Map();

function ensureCloneWorker() {
  if (cloneWorkerProc && !cloneWorkerProc.killed && cloneWorkerReadyPromise) {
    return cloneWorkerReadyPromise;
  }
  if (!fs.existsSync(CLONE_PYTHON_EXE) || !fs.existsSync(CLONE_WORKER_SCRIPT)) {
    return Promise.reject(new Error('Chưa tìm thấy môi trường nhân bản giọng nói cục bộ (.voice-venv).'));
  }

  cloneWorkerReadyPromise = new Promise((resolve, reject) => {
    let settled = false;
    const proc = spawn(CLONE_PYTHON_EXE, [CLONE_WORKER_SCRIPT], {
      cwd: ROOT_DIR,
      windowsHide: true,
      env: {
        ...process.env,
        HF_HOME: HF_CACHE_DIR,
        HF_HUB_DISABLE_SYMLINKS_WARNING: '1',
        PYTHONIOENCODING: 'utf-8',
      },
    });
    cloneWorkerProc = proc;

    const rl = readline.createInterface({ input: proc.stdout });
    rl.on('line', (line) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      let msg;
      try {
        msg = JSON.parse(trimmed);
      } catch {
        return;
      }
      if (msg.type === 'ready') {
        if (!settled) {
          settled = true;
          resolve(proc);
        }
        return;
      }
      if (msg.id && clonePendingReqs.has(msg.id)) {
        const pending = clonePendingReqs.get(msg.id);
        clonePendingReqs.delete(msg.id);
        clearTimeout(pending.timer);
        if (msg.ok) pending.resolve(msg);
        else pending.reject(new Error(msg.error || 'Lỗi tổng hợp giọng nhân bản Luna'));
      }
    });

    proc.stderr.on('data', (chunk) => {
      const s = chunk.toString().trim();
      if (s && (s.includes('READY') || s.includes('Error'))) {
        console.log(`  ${s}`);
      }
    });

    proc.on('exit', (code) => {
      cloneWorkerProc = null;
      cloneWorkerReadyPromise = null;
      for (const [, p] of clonePendingReqs) {
        clearTimeout(p.timer);
        p.reject(new Error(`Tiến trình giọng nhân bản đã dừng (code ${code})`));
      }
      clonePendingReqs.clear();
      if (!settled) {
        settled = true;
        reject(new Error(`Không khởi động được bộ giọng nhân bản (code ${code})`));
      }
    });
  });

  return cloneWorkerReadyPromise;
}

export async function synthesizeLunaClonedVoice(text) {
  const clean = cleanTextForSpeech(text);
  if (!clean) return { buffer: Buffer.alloc(0), mimeType: 'audio/wav', source: 'empty' };

  const cacheKey = getCacheKey('luna-clone-v1', 'Luna48k', clean);
  const hit = readCache(cacheKey);
  if (hit) return hit;

  // Trên máy chủ Cloud 24/7: gọi trực tiếp sang bộ nhân bản giọng 48kHz trên máy anh Hiếu qua cầu nối mã hóa
  if (process.env.LUNA_CLOUD === '1') {
    const bridged = await dispatchToHostBridge('tts-clone', { text: clean }, 42000);
    const wavBuf = Buffer.from(bridged?.audioB64 || '', 'base64');
    if (wavBuf.length < 256) {
      throw new Error('Cầu nối giọng Luna 48kHz trả về âm thanh rỗng.');
    }
    const cloudResult = {
      buffer: wavBuf,
      mimeType: bridged?.mimeType || 'audio/wav',
      source: bridged?.source || 'luna-clone (VieNeu-v3-Turbo 48kHz · Host Bridge)',
    };
    putCache(cacheKey, cloudResult, { persistDisk: true });
    return cloudResult;
  }

  const proc = await ensureCloneWorker();
  const reqId = `req_${++cloneReqCounter}_${Date.now()}`;

  const resp = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      clonePendingReqs.delete(reqId);
      reject(new Error('Quá thời gian chờ tạo giọng nhân bản Luna (45s).'));
    }, 45000);
    clonePendingReqs.set(reqId, { resolve, reject, timer });
    proc.stdin.write(JSON.stringify({ id: reqId, action: 'speak', text: clean, voice: 'Luna' }) + '\n');
  });

  const wavBuf = Buffer.from(resp.audioBase64 || '', 'base64');
  if (wavBuf.length < 256) {
    throw new Error('Bộ nhân bản giọng trả về âm thanh rỗng.');
  }

  const result = {
    buffer: wavBuf,
    mimeType: 'audio/wav',
    source: 'luna-clone (VieNeu-v3-Turbo 48kHz · Video Voice)',
  };
  putCache(cacheKey, result, { persistDisk: true });
  return result;
}

/* =========================================================
   1. ELEVENLABS EXPRESSIVE VIETNAMESE TTS (SAIGON LILY READY)
========================================================= */
export function extractElevenVoiceId(raw) {
  const s = String(raw || '').trim();
  if (!s) return 'WFDoCi084FlAxSbpBEfC';
  // Match https://elevenlabs.io/voices/WFDoCi084FlAxSbpBEfC or ?voiceId=WFDoCi084FlAxSbpBEfC
  const urlMatch = s.match(/voices\/([A-Za-z0-9]{15,30})/) || s.match(/voiceId=([A-Za-z0-9]{15,30})/);
  if (urlMatch) return urlMatch[1];
  return s;
}

async function tryAutoAddSharedVoice(voiceId, apiKey) {
  try {
    const searchRes = await fetch(
      `https://api.elevenlabs.io/v1/shared-voices?search=${encodeURIComponent(voiceId)}&page_size=5`,
      { headers: { 'xi-api-key': apiKey } }
    );
    if (!searchRes.ok) return false;
    const data = await searchRes.json();
    const match = (data.voices || []).find((v) => v.voice_id === voiceId);
    if (!match?.public_owner_id) return false;

    const addRes = await fetch(
      `https://api.elevenlabs.io/v1/voices/add/${encodeURIComponent(match.public_owner_id)}/${encodeURIComponent(voiceId)}`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ new_name: match.name || 'Saigon Lily' }),
      }
    );
    return addRes.ok;
  } catch {
    return false;
  }
}

export async function listElevenLabsVoices(apiKey) {
  const settings = getSettings();
  const key = apiKey || settings.elevenlabsApiKey;
  if (!key) throw new Error('Chưa nhập ElevenLabs API Key.');

  const res = await fetch('https://api.elevenlabs.io/v1/voices', {
    headers: { 'xi-api-key': key },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.detail?.message || data?.detail || `ElevenLabs HTTP ${res.status}`);
  }
  return (data.voices || []).map((v) => ({
    voice_id: v.voice_id,
    name: v.name,
    category: v.category || '',
    labels: v.labels || {},
    preview_url: v.preview_url || '',
  }));
}

async function synthesizeElevenLabs(text, apiKey, { voiceId = 'WFDoCi084FlAxSbpBEfC', modelId = 'eleven_flash_v2_5' } = {}) {
  const clean = cleanTextForSpeech(text);
  const resolvedVoiceId = extractElevenVoiceId(voiceId);
  if (!clean) return { buffer: Buffer.alloc(0), mimeType: 'audio/mpeg', source: 'empty' };

  const cacheKey = getCacheKey(`elevenlabs-${modelId}`, resolvedVoiceId, clean);
  if (audioCache.has(cacheKey)) {
    return { ...audioCache.get(cacheKey), cached: true };
  }

  const modelsToTry = modelId === 'eleven_v3'
    ? ['eleven_v3', 'eleven_flash_v2_5', 'eleven_multilingual_v2']
    : [modelId, 'eleven_flash_v2_5', 'eleven_multilingual_v2'];

  let triedAutoAdd = false;
  let lastErr = null;
  for (const m of [...new Set(modelsToTry)]) {
    try {
      const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(resolvedVoiceId)}?output_format=mp3_44100_128`;
      const payload =
        m === 'eleven_v3'
          ? {
              text: clean,
              model_id: m,
              voice_settings: { stability: 0.5, similarity_boost: 0.8 },
            }
          : {
              text: clean,
              model_id: m,
              ...(m.includes('flash') || m.includes('turbo') ? { language_code: 'vi' } : {}),
              voice_settings: {
                stability: 0.48,
                similarity_boost: 0.82,
                style: 0.25,
                use_speaker_boost: true,
              },
            };

      let res = await fetch(url, {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey,
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg',
        },
        body: JSON.stringify(payload),
      });

      // If voice is a Voice Library voice not yet added to user's My Voices, auto-add & retry once!
      if (res.status === 404 && !triedAutoAdd) {
        triedAutoAdd = true;
        const added = await tryAutoAddSharedVoice(resolvedVoiceId, apiKey);
        if (added) {
          res = await fetch(url, {
            method: 'POST',
            headers: {
              'xi-api-key': apiKey,
              'Content-Type': 'application/json',
              Accept: 'audio/mpeg',
            },
            body: JSON.stringify(payload),
          });
        }
      }

      if (!res.ok) {
        const errText = await res.text();
        if (res.status === 401) {
          throw new Error('ElevenLabs API Key không hợp lệ hoặc thiếu quyền Text-to-Speech.');
        }
        if (res.status === 402 || errText.includes('paid_plan_required') || errText.includes('library_voices')) {
          throw new Error('Tài khoản ElevenLabs Free không cho gọi giọng cộng đồng (Saigon Lily) qua API — cần gói Starter ($5) hoặc chọn giọng có sẵn.');
        }
        throw new Error(`ElevenLabs (${m}) HTTP ${res.status}: ${errText.slice(0, 180)}`);
      }

      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 256) throw new Error('ElevenLabs trả về dữ liệu âm thanh rỗng');

      const result = {
        buffer: buf,
        mimeType: 'audio/mpeg',
        source: `elevenlabs (${m} · ${resolvedVoiceId})`,
      };
      putCache(cacheKey, result);
      return result;
    } catch (err) {
      lastErr = err;
      // Don't retry other models if key is 401 or 402 plan restriction
      if (String(err.message).includes('API Key không hợp lệ') || String(err.message).includes('ElevenLabs Free')) {
        break;
      }
    }
  }
  throw lastErr || new Error('Lỗi kết nối ElevenLabs TTS');
}

/* =========================================================
   2. GEMINI 2.5 NATIVE EXPRESSIVE TTS (NO PROMPT LEAK!)
   Note:
   - `gemini-2.5-flash-preview-tts` supports the official short English
     `Say in a <style>: <transcript>` director prefix without reading it out loud!
   - `gemini-3.8-flash-lite-tts` is a verbatim transcript reader and MUST ONLY
     receive pure `clean` text with ZERO prefix!
========================================================= */
async function synthesizeGeminiExpressiveMienTay(text, apiKey, voiceName = 'Zephyr', options = {}) {
  const clean = cleanTextForSpeech(text);
  if (!clean) return { buffer: Buffer.alloc(0), mimeType: 'audio/wav', source: 'empty' };

  const cacheKey = getCacheKey('gemini-saigon-v3', voiceName, clean);
  const hit = readCache(cacheKey);
  if (hit) return hit;

  // Natural modern Saigon Southern female voice (identical across Homepage & all 8 Departments!)
  const cuedPrompt = `Say naturally in a clear, calm, friendly modern Southern Vietnamese Saigon female voice: ${clean}`;
  const attempts = [
    {
      model: 'gemini-3.1-flash-tts-preview',
      inputText: cuedPrompt,
      maxBytesPerChar: 14000,
      isAuthenticSaigon: true,
    },
    {
      model: 'gemini-3.1-flash-tts-preview',
      inputText: cuedPrompt,
      maxBytesPerChar: 14000,
      isAuthenticSaigon: true,
      delayBeforeMs: 1400,
    },
    {
      model: 'gemini-2.5-flash-preview-tts',
      inputText: cuedPrompt,
      maxBytesPerChar: 14000,
      isAuthenticSaigon: true,
    },
    ...(options.saigonOnly
      ? []
      : [
          {
            model: 'gemini-3.8-flash-lite-tts',
            inputText: clean, // PURE TRANSCRIPT ONLY — zero prompt words!
            maxBytesPerChar: Infinity,
            isAuthenticSaigon: false,
          },
        ]),
  ];

  let lastErr = null;
  for (const att of attempts) {
    try {
      if (att.delayBeforeMs) {
        await new Promise((r) => setTimeout(r, att.delayBeforeMs));
      }
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(att.model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: att.inputText }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: voiceName || 'Leda',
                },
              },
            },
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message || `HTTP ${res.status}`);

      const inline = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
      if (!inline?.data) throw new Error('Gemini TTS không trả về dữ liệu âm thanh');

      const rawBuf = Buffer.from(inline.data, 'base64');

      // Safety check: if audio is unexpectedly long for short text (meaning director prefix leaked), retry with pure transcript!
      const expectedMax = Math.max(240000, clean.length * att.maxBytesPerChar);
      if (rawBuf.length > expectedMax) {
        console.warn(`[TTS Guard] Audio dài bất thường (${rawBuf.length} bytes cho ${clean.length} ký tự), chuyển sang bản thuần văn bản.`);
        continue;
      }

      const mime = String(inline.mimeType || '').toLowerCase();
      let finalBuf = rawBuf;
      let finalMime = 'audio/wav';

      if (mime.includes('l16') || mime.includes('pcm')) {
        const rateMatch = mime.match(/rate=(\d+)/);
        const rate = rateMatch ? Number(rateMatch[1]) : 24000;
        finalBuf = pcm16ToWav(rawBuf, rate, 1);
        finalMime = 'audio/wav';
      } else if (mime.includes('mpeg') || mime.includes('mp3')) {
        finalMime = 'audio/mpeg';
      }

      const result = {
        buffer: finalBuf,
        mimeType: finalMime,
        source: `gemini-saigon (${att.model} · ${voiceName || 'Zephyr'})`,
      };
      // Only persist authentic Saigon Southern voice to permanent disk cache!
      putCache(cacheKey, result, { persistDisk: Boolean(att.isAuthenticSaigon) });
      return result;
    } catch (err) {
      lastErr = err;
    }
  }

  throw lastErr || new Error('Không thể tạo giọng nói qua Gemini TTS');
}

/* =========================================================
   3. FPT.AI & CLOUD FALLBACKS
========================================================= */
async function synthesizeFptSouth(text, apiKey, voice = 'linhsan', speed = 0) {
  const clean = cleanTextForSpeech(text);
  const cacheKey = getCacheKey('fpt-south', voice, clean);
  if (audioCache.has(cacheKey)) return audioCache.get(cacheKey);

  const res = await fetch('https://api.fpt.ai/hmi/tts/v5', {
    method: 'POST',
    headers: {
      'api-key': apiKey,
      voice,
      speed: String(speed),
      format: 'mp3',
    },
    body: clean,
  });

  if (!res.ok) throw new Error(`FPT.AI TTS HTTP ${res.status}`);
  const data = await res.json();
  if (!data?.async) throw new Error(data?.message || 'FPT.AI không trả về đường dẫn audio');

  for (let attempt = 0; attempt < 8; attempt++) {
    await new Promise((r) => setTimeout(r, 450));
    const audioRes = await fetch(data.async);
    if (audioRes.ok) {
      const buf = Buffer.from(await audioRes.arrayBuffer());
      if (buf.length > 512) {
        const result = { buffer: buf, mimeType: 'audio/mpeg', source: `fpt-south (${voice})` };
        putCache(cacheKey, result);
        return result;
      }
    }
  }
  throw new Error('Hết thời gian chờ audio từ FPT.AI');
}

function splitTextIntoChunks(text, maxLen = 175) {
  const clean = cleanTextForSpeech(text);
  if (!clean) return [];
  const sentences = clean.split(/(?<=[.!?…。;:\n])\s+/);
  const chunks = [];
  let current = '';

  for (const s of sentences) {
    if ((current + ' ' + s).trim().length <= maxLen) {
      current = (current + ' ' + s).trim();
    } else {
      if (current) chunks.push(current);
      if (s.length <= maxLen) current = s;
      else {
        const words = s.split(' ');
        let buf = '';
        for (const w of words) {
          if ((buf + ' ' + w).trim().length <= maxLen) buf = (buf + ' ' + w).trim();
          else {
            if (buf) chunks.push(buf);
            buf = w;
          }
        }
        current = buf;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks.slice(0, 10);
}

async function synthesizeGoogleFemaleVi(text) {
  const chunks = splitTextIntoChunks(text, 175);
  if (chunks.length === 0) return { buffer: Buffer.alloc(0), mimeType: 'audio/mpeg', source: 'empty' };

  const buffers = [];
  for (const chunk of chunks) {
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=vi&client=tw-ob&q=${encodeURIComponent(chunk)}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Referer: 'https://translate.google.com/',
      },
    });
    if (!res.ok) throw new Error(`Cloud Female TTS HTTP ${res.status}`);
    buffers.push(Buffer.from(await res.arrayBuffer()));
  }
  return { buffer: Buffer.concat(buffers), mimeType: 'audio/mpeg', source: 'cloud-female-vi' };
}

export async function synthesizeVietnameseFemale(text, overrides = {}) {
  const settings = getSettings();
  const engine = overrides.engine || settings.ttsEngine || 'luna-clone';
  const geminiVoice = overrides.geminiTtsVoice || settings.geminiTtsVoice || 'Zephyr';
  const elevenKey = overrides.elevenlabsApiKey || settings.elevenlabsApiKey;
  const elevenVoice = extractElevenVoiceId(overrides.elevenlabsVoiceId || settings.elevenlabsVoiceId || 'WFDoCi084FlAxSbpBEfC');
  const elevenModel = overrides.elevenlabsModel || settings.elevenlabsModel || 'eleven_flash_v2_5';
  const fptVoice = overrides.fptVoice || settings.fptVoice || 'linhsan';
  const strictPreview = Boolean(overrides.strictPreview);

  let warning = '';

  // 0. Local 48kHz Luna Cloned Voice (extracted from anh Hiếu's video!)
  if (engine === 'luna-clone') {
    try {
      return await synthesizeLunaClonedVoice(text);
    } catch (err) {
      warning = err.message;
      console.warn('[TTS] Luna Cloned Voice lỗi, chuyển dự phòng:', err.message);
      if (strictPreview) throw err;
    }
  }

  // 1. ElevenLabs Expressive TTS (Saigon Lily WFDoCi084FlAxSbpBEfC!)
  if (engine === 'elevenlabs') {
    if (!elevenKey) {
      warning = 'Chưa có ElevenLabs API Key — hãy dán API Key (sk_...) trong Cài đặt để bật giọng Saigon Lily.';
      if (strictPreview) throw new Error(warning);
    } else {
      try {
        return await synthesizeElevenLabs(text, elevenKey, {
          voiceId: elevenVoice,
          modelId: elevenModel,
        });
      } catch (err) {
        warning = err.message;
        console.warn('[TTS] ElevenLabs lỗi, chuyển dự phòng:', err.message);
        if (strictPreview) throw err;
      }
    }
  }

  // 2. Gemini 2.5 Native Expressive Miền Tây Female TTS (Zero prompt leak!)
  if (engine === 'gemini-south' && settings.geminiApiKey) {
    try {
      return await synthesizeGeminiExpressiveMienTay(text, settings.geminiApiKey, geminiVoice);
    } catch (err) {
      console.warn('[TTS] Gemini Expressive TTS lỗi, chuyển dự phòng:', err.message);
    }
  }

  // 3. Optional FPT.AI Southern Female TTS
  if (engine === 'fpt-south' && settings.fptApiKey) {
    try {
      return await synthesizeFptSouth(text, settings.fptApiKey, fptVoice);
    } catch (err) {
      console.warn('[TTS] FPT.AI lỗi, chuyển dự phòng:', err.message);
    }
  }

  // 4. Smart Fallback (prefer local Luna Cloned Voice first!)
  if (engine !== 'cloud-basic' && fs.existsSync(CLONE_PYTHON_EXE)) {
    try {
      const res = await synthesizeLunaClonedVoice(text);
      return warning ? { ...res, warning } : res;
    } catch {
      // continue
    }
  }
  if (elevenKey && engine !== 'cloud-basic') {
    try {
      return await synthesizeElevenLabs(text, elevenKey, { voiceId: elevenVoice, modelId: elevenModel });
    } catch {
      // continue
    }
  }
  if (settings.geminiApiKey && engine !== 'cloud-basic') {
    try {
      const res = await synthesizeGeminiExpressiveMienTay(text, settings.geminiApiKey, geminiVoice);
      return warning ? { ...res, warning } : res;
    } catch {
      // continue
    }
  }

  const fb = await synthesizeGoogleFemaleVi(text);
  return warning ? { ...fb, warning } : fb;
}

export async function prewarmGreetingAudio() {
  const settings = getSettings();
  const phrases = [
    'Chào anh Hiếu! Luna đã sẵn sàng. Mình bắt đầu nhé?',
    'Đã mở Phòng thiết kế. Em gửi anh báo cáo Deadline của phòng.',
    'Đã mở Phòng Media. Em gửi anh báo cáo Deadline của phòng.',
    'Đã mở Phòng Marketing. Em gửi anh báo cáo Deadline của phòng.',
    'Đã mở Phòng Kinh doanh. Em gửi anh báo cáo Deadline của phòng.',
    'Đã mở Phòng Kho vận. Em gửi anh báo cáo Deadline của phòng.',
    'Đã mở Phòng Vận hành. Em gửi anh báo cáo Deadline của phòng.',
    'Đã mở Phòng Kế toán. Em gửi anh báo cáo Deadline của phòng.',
    'Đã mở Phòng Nhân sự. Em gửi anh báo cáo Deadline của phòng.',
    'Dạ, em đưa anh Hiếu trở về Trang chủ trung tâm rồi nghen.',
  ];
  try {
    if ((settings.ttsEngine || 'luna-clone') === 'luna-clone' && fs.existsSync(CLONE_PYTHON_EXE)) {
      await ensureCloneWorker();
      for (const p of phrases) {
        const clean = cleanTextForSpeech(p);
        const key = getCacheKey('luna-clone-v1', 'Luna48k', clean);
        const existing = readCache(key);
        if (existing) {
          const byteRate = existing.buffer.length > 44 ? existing.buffer.readUInt32LE(28) || 96000 : 96000;
          console.log(`  🎙️ Giọng Luna nhân bản đã sẵn sàng ("${p}" · ${((existing.buffer.length - 44) / byteRate).toFixed(2)}s)`);
          continue;
        }
        const res = await synthesizeLunaClonedVoice(p);
        const byteRate = res.buffer.length > 44 ? res.buffer.readUInt32LE(28) || 96000 : 96000;
        console.log(`  🎙️ Đã nhân bản & lưu giọng Luna 48kHz ("${p}" · ${((res.buffer.length - 44) / byteRate).toFixed(2)}s)`);
      }
      return;
    }
    if (settings.ttsEngine === 'elevenlabs' && settings.elevenlabsApiKey) {
      for (const p of phrases) {
        await synthesizeElevenLabs(p, settings.elevenlabsApiKey, {
          voiceId: settings.elevenlabsVoiceId,
          modelId: settings.elevenlabsModel,
        });
      }
      console.log('  🎙️ Đã nạp sẵn câu chào & lời mở 8 phòng ElevenLabs cho Luna!');
      return;
    }
    if (settings.geminiApiKey) {
      const voice = settings.geminiTtsVoice || 'Zephyr';
      for (const p of phrases) {
        const clean = cleanTextForSpeech(p);
        const key = getCacheKey('gemini-saigon-v3', voice, clean);
        const existing = readCache(key);
        if (existing) {
          console.log(`  🎙️ Đã sẵn sàng trong bộ nhớ đệm ("${p}" · ${(existing.buffer.length / 48000).toFixed(2)}s)`);
          continue;
        }
        try {
          const res = await synthesizeGeminiExpressiveMienTay(p, settings.geminiApiKey, voice, { saigonOnly: true });
          console.log(`  🎙️ Đã tạo & lưu giọng Sài Gòn ("${p}" · ${(res.buffer.length / 48000).toFixed(2)}s · ${res.source})`);
          await new Promise((r) => setTimeout(r, 2200));
        } catch (e) {
          if (String(e.message).includes('quota') || String(e.message).includes('429')) {
            console.log('  ⏳ Chờ 22s để tiếp tục nạp giọng Sài Gòn cho các phòng còn lại...');
            await new Promise((r) => setTimeout(r, 22000));
            try {
              const res2 = await synthesizeGeminiExpressiveMienTay(p, settings.geminiApiKey, voice, { saigonOnly: true });
              console.log(`  🎙️ Đã tạo & lưu giọng Sài Gòn ("${p}" · ${(res2.buffer.length / 48000).toFixed(2)}s · ${res2.source})`);
            } catch (e2) {
              console.warn(`  [Prewarm Skip] "${p}":`, e2.message.slice(0, 100));
            }
          }
        }
      }
    }
  } catch (err) {
    console.warn('  [TTS Prewarm Warning]', err.message);
  }
}
