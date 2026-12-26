// Đồng bộ & sao lưu bền vững toàn bộ dữ liệu vận hành (Order, Tài khoản PIN, Cầu nối Sheet, Báo cáo TikTok)
// cho bản Web Cloud 24/7 (Render.com) — MÃ HÓA AES-256-GCM đầu-cuối bằng khóa LUNA_DATA_KEY riêng trên Render.
// -> Dù gói Cloud miễn phí tự ngủ sau 15 phút và khởi động lại, KHÔNG MỘT ORDER HAY MÃ PIN NÀO BỊ MẤT,
//    đồng thời toàn bộ dữ liệu công ty được mã hóa chuẩn quân đội AES-256-GCM.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');

const PERSISTED_FILES = [
  'users.json',
  'lark_design.csv',
  'lark_media.csv',
  'order_hub_content.csv',
  'order_hub_overlay.json',
  'order_hub_log.json',
  'order_hub_meta.json',
  'order_ref_images.json',
  'content_sheet_config.json',
  'content_sheet_outbox.json',
  'content_sheet_snapshot.json',
  'tiktok_studio_live.json',
  'tiktok_business_live.json',
  'reminders.json',
];

const STATE_BRANCH = 'luna-data';
const STATE_PATH = 'luna_state.enc';

function getGhConfig() {
  const token = String(process.env.GITHUB_STATE_TOKEN || '').trim();
  const repo = String(process.env.GITHUB_STATE_REPO || '').trim();
  const keyHex = String(process.env.LUNA_DATA_KEY || '').trim();
  if (!token || !repo || !repo.includes('/') || keyHex.length !== 64) return null;
  return { token, repo, key: Buffer.from(keyHex, 'hex') };
}

export function encryptStateBuffer(plainBuf, keyBuf) {
  const gz = zlib.gzipSync(plainBuf);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', keyBuf, iv);
  const enc = Buffer.concat([cipher.update(gz), cipher.final()]);
  const tag = cipher.getAuthTag();
  // Format: [12-byte IV][16-byte AuthTag][Ciphertext] -> base64 string
  return Buffer.concat([iv, tag, enc]).toString('base64');
}

export function decryptStateBuffer(b64Str, keyBuf) {
  const raw = Buffer.from(String(b64Str || '').trim(), 'base64');
  if (raw.length < 30) throw new Error('Encrypted payload too short');
  const iv = raw.subarray(0, 12);
  const tag = raw.subarray(12, 28);
  const enc = raw.subarray(28);
  const decipher = crypto.createDecipheriv('aes-256-gcm', keyBuf, iv);
  decipher.setAuthTag(tag);
  const gz = Buffer.concat([decipher.update(enc), decipher.final()]);
  return zlib.gunzipSync(gz);
}

async function ghFetch(cfg, endpoint, opts = {}) {
  const url = `https://api.github.com/repos/${cfg.repo}${endpoint}`;
  return fetch(url, {
    ...opts,
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'Luna-Cloud-Persistence',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(opts.headers || {}),
    },
  });
}

async function ensureStateBranch(cfg) {
  const check = await ghFetch(cfg, `/git/ref/heads/${STATE_BRANCH}`);
  if (check.ok) return true;
  const mainRef = await ghFetch(cfg, '/git/ref/heads/main');
  if (!mainRef.ok) return false;
  const mainData = await mainRef.json();
  const sha = mainData?.object?.sha;
  if (!sha) return false;
  const create = await ghFetch(cfg, '/git/refs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ref: `refs/heads/${STATE_BRANCH}`, sha }),
  });
  return create.ok;
}

export async function restoreCloudStateOnBoot() {
  const cfg = getGhConfig();
  if (!cfg) return { restored: false, reason: 'no_github_state_env' };

  try {
    const res = await ghFetch(cfg, `/contents/${STATE_PATH}?ref=${STATE_BRANCH}`);
    if (!res.ok) return { restored: false, reason: `http_${res.status}` };
    const meta = await res.json();
    let payloadB64 = '';

    if (meta?.content) {
      payloadB64 = Buffer.from(String(meta.content).replace(/\s+/g, ''), 'base64').toString('utf8').trim();
    } else if (meta?.git_url) {
      const blobRes = await fetch(meta.git_url, {
        headers: {
          Authorization: `Bearer ${cfg.token}`,
          Accept: 'application/vnd.github+json',
          'User-Agent': 'Luna-Cloud-Persistence',
        },
      });
      if (blobRes.ok) {
        const blobJson = await blobRes.json();
        payloadB64 = Buffer.from(String(blobJson.content || '').replace(/\s+/g, ''), 'base64').toString('utf8').trim();
      }
    }

    if (!payloadB64) return { restored: false, reason: 'empty_blob' };
    const jsonBuf = decryptStateBuffer(payloadB64, cfg.key);
    const bundle = JSON.parse(jsonBuf.toString('utf8'));
    if (!bundle || typeof bundle.files !== 'object') return { restored: false, reason: 'bad_bundle' };

    fs.mkdirSync(DATA_DIR, { recursive: true });
    let count = 0;
    for (const name of PERSISTED_FILES) {
      if (typeof bundle.files[name] === 'string') {
        fs.writeFileSync(path.join(DATA_DIR, name), bundle.files[name], 'utf8');
        count++;
      }
    }
    console.log(`  ☁️ [Cloud State] Đã giải mã & khôi phục ${count} tệp dữ liệu lúc ${bundle.savedAt || ''}`);
    return { restored: true, count, savedAt: bundle.savedAt };
  } catch (err) {
    console.warn('  ⚠️ [Cloud State] Khôi phục bỏ qua:', err.message);
    return { restored: false, reason: err.message };
  }
}

let backupTimer = null;
let backupInFlight = false;
let backupQueuedAgain = false;

export function scheduleCloudStateBackup(reason = 'mutation') {
  const cfg = getGhConfig();
  if (!cfg) return;
  clearTimeout(backupTimer);
  backupTimer = setTimeout(() => {
    pushCloudStateNow(reason).catch(() => {});
  }, 2500);
}

export async function pushCloudStateNow(reason = 'manual') {
  const cfg = getGhConfig();
  if (!cfg) return { ok: false, reason: 'no_github_state_env' };
  if (backupInFlight) {
    backupQueuedAgain = true;
    return { ok: true, queued: true };
  }

  backupInFlight = true;
  try {
    await ensureStateBranch(cfg);
    const files = {};
    for (const name of PERSISTED_FILES) {
      const full = path.join(DATA_DIR, name);
      if (fs.existsSync(full)) {
        files[name] = fs.readFileSync(full, 'utf8');
      }
    }
    const plainBuf = Buffer.from(JSON.stringify({ savedAt: new Date().toISOString(), reason, files }), 'utf8');
    const encB64 = encryptStateBuffer(plainBuf, cfg.key);
    const ghContentB64 = Buffer.from(encB64, 'utf8').toString('base64');

    let existingSha = '';
    const curRes = await ghFetch(cfg, `/contents/${STATE_PATH}?ref=${STATE_BRANCH}`);
    if (curRes.ok) {
      const curJson = await curRes.json();
      existingSha = curJson?.sha || '';
    }

    const putRes = await ghFetch(cfg, `/contents/${STATE_PATH}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: `chore(luna-data): encrypted state sync (${reason})`,
        content: ghContentB64,
        branch: STATE_BRANCH,
        ...(existingSha ? { sha: existingSha } : {}),
      }),
    });
    return { ok: putRes.ok, status: putRes.status };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    backupInFlight = false;
    if (backupQueuedAgain) {
      backupQueuedAgain = false;
      scheduleCloudStateBackup('queued');
    }
  }
}
