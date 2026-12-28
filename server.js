import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  addReminder,
  deleteReminder,
  getPublicSettings,
  getReminders,
  getSettings,
  loadEnvFile,
  saveSettings,
  updateReminder,
} from './lib/storage.js';
import { clearSession, processMessage } from './lib/ai.js';
import { getDepartmentsPayload, updateDesignChecklist } from './lib/departments.js';
import { getAllLarkReports } from './lib/lark_report.js';
import { handleOrderHubApi, getHubMeta } from './lib/order_hub.js';
import { restoreCloudStateOnBoot, scheduleCloudStateBackup } from './lib/cloud_state.js';
import {
  flushContentSheetOutbox,
  getBridgeAppsScriptSource,
  getContentSheetStatus,
  saveContentSheetConfig,
  startContentSheetAutoSync,
  syncContentSheetNow,
} from './lib/content_sheet_sync.js';
import {
  LOCAL_SESSION,
  buildLoginHtml,
  clearCookieHeader,
  ensureUsersDb,
  isAdminName,
  isOwnerAdmin,
  listAccounts,
  makeSessionToken,
  readSession,
  removeUser,
  roleOf,
  sessionCookieHeader,
  setUserAccount,
  setUserRole,
  verifyLogin,
} from './lib/auth.js';
import { buildLarkOAuthAuthorizeUrl, exchangeLarkOAuthCode, importUploadedLarkCsv, syncLarkDataNow } from './lib/lark_sync.js';
import { getTikTokDashboardData, openTikTokLoginWindow, syncTikTokStudioNow } from './lib/tiktok_sync.js';
import {
  autoPullTikTokBusinessFromHost,
  buildCocCocBridgeHtml,
  consumePendingExtensionPull,
  getTikTokBusinessData,
  ingestTikTokBusinessPayload,
} from './lib/tiktok_business.js';
import {
  connectZaloSession,
  getZaloStatusPayload,
  saveZaloConfig,
  scanZaloGroups,
  syncZaloGroupsNow,
} from './lib/zalo_sync.js';
import {
  synthesizeVietnameseFemale,
  synthesizeLunaClonedVoice,
  prewarmGreetingAudio,
  listElevenLabsVoices,
  extractElevenVoiceId,
} from './lib/tts.js';
import {
  getHostBridgeStatus,
  handleCloudBridgeApi,
  startHostCloudBridge,
} from './lib/host_bridge.js';
import {
  buildLooranDesignPrompt,
  dispatchToWebAI,
  generateImageViaApi,
  getGeneratedFilePath,
  listGeneratedImages,
} from './lib/design_ai.js';
import {
  convertAudioToLunaVoice,
  getConvertedVoiceFilePath,
  listConvertedVoices,
} from './lib/voice_converter.js';
import {
  buildRemotePinLoginHtml,
  getTunnelState,
  isRemoteRequest,
  makePinCookieToken,
  parseCookies,
  restartCloudflareTunnel,
  startCloudflareTunnel,
} from './lib/tunnel.js';

loadEnvFile();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT || 3456);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
};

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > maxBytes) {
        reject(new Error('Tệp tải lên vượt quá dung lượng cho phép (tối đa ~25MB).'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(req, res, pathname) {
  let relPath = pathname === '/' ? '/index.html' : pathname;
  relPath = path.normalize(relPath).replace(/^(\.\.[\/\\])+/, '');
  const fullPath = path.join(PUBLIC_DIR, relPath);

  if (!fullPath.startsWith(PUBLIC_DIR) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  const ext = path.extname(fullPath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(fullPath).pipe(res);
}

function sanitizeTikTokForStaff(d = {}) {
  // Nhân viên chỉ xem số liệu view/tăng trưởng của kênh — KHÔNG có chi tiêu Ads, chiến dịch, TikTok Business, kế hoạch nội bộ.
  return {
    channel: d.channel,
    syncedAt: d.syncedAt,
    weekLabel: d.weekLabel,
    totalPosts: d.totalPosts,
    kpis: d.kpis,
    coreInsights: d.coreInsights,
    demographics: d.demographics,
    trafficSources: d.trafficSources,
    hourlyFollowers: d.hourlyFollowers,
    dailyRows: d.dailyRows,
    topVideos: (d.adsVideos || []).map(({ posted, title, dur, views, likes, saves, follows }) => ({ posted, title, dur, views, likes, saves, follows })),
    newVideos: (d.organicVideos || []).map(({ posted, title, dur, views, likes }) => ({ posted, title, dur, views, likes })),
  };
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const { pathname } = urlObj;
  const isRemote = isRemoteRequest(req);

  try {
    // Allow CORS preflight for Cốc Cốc Bookmarklet / Extension -> localhost TikTok Business bridge
    if (pathname === '/api/tiktok-business/ingest' || pathname === '/api/tiktok-business/poll-cmd') {
      res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.setHeader('Access-Control-Allow-Private-Network', 'true');
      if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }
    }

    // Encrypted Host-to-Cloud Real-Time Bridge (authenticated via HMAC-SHA256 LUNA_DATA_KEY)
    if (pathname === '/api/bridge/poll' || pathname === '/api/bridge/result' || pathname === '/api/bridge/push-state') {
      const handled = await handleCloudBridgeApi({ req, res, pathname, readJsonBody, sendJson });
      if (handled) return;
    }

    // Public Read-Only Case Study & Sanitized Chat Showcase (accessible without PIN, strictly isolated from / and /api/*)
    if (
      req.method === 'GET' &&
      (pathname === '/share' || pathname === '/share/' || pathname === '/share/luna' || pathname === '/share/nguyen-ly-tro-ly-ao-luna.html')
    ) {
      return serveStatic(req, res, '/share/nguyen-ly-tro-ly-ao-luna.html');
    }

    // ───── Xác thực & phân quyền ─────
    // Máy chủ gốc (localhost) = toàn quyền. Từ xa: đăng nhập Tên + PIN cá nhân.
    //   admin (Minh - Content Leader, Lê Hiếu - Thiết Kế): dùng toàn bộ Luna.
    //   staff (mọi người còn lại): CHỈ Order nội bộ + xem kênh TikTok.
    const curSettings = getSettings();
    const activePin = String(curSettings.remotePin || '').trim();
    ensureUsersDb(activePin);
    let session = LOCAL_SESSION;
    if (isRemote) {
      session = readSession(parseCookies(req.headers.cookie));
      const secure = String(req.headers['x-forwarded-proto'] || '').includes('https') || Boolean(req.headers['cf-visitor']);

      if (pathname === '/api/auth/login' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const ip = String(req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '');
        const r = verifyLogin(body.username, body.pin, ip);
        if (!r.ok) return sendJson(res, 401, { ok: false, error: r.error });
        res.setHeader('Set-Cookie', sessionCookieHeader(makeSessionToken(r.user), secure));
        return sendJson(res, 200, { ok: true, name: r.user.name, username: r.user.username, role: roleOf(r.user.name) });
      }
      if (pathname === '/api/auth/logout') {
        res.setHeader('Set-Cookie', clearCookieHeader());
        return sendJson(res, 200, { ok: true });
      }
      if (pathname === '/api/health' && req.method === 'GET') {
        return sendJson(res, 200, { ok: true, bridge: getHostBridgeStatus() });
      }

      if (!session) {
        if (pathname.startsWith('/api/') || pathname.startsWith('/generated')) {
          return sendJson(res, 401, { error: 'Vui lòng đăng nhập để dùng Luna.' });
        }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(buildLoginHtml());
        return;
      }

      if (session.role === 'staff') {
        if (req.method === 'GET' && (pathname === '/' || pathname === '/index.html' || pathname === '/staff')) {
          return serveStatic(req, res, '/staff.html');
        }
        const okStatic = req.method === 'GET' && (/^\/(staff\.(js|css|html)|order_hub\.(js|css))$/.test(pathname) || pathname.startsWith('/assets/'));
        const okApi =
          pathname === '/api/auth/me' ||
          pathname === '/api/orders' ||
          pathname.startsWith('/api/orders/') ||
          pathname === '/api/reports/lark' ||
          pathname === '/api/staff/tiktok';
        if (!okStatic && !okApi) {
          return sendJson(res, 403, { ok: false, error: 'Tài khoản này chỉ được dùng Order nội bộ và xem kênh TikTok.' });
        }
      }
    }

    if (pathname === '/api/auth/me' && req.method === 'GET') {
      return sendJson(res, 200, { ok: true, name: session.name, username: session.username, role: session.role, isLocal: Boolean(session.isLocal) });
    }
    if (pathname === '/api/staff/tiktok' && req.method === 'GET') {
      return sendJson(res, 200, { ok: true, dashboard: sanitizeTikTokForStaff(getTikTokDashboardData()) });
    }
    if (pathname.startsWith('/api/auth/') && ['/api/auth/accounts', '/api/auth/set-pin', '/api/auth/set-role', '/api/auth/remove-pin'].includes(pathname)) {
      if (session.role !== 'admin') return sendJson(res, 403, { ok: false, error: 'Chỉ tài khoản Admin mới được quản lý tài khoản.' });
      if (pathname === '/api/auth/accounts' && req.method === 'GET') {
        return sendJson(res, 200, { ok: true, accounts: listAccounts(getHubMeta().members) });
      }
      if (pathname === '/api/auth/set-pin' && req.method === 'POST') {
        const body = await readJsonBody(req);
        try {
          if (body.role === 'staff' && String(body.name || '').trim().toLowerCase() === String(session.name || '').trim().toLowerCase()) {
            return sendJson(res, 400, { ok: false, error: 'Không thể tự hạ quyền Admin của chính mình.' });
          }
          const out = setUserAccount(body.name, { username: body.username, pin: body.pin, role: body.role });
          scheduleCloudStateBackup('auth:set-pin');
          return sendJson(res, 200, { ok: true, ...out });
        } catch (err) {
          return sendJson(res, 400, { ok: false, error: err.message });
        }
      }
      if (pathname === '/api/auth/set-role' && req.method === 'POST') {
        const body = await readJsonBody(req);
        try {
          if (body.role === 'staff' && String(body.name || '').trim().toLowerCase() === String(session.name || '').trim().toLowerCase()) {
            return sendJson(res, 400, { ok: false, error: 'Không thể tự hạ quyền Admin của chính mình.' });
          }
          const out = setUserRole(body.name, body.role);
          scheduleCloudStateBackup('auth:set-role');
          return sendJson(res, 200, { ok: true, ...out });
        } catch (err) {
          return sendJson(res, 400, { ok: false, error: err.message });
        }
      }
      if (pathname === '/api/auth/remove-pin' && req.method === 'POST') {
        const body = await readJsonBody(req);
        if (String(body.name || '').trim().toLowerCase() === String(session.name || '').trim().toLowerCase()) {
          return sendJson(res, 400, { ok: false, error: 'Không thể tự thu hồi tài khoản của chính mình.' });
        }
        if (isOwnerAdmin(body.name)) {
          return sendJson(res, 400, { ok: false, error: 'Không thể thu hồi tài khoản Chủ sở hữu của anh Hiếu.' });
        }
        try {
          const removed = removeUser(body.name);
          scheduleCloudStateBackup('auth:remove-pin');
          return sendJson(res, 200, { ok: true, removed });
        } catch (err) {
          return sendJson(res, 400, { ok: false, error: err.message });
        }
      }
    }
    if (pathname === '/api/health' && req.method === 'GET') {
      return sendJson(res, 200, { ok: true, time: new Date().toISOString(), bridge: getHostBridgeStatus() });
    }
    if (pathname === '/api/bridge/status' && req.method === 'GET') {
      return sendJson(res, 200, getHostBridgeStatus());
    }

    if (pathname === '/api/remote' && req.method === 'GET') {
      const state = getTunnelState(PORT, '');
      const savedFixed = String(getSettings().fixedPublicUrl || '').trim();
      const proto = String(req.headers['x-forwarded-proto'] || '').includes('https') ? 'https' : 'http';
      const reqOrigin = req.headers.host ? `${proto}://${req.headers.host}` : '';
      const cloudUrl = process.env.LUNA_CLOUD === '1' ? (reqOrigin || savedFixed) : '';
      const bestPublicUrl = cloudUrl || savedFixed || state.publicUrl;
      return sendJson(res, 200, {
        ok: true,
        isRemoteClient: isRemote,
        isCloud: process.env.LUNA_CLOUD === '1',
        ...state,
        status: bestPublicUrl ? 'online' : state.status,
        publicUrl: bestPublicUrl,
        remotePin: '',
        magicUrl: bestPublicUrl,
        namedTunnel: Boolean(getSettings().cloudflareTunnelToken) && !isRemote,
        fixedPublicUrl: isRemote ? cloudUrl : savedFixed,
      });
    }

    if (pathname === '/api/remote/config' && req.method === 'POST') {
      if (isRemote) {
        return sendJson(res, 403, { error: 'Chỉ máy chủ gốc mới được đổi mã PIN hoặc làm mới đường hầm.' });
      }
      const body = await readJsonBody(req);
      if (typeof body.remotePin === 'string') {
        saveSettings({ remotePin: body.remotePin.trim() });
      }
      if (typeof body.cloudflareTunnelToken === 'string' || typeof body.fixedPublicUrl === 'string') {
        const patch = {};
        // Ô token để trống / hiển thị dạng che (abcd...wxyz) = giữ nguyên token cũ
        if (typeof body.cloudflareTunnelToken === 'string' && !/\.\.\./.test(body.cloudflareTunnelToken)) {
          patch.cloudflareTunnelToken = body.cloudflareTunnelToken.trim();
        }
        if (typeof body.fixedPublicUrl === 'string') patch.fixedPublicUrl = body.fixedPublicUrl.trim();
        saveSettings(patch);
        body.restartTunnel = true;
      }
      if (body.restartTunnel) {
        restartCloudflareTunnel(PORT);
      }
      const updatedPin = String(getSettings().remotePin || '').trim();
      return sendJson(res, 200, { ok: true, ...getTunnelState(PORT, updatedPin) });
    }

    if (pathname === '/api/departments' && req.method === 'GET') {
      return sendJson(res, 200, getDepartmentsPayload());
    }

    if (pathname === '/api/reports/lark' && req.method === 'GET') {
      return sendJson(res, 200, getAllLarkReports());
    }

    // Đồng bộ 2 chiều định kỳ với Google Sheet của team Content (LOORAN | Content Planning & Reporting)
    if (pathname === '/api/orders/content-sheet/status' && req.method === 'GET') {
      return sendJson(res, 200, getContentSheetStatus());
    }
    if (pathname === '/api/orders/content-sheet/sync' && req.method === 'POST') {
      const syncRes = await syncContentSheetNow({ actor: session.name || 'Order Hub' });
      return sendJson(res, 200, syncRes);
    }
    if (pathname === '/api/orders/content-sheet/script' && req.method === 'GET') {
      if (session.role !== 'admin') return sendJson(res, 403, { ok: false, error: 'Chỉ Admin mới xem mã cầu nối Apps Script.' });
      return sendJson(res, 200, { ok: true, script: getBridgeAppsScriptSource() });
    }
    if (pathname === '/api/orders/content-sheet/config' && req.method === 'POST') {
      if (session.role !== 'admin') return sendJson(res, 403, { ok: false, error: 'Chỉ Admin mới cấu hình cầu nối Google Sheet.' });
      const body = await readJsonBody(req);
      const cfg = saveContentSheetConfig({
        sheetUrl: body.sheetUrl,
        webhookUrl: body.webhookUrl,
        intervalMinutes: body.intervalMinutes,
        enabled: body.enabled,
      });
      const flushRes = await flushContentSheetOutbox(session.name || 'Admin');
      const syncRes = await syncContentSheetNow({ actor: session.name || 'Admin' });
      scheduleCloudStateBackup('sheet:config');
      return sendJson(res, 200, { ok: true, config: cfg, flush: flushRes, sync: syncRes });
    }

    // Order Hub — app con thay thế Lark Base (tạo / giao / duyệt order Thiết kế & Media)
    if (pathname === '/api/orders' || pathname.startsWith('/api/orders/')) {
      const handled = await handleOrderHubApi({
        req,
        res,
        pathname,
        session,
        // Thiết bị từ xa: luôn ghi nhật ký bằng đúng tên đã đăng nhập (không giả danh được)
        readJsonBody: async (r) => {
          const b = await readJsonBody(r, 8 * 1024 * 1024);
          if (!session.isLocal) b.actor = session.name;
          return b;
        },
        sendJson,
      });
      if (handled) return;
    }

    if (pathname === '/api/lark/oauth/start' && req.method === 'GET') {
      return sendJson(res, 410, { ok: false, error: 'Đã ngắt kết nối Lark theo yêu cầu của công ty. Luna hiện đồng bộ trực tiếp với Google Sheet Content.' });
    }

    if (pathname === '/api/lark/oauth/callback' && req.method === 'GET') {
      res.writeHead(410, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<h3>Đã ngắt kết nối Lark — Luna hiện vận hành 100% theo Google Sheet Content &amp; Order nội bộ.</h3>');
      return;
    }

    if (pathname === '/api/lark/sync' && req.method === 'POST') {
      const syncRes = await syncLarkDataNow();
      return sendJson(res, 200, syncRes);
    }

    if (pathname === '/api/lark/upload-csv' && req.method === 'POST') {
      return sendJson(res, 410, { ok: false, error: 'Đã đóng và ngắt kết nối Lark — không còn nạp CSV từ Lark.' });
    }

    if (pathname === '/api/tiktok/report' && req.method === 'GET') {
      return sendJson(res, 200, { ok: true, dashboard: getTikTokDashboardData() });
    }

    if (pathname === '/api/tiktok/connect' && req.method === 'POST') {
      const connRes = await openTikTokLoginWindow();
      return sendJson(res, connRes.ok ? 200 : 400, connRes);
    }

    if (pathname === '/api/tiktok/sync' && req.method === 'POST') {
      const syncRes = await syncTikTokStudioNow();
      clearSession('default');
      return sendJson(res, 200, syncRes);
    }

    if (pathname === '/coccoc-tiktok' && req.method === 'GET') {
      const origin = `${isRemote ? 'https' : 'http'}://${req.headers.host || `localhost:${PORT}`}`;
      const html = buildCocCocBridgeHtml(origin);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
      return;
    }

    if (pathname === '/api/tiktok-business/poll-cmd' && req.method === 'GET') {
      return sendJson(res, 200, consumePendingExtensionPull());
    }

    if (pathname === '/api/tiktok-business/report' && req.method === 'GET') {
      return sendJson(res, 200, { ok: true, business: getTikTokBusinessData() });
    }

    if (pathname === '/api/tiktok-business/ingest' && req.method === 'POST') {
      const body = await readJsonBody(req, 10 * 1024 * 1024);
      const result = await ingestTikTokBusinessPayload(body);
      clearSession('default');
      return sendJson(res, result.ok ? 200 : 400, result);
    }

    if (pathname === '/api/tiktok-business/auto-pull' && req.method === 'POST') {
      const result = await autoPullTikTokBusinessFromHost();
      if (result.ok) clearSession('default');
      return sendJson(res, 200, result);
    }

    // Nhóm Zalo là thông tin nội bộ của Ban giám đốc: thiết bị truy cập từ xa (nhân viên dùng chung) không được xem
    if (pathname.startsWith('/api/zalo/') && isRemote) {
      return sendJson(res, 403, { ok: false, error: 'Nhóm Zalo chỉ xem được trên máy của anh Hiếu.' });
    }

    if (pathname === '/api/zalo/status' && req.method === 'GET') {
      return sendJson(res, 200, await getZaloStatusPayload());
    }

    if (pathname === '/api/zalo/connect' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const connRes = await connectZaloSession({ showWindow: !isRemote && body.showWindow !== false });
      return sendJson(res, connRes.ok ? 200 : 400, connRes);
    }

    if (pathname === '/api/zalo/scan-groups' && req.method === 'POST') {
      const scanRes = await scanZaloGroups();
      return sendJson(res, scanRes.ok ? 200 : 400, scanRes);
    }

    if (pathname === '/api/zalo/config' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const saved = saveZaloConfig(body.groups || []);
      return sendJson(res, 200, { ok: true, config: saved });
    }

    if (pathname === '/api/zalo/sync' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const syncRes = await syncZaloGroupsNow({ department: body.department || 'all' });
      clearSession('default');
      return sendJson(res, 200, syncRes);
    }

    if (pathname === '/api/departments/design/checklist' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const checklist = updateDesignChecklist(body.id, body.checked);
      return sendJson(res, 200, { ok: true, checklist });
    }

    if (pathname === '/api/design/gallery' && req.method === 'GET') {
      return sendJson(res, 200, { ok: true, images: listGeneratedImages() });
    }

    if (pathname === '/api/design/prompt' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const prompt = buildLooranDesignPrompt({
        brief: body.brief || '',
        ratio: body.ratio || '4:5',
        applyLooranRules: body.applyLooranRules !== false,
      });
      return sendJson(res, 200, { ok: true, prompt });
    }

    if (pathname === '/api/design/generate' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const ratio = body.ratio || '4:5';
      const prompt =
        String(body.customPrompt || '').trim() ||
        buildLooranDesignPrompt({
          brief: body.brief || '',
          ratio,
          applyLooranRules: body.applyLooranRules !== false,
        });

      const engine = body.engine || 'chatgpt-web';
      let result;
      if (engine === 'gemini-api' || engine === 'openai-api' || engine === 'api') {
        const provider = engine === 'gemini-api' ? 'gemini' : engine === 'openai-api' ? 'openai' : undefined;
        result = await generateImageViaApi({ prompt, ratio, provider });
      } else {
        const target = engine === 'gemini-web' ? 'gemini' : 'chatgpt';
        result = await dispatchToWebAI({
          target,
          prompt,
          autoSubmit: body.autoSubmit !== false,
          skipLocalLaunch: isRemote,
        });
      }
      return sendJson(res, 200, { ...result, gallery: listGeneratedImages() });
    }

    if (pathname.startsWith('/generated/') && req.method === 'GET') {
      const fileName = pathname.slice('/generated/'.length);
      const fullPath = getGeneratedFilePath(fileName);
      if (!fs.existsSync(fullPath)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'image/png' });
      fs.createReadStream(fullPath).pipe(res);
      return;
    }

    if (pathname === '/api/voice/history' && req.method === 'GET') {
      return sendJson(res, 200, { ok: true, items: listConvertedVoices() });
    }

    if (pathname === '/api/voice/convert' && req.method === 'POST') {
      const body = await readJsonBody(req, 36 * 1024 * 1024);
      const result = await convertAudioToLunaVoice({
        fileName: body.fileName || 'voice_input.mp3',
        mimeType: body.mimeType || 'audio/mp3',
        audioBase64: body.audioBase64 || '',
        customTranscript: body.customTranscript || '',
      });
      return sendJson(res, 200, result);
    }

    if (pathname.startsWith('/generated-voices/') && req.method === 'GET') {
      const fileName = decodeURIComponent(pathname.slice('/generated-voices/'.length));
      const fullPath = getConvertedVoiceFilePath(fileName);
      if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      const stat = fs.statSync(fullPath);
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'audio/wav',
        'Content-Length': stat.size,
        'Cache-Control': 'public, max-age=31536000',
      });
      fs.createReadStream(fullPath).pipe(res);
      return;
    }

    if (pathname === '/api/tts/elevenlabs/voices' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const apiKey = typeof body.apiKey === 'string' && body.apiKey.trim() && !body.apiKey.includes('...')
        ? body.apiKey.trim()
        : undefined;
      const voices = await listElevenLabsVoices(apiKey);
      return sendJson(res, 200, { ok: true, voices });
    }

    if (pathname === '/api/tts' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const text = String(body.text || '').trim();
      if (!text) return sendJson(res, 400, { error: 'Thiếu văn bản cần đọc.' });
      const { buffer, mimeType, source, warning } = await synthesizeVietnameseFemale(text, {
        engine: body.engine,
        geminiTtsVoice: body.geminiTtsVoice,
        elevenlabsApiKey:
          typeof body.elevenlabsApiKey === 'string' && body.elevenlabsApiKey.trim() && !body.elevenlabsApiKey.includes('...')
            ? body.elevenlabsApiKey.trim()
            : undefined,
        elevenlabsVoiceId: body.elevenlabsVoiceId,
        elevenlabsModel: body.elevenlabsModel,
        fptVoice: body.fptVoice,
        strictPreview: Boolean(body.strictPreview),
      });
      const headers = {
        'Content-Type': mimeType || 'audio/wav',
        'Content-Length': buffer.length,
        'X-TTS-Source': source,
        'Cache-Control': 'no-store',
      };
      if (warning) headers['X-TTS-Warning'] = encodeURIComponent(warning);
      res.writeHead(200, headers);
      res.end(buffer);
      return;
    }

    if (pathname === '/api/chat' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const message = String(body.message || '').trim();
      if (!message) return sendJson(res, 400, { error: 'Tin nhắn không được để trống.' });
      const result = await processMessage(message, body.sessionId || 'default', { isRemoteClient: isRemote });
      return sendJson(res, 200, { ...result, reminders: getReminders() });
    }

    if (pathname === '/api/reset' && req.method === 'POST') {
      const body = await readJsonBody(req);
      clearSession(body.sessionId || 'default');
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/settings' && req.method === 'GET') {
      return sendJson(res, 200, getPublicSettings({ isRemote }));
    }

    if (pathname === '/api/settings' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const patch = {};
      const allowed = [
        'provider',
        'geminiModel',
        'openaiModel',
        'assistantName',
        'wakeWords',
        'defaultCity',
        'ttsEnabled',
        'ttsEngine',
        'geminiTtsVoice',
        'elevenlabsVoiceId',
        'elevenlabsModel',
        'fptVoice',
        'ttsRate',
        'ttsVoice',
      ];
      for (const key of allowed) {
        if (key in body) patch[key] = body[key];
      }
      if (typeof body.geminiApiKey === 'string' && body.geminiApiKey.trim() && !body.geminiApiKey.includes('...')) {
        patch.geminiApiKey = body.geminiApiKey.trim();
      }
      if (typeof body.openaiApiKey === 'string' && body.openaiApiKey.trim() && !body.openaiApiKey.includes('...')) {
        patch.openaiApiKey = body.openaiApiKey.trim();
      }
      if (typeof body.elevenlabsApiKey === 'string' && body.elevenlabsApiKey.trim() && !body.elevenlabsApiKey.includes('...')) {
        patch.elevenlabsApiKey = body.elevenlabsApiKey.trim();
      }
      if (typeof body.fptApiKey === 'string' && body.fptApiKey.trim() && !body.fptApiKey.includes('...')) {
        patch.fptApiKey = body.fptApiKey.trim();
      }
      if (patch.elevenlabsVoiceId) {
        patch.elevenlabsVoiceId = extractElevenVoiceId(patch.elevenlabsVoiceId);
      }
      if (!isRemote && typeof body.remotePin === 'string') {
        patch.remotePin = body.remotePin.trim();
      }
      saveSettings(patch);
      prewarmGreetingAudio();
      return sendJson(res, 200, { ok: true, settings: getPublicSettings({ isRemote }) });
    }

    if (pathname === '/api/reminders' && req.method === 'GET') {
      return sendJson(res, 200, { reminders: getReminders() });
    }

    if (pathname === '/api/reminders' && req.method === 'POST') {
      const body = await readJsonBody(req);
      if (!body.title || !body.dueAt) {
        return sendJson(res, 400, { error: 'Thiếu tiêu đề hoặc thời gian nhắc nhở.' });
      }
      const item = addReminder({ title: String(body.title).trim(), dueAt: body.dueAt });
      return sendJson(res, 201, { reminder: item, reminders: getReminders() });
    }

    if (pathname.startsWith('/api/reminders/') && req.method === 'PATCH') {
      const id = pathname.split('/').pop();
      const body = await readJsonBody(req);
      const updated = updateReminder(id, body);
      if (!updated) return sendJson(res, 404, { error: 'Không tìm thấy nhắc nhở.' });
      return sendJson(res, 200, { reminder: updated, reminders: getReminders() });
    }

    if (pathname.startsWith('/api/reminders/') && req.method === 'DELETE') {
      const id = pathname.split('/').pop();
      const ok = deleteReminder(id);
      if (!ok) return sendJson(res, 404, { error: 'Không tìm thấy nhắc nhở.' });
      return sendJson(res, 200, { ok: true, reminders: getReminders() });
    }

    if (req.method === 'GET') {
      return serveStatic(req, res, pathname);
    }

    sendJson(res, 404, { error: 'Endpoint không tồn tại.' });
  } catch (err) {
    console.error('[Server Error]', err);
    sendJson(res, 500, { error: err.message || 'Lỗi máy chủ nội bộ.' });
  }
});

const CLOUD_MODE = process.env.LUNA_CLOUD === '1';

(async () => {
  if (CLOUD_MODE) {
    await restoreCloudStateOnBoot();
  }
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`\n  🌙 Luna ${CLOUD_MODE ? '(chế độ MÁY CHỦ CLOUD 24/7) ' : 'Voice Assistant '}đang chạy tại: http://localhost:${PORT}\n`);
    startContentSheetAutoSync();
    if (CLOUD_MODE) return; // trên máy chủ Cloud: không mở đường hầm, không khởi động giọng Windows
    startHostCloudBridge({
      syncTikTokStudioNow,
      autoPullTikTokBusinessFromHost,
      openTikTokLoginWindow,
      synthesizeLunaClonedVoice,
    });
    startCloudflareTunnel(PORT);
    prewarmGreetingAudio();
  });
})();
