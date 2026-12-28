// Cầu nối thời gian thực Mã hóa HMAC-SHA256 giữa Web Cloud 24/7 (https://luna-looran.onrender.com)
// và Máy chủ gốc của anh Hiếu (đang mở Cốc Cốc đăng nhập TikTok Studio / TikTok Business + Bộ nhân bản giọng Luna 48kHz).
// -> Giúp anh Hiếu bấm "Cập nhật TikTok Studio", "Cập nhật TikTok Business" và nghe đúng Giọng Luna nhân bản 48kHz
//    ngay trực tiếp trên link Web cố định https://luna-looran.onrender.com mà không bao giờ phải đăng nhập lại!
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scheduleCloudStateBackup } from './cloud_state.js';
import { getSettings } from './storage.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const META_FILE = path.join(DATA_DIR, 'cloud_deploy_meta.json');
const STUDIO_FILE = path.join(DATA_DIR, 'tiktok_studio_live.json');
const BIZ_FILE = path.join(DATA_DIR, 'tiktok_business_live.json');

const IS_CLOUD = process.env.LUNA_CLOUD === '1';

function getBridgeSecretBuffer() {
  const envKey = String(process.env.LUNA_DATA_KEY || '').trim();
  if (envKey.length === 64) return Buffer.from(envKey, 'hex');
  try {
    if (fs.existsSync(META_FILE)) {
      const meta = JSON.parse(fs.readFileSync(META_FILE, 'utf8').replace(/^\uFEFF/, ''));
      const k = String(meta.lunaDataKey || '').trim();
      if (k.length === 64) return Buffer.from(k, 'hex');
    }
  } catch {
    // ignore
  }
  return null;
}

function getCloudBaseUrl() {
  const s = getSettings();
  if (s.fixedPublicUrl && /^https?:\/\//i.test(s.fixedPublicUrl)) {
    return s.fixedPublicUrl.trim().replace(/\/+$/, '');
  }
  try {
    if (fs.existsSync(META_FILE)) {
      const meta = JSON.parse(fs.readFileSync(META_FILE, 'utf8').replace(/^\uFEFF/, ''));
      if (meta.renderUrl) return String(meta.renderUrl).trim().replace(/\/+$/, '');
    }
  } catch {
    // ignore
  }
  return 'https://luna-looran.onrender.com';
}

function buildSignedHeaders(keyBuf, method, pathname) {
  const ts = String(Date.now());
  const sig = crypto.createHmac('sha256', keyBuf).update(`${ts}:${method.toUpperCase()}:${pathname}`).digest('hex');
  return {
    'X-Luna-Bridge-Ts': ts,
    'X-Luna-Bridge-Sig': sig,
  };
}

export function verifyBridgeRequest(req, pathname) {
  const keyBuf = getBridgeSecretBuffer();
  if (!keyBuf) return false;
  const ts = String(req.headers['x-luna-bridge-ts'] || '').trim();
  const sig = String(req.headers['x-luna-bridge-sig'] || '').trim();
  if (!ts || !/^\d+$/.test(ts) || sig.length !== 64) return false;
  if (Math.abs(Date.now() - Number(ts)) > 180000) return false;
  const expected = crypto
    .createHmac('sha256', keyBuf)
    .update(`${ts}:${String(req.method || 'GET').toUpperCase()}:${pathname}`)
    .digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(sig, 'hex'), Buffer.from(expected, 'hex'));
  } catch {
    return false;
  }
}

/* =========================================================
   CLOUD SERVER SIDE (Render.com: dispatches jobs to Host PC)
========================================================= */
let hostLastSeenAt = 0;
const pendingJobs = [];
const inflightJobs = new Map();
const waitingPollers = [];
const connectWaiters = [];

export function isHostBridgeOnline() {
  return waitingPollers.length > 0 || (hostLastSeenAt > 0 && Date.now() - hostLastSeenAt < 38000);
}

export function getHostBridgeStatus() {
  return {
    ok: true,
    isCloud: IS_CLOUD,
    hostOnline: IS_CLOUD ? isHostBridgeOnline() : true,
    waitingPollers: waitingPollers.length,
    lastSeenAgoMs: hostLastSeenAt ? Date.now() - hostLastSeenAt : null,
  };
}

function flushNextJobToPoller() {
  while (waitingPollers.length > 0 && pendingJobs.length > 0) {
    const poller = waitingPollers.shift();
    clearTimeout(poller.timer);
    if (poller.res.writableEnded || poller.res.destroyed) continue;
    const job = pendingJobs.shift();
    poller.sendJson(poller.res, 200, { ok: true, job });
    return true;
  }
  return false;
}

async function waitForHostReconnect(maxWaitMs = 6000) {
  if (isHostBridgeOnline()) return true;
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      const idx = connectWaiters.indexOf(onConn);
      if (idx >= 0) connectWaiters.splice(idx, 1);
      resolve(isHostBridgeOnline());
    }, maxWaitMs);
    function onConn() {
      clearTimeout(timer);
      resolve(true);
    }
    connectWaiters.push(onConn);
  });
}

export async function dispatchToHostBridge(type, payload = {}, timeoutMs = 95000) {
  if (!IS_CLOUD) {
    throw new Error('dispatchToHostBridge chỉ gọi từ máy chủ Cloud.');
  }
  const online = await waitForHostReconnect(6500);
  if (!online) {
    const err = new Error('HOST_BRIDGE_OFFLINE');
    err.code = 'HOST_BRIDGE_OFFLINE';
    throw err;
  }

  const id = `jb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const job = { id, type, payload, createdAt: Date.now() };

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      inflightJobs.delete(id);
      const qIdx = pendingJobs.findIndex((j) => j.id === id);
      if (qIdx >= 0) pendingJobs.splice(qIdx, 1);
      const err = new Error('Quá thời gian chờ phản hồi từ máy chủ Cốc Cốc của anh Hiếu.');
      err.code = 'HOST_BRIDGE_TIMEOUT';
      reject(err);
    }, timeoutMs);

    inflightJobs.set(id, { resolve, reject, timer });
    pendingJobs.push(job);
    flushNextJobToPoller();
  });
}

export async function handleCloudBridgeApi({ req, res, pathname, readJsonBody, sendJson }) {
  if (!verifyBridgeRequest(req, pathname)) {
    sendJson(res, 401, { ok: false, error: 'Invalid bridge signature' });
    return true;
  }

  hostLastSeenAt = Date.now();
  while (connectWaiters.length > 0) {
    const fn = connectWaiters.shift();
    try { fn(); } catch {}
  }

  if (pathname === '/api/bridge/poll' && req.method === 'GET') {
    if (pendingJobs.length > 0) {
      const job = pendingJobs.shift();
      sendJson(res, 200, { ok: true, job });
      return true;
    }

    const poller = {
      res,
      sendJson,
      timer: setTimeout(() => {
        const idx = waitingPollers.indexOf(poller);
        if (idx >= 0) waitingPollers.splice(idx, 1);
        if (!res.writableEnded && !res.destroyed) {
          sendJson(res, 200, { ok: true, job: null });
        }
      }, 22000),
    };
    waitingPollers.push(poller);

    req.on('close', () => {
      clearTimeout(poller.timer);
      const idx = waitingPollers.indexOf(poller);
      if (idx >= 0) waitingPollers.splice(idx, 1);
    });
    return true;
  }

  if (pathname === '/api/bridge/result' && req.method === 'POST') {
    const body = await readJsonBody(req, 25 * 1024 * 1024);
    fs.mkdirSync(DATA_DIR, { recursive: true });
    let touchedState = false;

    if (typeof body.studioJson === 'string' && body.studioJson.trim().startsWith('{')) {
      fs.writeFileSync(STUDIO_FILE, body.studioJson, 'utf8');
      touchedState = true;
    }
    if (typeof body.bizJson === 'string' && body.bizJson.trim().startsWith('{')) {
      fs.writeFileSync(BIZ_FILE, body.bizJson, 'utf8');
      touchedState = true;
    }
    if (touchedState) {
      scheduleCloudStateBackup(`bridge:${body.type || 'sync'}`);
    }

    const waiter = inflightJobs.get(body.id);
    if (waiter) {
      inflightJobs.delete(body.id);
      clearTimeout(waiter.timer);
      if (body.ok === false && body.fatalError) {
        waiter.reject(new Error(body.fatalError));
      } else {
        waiter.resolve(body.result);
      }
    }
    sendJson(res, 200, { ok: true });
    return true;
  }

  if (pathname === '/api/bridge/push-state' && req.method === 'POST') {
    const body = await readJsonBody(req, 12 * 1024 * 1024);
    fs.mkdirSync(DATA_DIR, { recursive: true });
    let touched = false;
    if (typeof body.studioJson === 'string' && body.studioJson.trim().startsWith('{')) {
      fs.writeFileSync(STUDIO_FILE, body.studioJson, 'utf8');
      touched = true;
    }
    if (typeof body.bizJson === 'string' && body.bizJson.trim().startsWith('{')) {
      fs.writeFileSync(BIZ_FILE, body.bizJson, 'utf8');
      touched = true;
    }
    if (touched) scheduleCloudStateBackup('bridge:host-push');
    sendJson(res, 200, { ok: true });
    return true;
  }

  return false;
}

/* =========================================================
   HOST PC SIDE (Anh Hiếu's Windows PC: executes Cốc Cốc & 48kHz Voice jobs)
========================================================= */
let hostBridgeRunning = false;

export async function pushLocalTikTokDataToCloud() {
  if (IS_CLOUD) return;
  const keyBuf = getBridgeSecretBuffer();
  if (!keyBuf) return;
  const baseUrl = getCloudBaseUrl();
  const pathname = '/api/bridge/push-state';
  try {
    const studioJson = fs.existsSync(STUDIO_FILE) ? fs.readFileSync(STUDIO_FILE, 'utf8') : '';
    const bizJson = fs.existsSync(BIZ_FILE) ? fs.readFileSync(BIZ_FILE, 'utf8') : '';
    if (!studioJson && !bizJson) return;
    await fetch(`${baseUrl}${pathname}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...buildSignedHeaders(keyBuf, 'POST', pathname),
      },
      body: JSON.stringify({ studioJson, bizJson }),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    // ignore transient network errors
  }
}

export function startHostCloudBridge(handlers = {}) {
  if (IS_CLOUD || hostBridgeRunning) return;
  const keyBuf = getBridgeSecretBuffer();
  if (!keyBuf) return;
  hostBridgeRunning = true;

  const baseUrl = getCloudBaseUrl();
  console.log(`  🔗 [Cloud Bridge] Đã kết nối cầu nối thời gian thực (Cốc Cốc TikTok + Giọng Luna 48kHz) ⇄ ${baseUrl}`);

  // Đồng bộ ngay dữ liệu TikTok Studio & Business mới nhất trên máy anh Hiếu lên Cloud khi khởi động
  setTimeout(() => {
    pushLocalTikTokDataToCloud().catch(() => {});
  }, 3500);

  async function executeJob(job) {
    const resPath = '/api/bridge/result';
    let payloadOut = { id: job.id, type: job.type, ok: true, result: null };
    try {
      if (job.type === 'tiktok-studio-sync' && handlers.syncTikTokStudioNow) {
        const result = await handlers.syncTikTokStudioNow();
        const studioJson = fs.existsSync(STUDIO_FILE) ? fs.readFileSync(STUDIO_FILE, 'utf8') : '';
        const bizJson = fs.existsSync(BIZ_FILE) ? fs.readFileSync(BIZ_FILE, 'utf8') : '';
        payloadOut = { id: job.id, type: job.type, ok: true, result, studioJson, bizJson };
      } else if (job.type === 'tiktok-biz-pull' && handlers.autoPullTikTokBusinessFromHost) {
        const result = await handlers.autoPullTikTokBusinessFromHost();
        const studioJson = fs.existsSync(STUDIO_FILE) ? fs.readFileSync(STUDIO_FILE, 'utf8') : '';
        const bizJson = fs.existsSync(BIZ_FILE) ? fs.readFileSync(BIZ_FILE, 'utf8') : '';
        payloadOut = { id: job.id, type: job.type, ok: true, result, studioJson, bizJson };
      } else if (job.type === 'tiktok-connect' && handlers.openTikTokLoginWindow) {
        const result = await handlers.openTikTokLoginWindow();
        payloadOut = { id: job.id, type: job.type, ok: true, result };
      } else if (job.type === 'tts-clone' && handlers.synthesizeLunaClonedVoice) {
        const ttsRes = await handlers.synthesizeLunaClonedVoice(job.payload?.text || '');
        payloadOut = {
          id: job.id,
          type: job.type,
          ok: true,
          result: {
            audioB64: ttsRes.buffer.toString('base64'),
            mimeType: ttsRes.mimeType || 'audio/wav',
            source: `${ttsRes.source || 'luna-clone'} [host-bridge]`,
          },
        };
      } else {
        payloadOut = { id: job.id, type: job.type, ok: false, fatalError: `Unknown bridge job: ${job.type}` };
      }
    } catch (err) {
      payloadOut = { id: job.id, type: job.type, ok: false, fatalError: err?.message || String(err) };
    }

    try {
      await fetch(`${baseUrl}${resPath}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...buildSignedHeaders(keyBuf, 'POST', resPath),
        },
        body: JSON.stringify(payloadOut),
        signal: AbortSignal.timeout(25000),
      });
    } catch (err) {
      console.warn('  ⚠️ [Cloud Bridge] Gửi kết quả lỗi:', err.message);
    }
  }

  async function pollLoop() {
    const pollPath = '/api/bridge/poll';
    while (hostBridgeRunning) {
      try {
        const res = await fetch(`${baseUrl}${pollPath}`, {
          method: 'GET',
          headers: buildSignedHeaders(keyBuf, 'GET', pollPath),
          signal: AbortSignal.timeout(28000),
        });
        if (!res.ok) {
          await new Promise((r) => setTimeout(r, 4000));
          continue;
        }
        const data = await res.json();
        if (data?.job?.id) {
          // Chạy bất đồng bộ để không chặn luồng nhận giọng đọc TTS song song với lúc kéo TikTok Cốc Cốc!
          executeJob(data.job).catch(() => {});
        }
        await new Promise((r) => setTimeout(r, 120));
      } catch {
        await new Promise((r) => setTimeout(r, 3500));
      }
    }
  }

  pollLoop();
}
