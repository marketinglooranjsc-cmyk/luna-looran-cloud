import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getSettings } from './storage.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const ZALO_PROFILE_DIR = path.join(DATA_DIR, 'zalo_browser_profile');
const ZALO_CONFIG_FILE = path.join(DATA_DIR, 'zalo_groups_config.json');
const ZALO_UPDATES_FILE = path.join(DATA_DIR, 'zalo_live_updates.json');
const CDP_PORT = 9347;

export const ZALO_DEPT_LABELS = {
  design: 'Phòng Thiết kế',
  media: 'Phòng Media',
  marketing: 'Phòng Marketing',
  sales: 'Phòng Kinh doanh',
  accounting: 'Phòng Kế toán',
  warehouse: 'Phòng Kho vận',
  operations: 'Phòng Vận hành',
  hr: 'Phòng Nhân sự',
  general: 'Chung toàn công ty',
};

function formatVnTimestamp(date = new Date()) {
  const parts = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.day}/${map.month}/${map.year} · ${map.hour}:${map.minute}`;
}

export function inferDepartmentFromGroupName(name) {
  const lower = String(name || '').toLowerCase();
  if (/booking|\bkoc\b|\bctv\b|ecom|kinh\s*doanh|\bsale\b|shopee|lazada|sàn|livestream|\blive\b|đơn\s*hàng/i.test(lower))
    return 'sales';
  if (/thiết\s*kế|design|\btke\b|visual|banner|bao\s*bì\s*tke/i.test(lower)) return 'design';
  if (/media|video|quay\s*dựng|editor|\btvc\b|motion/i.test(lower)) return 'media';
  if (/marketing|\bmkt\b|\bads\b|content|tiktok|kênh|seo|\bpr\b|truyền\s*thông|\bvj\b/i.test(lower)) return 'marketing';
  if (/kế\s*toán|tài\s*chính|thanh\s*toán|thuế|công\s*nợ|đối\s*soát\s*chi/i.test(lower)) return 'accounting';
  if (/kho\s*vận|\bkho\b|vận\s*chuyển|đóng\s*gói|xuất\s*nhập|vật\s*tư|sản\s*xuất|\bsx\b/i.test(lower)) return 'warehouse';
  if (/nhân\s*sự|\bhr\b|tuyển\s*dụng|hành\s*chính|đào\s*tạo|chấm\s*công/i.test(lower)) return 'hr';
  if (/vận\s*hành|ban\s*giám\s*đốc|\bbgđ\b|leader|quản\s*lý|quy\s*trình/i.test(lower)) return 'operations';
  return 'general';
}

export function getZaloConfig() {
  try {
    if (fs.existsSync(ZALO_CONFIG_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(ZALO_CONFIG_FILE, 'utf8'));
      return {
        groups: Array.isArray(parsed.groups) ? parsed.groups : [],
        updatedAt: parsed.updatedAt || '',
      };
    }
  } catch {
    // ignore
  }
  return { groups: [], updatedAt: '' };
}

export function saveZaloConfig(groups = []) {
  const cleaned = (Array.isArray(groups) ? groups : [])
    .map((g) => {
      const name = String(g?.name || '').trim();
      if (!name) return null;
      const department = ZALO_DEPT_LABELS[g?.department] ? g.department : inferDepartmentFromGroupName(name);
      return {
        name,
        enabled: Boolean(g?.enabled),
        department,
        isGroupLikely: g?.isGroupLikely !== false,
        memberHint: String(g?.memberHint || ''),
        lastPreview: String(g?.lastPreview || ''),
      };
    })
    .filter(Boolean);

  // Deduplicate by normalized name
  const map = new Map();
  for (const item of cleaned) {
    const key = item.name.toLowerCase();
    const prev = map.get(key);
    map.set(key, prev ? { ...prev, ...item } : item);
  }
  const saved = {
    updatedAt: formatVnTimestamp(new Date()),
    groups: Array.from(map.values()),
  };
  fs.writeFileSync(ZALO_CONFIG_FILE, JSON.stringify(saved, null, 2), 'utf8');
  return saved;
}

export function getZaloLiveUpdates() {
  try {
    if (fs.existsSync(ZALO_UPDATES_FILE)) {
      const data = JSON.parse(fs.readFileSync(ZALO_UPDATES_FILE, 'utf8'));
      return {
        syncedAt: data.syncedAt || '',
        overallSummary: data.overallSummary || '',
        groups: Array.isArray(data.groups) ? data.groups : [],
      };
    }
  } catch {
    // ignore
  }
  return { syncedAt: '', overallSummary: '', groups: [] };
}

export function getZaloPromptSummary() {
  const updates = getZaloLiveUpdates();
  const cfg = getZaloConfig();
  const enabledCount = cfg.groups.filter((g) => g.enabled).length;

  if (!updates.groups.length) {
    return `- KẾT NỐI NHÓM ZALO CÔNG VIỆC: Đã trang bị bộ đọc Zalo Web riêng tư cho Luna (${enabledCount} nhóm được cấp quyền đọc). Khi anh Hiếu yêu cầu "vào nhóm Zalo cập nhật", "kiểm tra nhóm Zalo hôm nay", hãy gọi ngay công cụ sync_zalo_groups (hoặc query_zalo_updates).`;
  }

  const lines = updates.groups.map((g) => {
    const deptName = ZALO_DEPT_LABELS[g.department] || 'Chung';
    const pending = g.pendingForBoss?.length ? ` | Cần sếp chú ý: ${g.pendingForBoss.join('; ')}` : '';
    return `  + [${deptName}] Nhóm "${g.name}" (${g.memberCount || 'Nhóm'} · ${g.messageCount || 0} tin mới): ${g.summary}${pending}`;
  });

  return `- DỮ LIỆU CẬP NHẬT TỪ CÁC NHÓM ZALO CÔNG VIỆC CỦA ANH HIẾU (Đồng bộ lúc ${updates.syncedAt}):
  + Tổng quan: ${updates.overallSummary}
${lines.join('\n')}`;
}

function findBrowserExecutable() {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  return candidates.find((p) => p && fs.existsSync(p)) || null;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchCdpTargets() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1600);
  try {
    const res = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`, { signal: controller.signal });
    if (!res.ok) return null;
    const list = await res.json();
    return Array.isArray(list) ? list : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function connectCdp(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let nextId = 1;
    const pending = new Map();

    const openTimer = setTimeout(() => {
      try { ws.close(); } catch {}
      reject(new Error('Hết thời gian kết nối tới trình duyệt phụ tá Zalo của Luna.'));
    }, 6000);

    ws.addEventListener('open', () => {
      clearTimeout(openTimer);
      resolve({
        send(method, params = {}, timeoutMs = 25000) {
          return new Promise((resCmd, rejCmd) => {
            const id = nextId++;
            const t = setTimeout(() => {
              pending.delete(id);
              rejCmd(new Error(`CDP timeout: ${method}`));
            }, timeoutMs);
            pending.set(id, { resCmd, rejCmd, t });
            ws.send(JSON.stringify({ id, method, params }));
          });
        },
        close() {
          for (const [, p] of pending) clearTimeout(p.t);
          pending.clear();
          try { ws.close(); } catch {}
        },
      });
    });

    ws.addEventListener('message', (ev) => {
      try {
        const msg = JSON.parse(String(ev.data || ''));
        if (msg.id && pending.has(msg.id)) {
          const p = pending.get(msg.id);
          pending.delete(msg.id);
          clearTimeout(p.t);
          if (msg.error) p.rejCmd(new Error(msg.error.message || 'CDP error'));
          else p.resCmd(msg.result || {});
        }
      } catch {
        // ignore
      }
    });

    ws.addEventListener('error', (err) => {
      clearTimeout(openTimer);
      reject(new Error(err?.message || 'Lỗi WebSocket CDP Zalo'));
    });
  });
}

async function evalInPage(cdp, fnOrExpr, argObj) {
  const expression =
    typeof fnOrExpr === 'function'
      ? `(${fnOrExpr.toString()})(${argObj !== undefined ? JSON.stringify(argObj) : ''})`
      : fnOrExpr;
  const res = await cdp.send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  return res?.result?.value;
}

async function ensureZaloBrowserReady({ visible = false } = {}) {
  const exe = findBrowserExecutable();
  if (!exe) {
    throw new Error('Không tìm thấy Google Chrome hoặc Microsoft Edge trên máy chủ để mở Zalo Web.');
  }
  fs.mkdirSync(ZALO_PROFILE_DIR, { recursive: true });

  let targets = await fetchCdpTargets();
  if (!targets) {
    const args = [
      `--user-data-dir=${ZALO_PROFILE_DIR}`,
      `--remote-debugging-port=${CDP_PORT}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
      '--window-size=1280,860',
    ];
    if (!visible) args.push('--start-minimized');
    args.push('https://chat.zalo.me');

    const child = spawn(exe, args, {
      detached: true,
      stdio: 'ignore',
      windowsHide: false,
    });
    child.unref();

    for (let i = 0; i < 20; i++) {
      await sleep(500);
      targets = await fetchCdpTargets();
      if (targets && targets.some((t) => t.type === 'page' && t.webSocketDebuggerUrl)) break;
    }
  }

  const pageTarget =
    targets?.find((t) => t.type === 'page' && String(t.url || '').includes('zalo.me') && t.webSocketDebuggerUrl) ||
    targets?.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);

  if (!pageTarget) {
    throw new Error('Trình duyệt phụ tá Zalo chưa khởi động kịp, anh Hiếu bấm thử lại sau 2 giây nhé.');
  }

  const cdp = await connectCdp(pageTarget.webSocketDebuggerUrl);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');

  const curUrl = String((await evalInPage(cdp, 'location.href')) || '');
  if (!curUrl.includes('zalo.me')) {
    await cdp.send('Page.navigate', { url: 'https://chat.zalo.me' });
    await sleep(2200);
  }

  if (visible) {
    try {
      const winInfo = await cdp.send('Browser.getWindowForTarget', {});
      if (winInfo?.windowId) {
        await cdp.send('Browser.setWindowBounds', {
          windowId: winInfo.windowId,
          bounds: { windowState: 'normal', width: 1280, height: 860 },
        });
      }
      await cdp.send('Page.bringToFront');
    } catch {}
  }

  return cdp;
}

async function inspectZaloLoginState(cdp) {
  let state = null;
  for (let i = 0; i < 10; i++) {
    state = await evalInPage(cdp, () => {
      const href = location.href || '';
      const bodyText = (document.body?.innerText || '').slice(0, 5000);
      const hasSearchOrList = Boolean(
        document.querySelector(
          '#contact-search-input, #conversationListId, [id*="conversationList"], .conv-item, [class*="conv-item"], [data-id*="div_TabMsg"]'
        )
      );
      const isLoginScreen =
        href.includes('id.zalo.me') ||
        (!hasSearchOrList &&
          (/quét mã qr|đăng nhập tài khoản zalo|zalo trên máy tính|scan qr|login with qr/i.test(bodyText) ||
            Boolean(document.querySelector('.qrcode, [class*="qrcode"], img[src*="data:image/png;base64"]'))));

      // Extract direct QR image data URI if Zalo rendered an <img src="data:image/...">
      let qrImgSrc = '';
      if (isLoginScreen) {
        const qrImg =
          document.querySelector('.qrcode img, [class*="qr"] img, img[src^="data:image/"]') || null;
        if (qrImg && qrImg.src && qrImg.src.startsWith('data:image/')) {
          qrImgSrc = qrImg.src;
        } else {
          const qrCanvas = document.querySelector('.qrcode canvas, [class*="qr"] canvas, canvas');
          if (qrCanvas && qrCanvas.toDataURL) {
            try {
              qrImgSrc = qrCanvas.toDataURL('image/png');
            } catch {}
          }
        }
      }

      return {
        href,
        loggedIn: hasSearchOrList && !href.includes('id.zalo.me'),
        isLoginScreen,
        qrImgSrc,
      };
    });

    if (state?.loggedIn || state?.qrImgSrc || (state?.isLoginScreen && i >= 8)) break;
    await sleep(850);
  }
  return state || { loggedIn: false, isLoginScreen: true, qrImgSrc: '' };
}

export async function getZaloStatusPayload() {
  const cfg = getZaloConfig();
  const updates = getZaloLiveUpdates();
  const targets = await fetchCdpTargets();
  let browserRunning = Boolean(targets && targets.length > 0);
  let loggedIn = false;

  if (browserRunning) {
    const pageTarget =
      targets.find((t) => t.type === 'page' && String(t.url || '').includes('zalo.me')) ||
      targets.find((t) => t.type === 'page');
    if (pageTarget?.url && pageTarget.url.includes('chat.zalo.me') && !pageTarget.url.includes('id.zalo.me')) {
      loggedIn = true;
    }
  }

  return {
    ok: true,
    browserRunning,
    loggedIn,
    deptLabels: ZALO_DEPT_LABELS,
    config: cfg,
    updates,
  };
}

export async function connectZaloSession({ showWindow = false } = {}) {
  let cdp = null;
  try {
    cdp = await ensureZaloBrowserReady({ visible: Boolean(showWindow) });
    const loginState = await inspectZaloLoginState(cdp);

    if (loginState.loggedIn) {
      return {
        ok: true,
        loggedIn: true,
        qrDataUrl: '',
        message:
          '✅ Zalo Web của anh Hiếu đã đăng nhập sẵn sàng trên trình duyệt phụ tá của Luna! Anh bấm "🔍 Quét danh sách Nhóm" để tích chọn các nhóm công việc cho phép Luna đọc nhé.',
      };
    }

    // Capture full viewport screenshot fallback if direct QR image wasn't extracted
    let qrDataUrl = loginState.qrImgSrc || '';
    if (!qrDataUrl) {
      await sleep(900);
      const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
      if (shot?.data) {
        qrDataUrl = `data:image/png;base64,${shot.data}`;
      }
    }

    return {
      ok: true,
      loggedIn: false,
      qrDataUrl,
      message:
        '📱 Anh Hiếu mở Zalo trên điện thoại quét mã QR ngay trên màn hình này (hoặc trên cửa sổ Chrome phụ tá ở máy chủ) nhé! Quét xong anh bấm "🔍 Quét danh sách Nhóm" ạ.',
    };
  } catch (err) {
    return {
      ok: false,
      loggedIn: false,
      error: err.message,
    };
  } finally {
    cdp?.close();
  }
}

export async function scanZaloGroups() {
  let cdp = null;
  try {
    cdp = await ensureZaloBrowserReady({ visible: false });
    const loginState = await inspectZaloLoginState(cdp);
    if (!loginState.loggedIn) {
      let qrDataUrl = loginState.qrImgSrc || '';
      if (!qrDataUrl) {
        const shot = await cdp.send('Page.captureScreenshot', { format: 'png' }).catch(() => null);
        if (shot?.data) qrDataUrl = `data:image/png;base64,${shot.data}`;
      }
      return {
        ok: true,
        loggedIn: false,
        qrDataUrl,
        groups: getZaloConfig().groups,
        message: 'Zalo Web chưa đăng nhập. Anh Hiếu quét mã QR để đăng nhập 1 lần trước khi quét danh sách nhóm nhé!',
      };
    }

    // Privacy-safe sidebar title scan: run waits in Node.js (immune to Chrome minimized-tab timer throttling!)
    const foundMap = new Map();
    let rankOrder = 0;

    const collectStep = async (scrollTopVal) => {
      const batch = await evalInPage(
        cdp,
        ({ targetScroll }) => {
          const scroller =
            document.querySelector('.ReactVirtualized__Grid') ||
            document.querySelector('#conversationListId') ||
            Array.from(document.querySelectorAll('div')).find(
              (d) => d.scrollHeight > d.clientHeight + 120 && d.querySelector('.conv-item')
            );
          if (scroller && typeof targetScroll === 'number') {
            scroller.scrollTop = targetScroll;
          }

          const items = [];
          const candidates = Array.from(document.querySelectorAll('[data-id="div_TabMsg_ThrdChItem"], .conv-item'));
          for (const el of candidates) {
            const titleEl =
              el.querySelector('.conv-item-title__name, [class*="conv-item-title__name"], [class*="title__name"], .truncate') ||
              null;
            const rawName = (titleEl ? String(titleEl.innerText || '') : '').replace(/\s+/g, ' ').trim();
            if (!rawName || rawName.length < 2) continue;
            if (/^(zalo|cloud của tôi|my documents|media box|zalo bảo mật|oa\s|truyền file)/i.test(rawName)) continue;

            const avatarContainer = el.querySelector('.conv-item__avatar, [class*="avatar"]') || el;
            const avImgCount = avatarContainer.querySelectorAll('img').length;
            const previewEl = el.querySelector('.conv-message, [class*="conv-message"], [class*="snippet"], .conv-item-body__main');
            const previewText = previewEl ? String(previewEl.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 100) : '';

            const hasMemberSenderPrefix =
              /^[^:]{2,28}:\s+\S/.test(previewText) &&
              !/^(bạn|you|anh hiếu):/i.test(previewText) &&
              !previewText.includes('đang đồng bộ');

            const groupKeyword =
              /\b(nhóm|team|phòng|p\.|group|looran|solmira|kenaa|mkt|marketing|design|thiết kế|tke|media|booking|ctv|koc|sale|kinh doanh|ecom|kế toán|kho|sx|sản xuất|vận hành|nhân sự|hr|content|order|ban|bộ phận|dự án|tiktok|livestream)\b/i.test(
                rawName
              );
            const unreadEl = el.querySelector('[class*="unread"], [class*="num-unread"]');
            const unreadText = unreadEl ? String(unreadEl.innerText || '').trim() : '';
            const hasNotification = Boolean(unreadEl) || /\d+\+?$|^N$/i.test(unreadText);
            const isGroupLikely = avImgCount >= 2 || hasMemberSenderPrefix || groupKeyword;

            items.push({
              name: rawName,
              hasNotification,
              unreadText,
              isGroupLikely,
              lastPreview: isGroupLikely && !previewText.includes('đang đồng bộ') ? previewText : '',
            });
          }
          return items;
        },
        { targetScroll: scrollTopVal }
      );

      for (const it of batch || []) {
        if (!foundMap.has(it.name)) {
          foundMap.set(it.name, { ...it, rank: rankOrder++ });
        }
      }
    };

    await collectStep(0);
    for (let step = 1; step <= 10; step++) {
      await collectStep(step * 560);
      await sleep(160);
    }
    await collectStep(0);
    const discovered = Array.from(foundMap.values());

    // Merge discovered items with existing saved config (keeping user's enabled checkboxes & department assignments!)
    // Filter out items unlikely to be groups unless user previously added/enabled them, so 1-on-1 friends don't clutter the list!
    const existingCfg = getZaloConfig();
    const existingByKey = new Map(existingCfg.groups.map((g) => [g.name.toLowerCase(), g]));
    const merged = [...existingCfg.groups];

    let addedCount = 0;
    let autoEnabledActiveCount = 0;
    for (const item of discovered || []) {
      const key = item.name.toLowerCase();
      if (existingByKey.has(key)) {
        const prev = existingByKey.get(key);
        prev.isGroupLikely = item.isGroupLikely;
        if (item.isGroupLikely && item.lastPreview) prev.lastPreview = item.lastPreview;
      } else if (item.isGroupLikely) {
        const dept = inferDepartmentFromGroupName(item.name);
        const isCasualOrExternal = /cầu\s*lông|mỳ\s*tôm|bóng\s*đá|ăn\s*trưa|upgolab|aquazones|cá\s*cảnh/i.test(item.name);
        const isCoreWorkGroup = /\b(looran|solmira|kenaa|mkt|marketing|ecom|booking|livestream|sx|thiết\s*kế|design|media|content|kế\s*toán|vận\s*hành|nhân\s*sự)\b/i.test(
          item.name
        );
        const shouldAutoEnable = !isCasualOrExternal && isCoreWorkGroup && autoEnabledActiveCount < 12;
        if (shouldAutoEnable) autoEnabledActiveCount++;
        const entry = {
          name: item.name,
          enabled: shouldAutoEnable,
          department: dept,
          isGroupLikely: true,
          memberHint: item.unreadText ? `Thông báo mới (${item.unreadText})` : 'Nhóm tương tác gần đây',
          lastPreview: item.lastPreview || '',
        };
        merged.push(entry);
        existingByKey.set(key, entry);
        addedCount++;
      }
    }

    const saved = saveZaloConfig(merged);
    const groupTotal = saved.groups.length;
    const enabledTotal = saved.groups.filter((g) => g.enabled).length;

    return {
      ok: true,
      loggedIn: true,
      config: saved,
      addedCount,
      message:
        groupTotal > 0
          ? `Đã tìm thấy ${groupTotal} nhóm Zalo công việc (đã lọc bỏ tin nhắn cá nhân 1-1, hiện đang bật ${enabledTotal} nhóm). Anh Hiếu tích chọn các nhóm cho phép Luna đọc rồi bấm "🔄 Cập nhật Tin mới" nhé!`
          : 'Chưa thấy nhóm nào có từ khóa công việc trên cột trái Zalo. Anh Hiếu có thể gõ tên nhóm vào ô "+ Thêm tên nhóm Zalo" bên dưới để cấp quyền cho Luna đọc nhé!',
    };
  } catch (err) {
    return {
      ok: false,
      error: err.message,
    };
  } finally {
    cdp?.close();
  }
}

async function summarizeGroupWithGemini(groupName, deptId, messages, settings) {
  const deptLabel = ZALO_DEPT_LABELS[deptId] || 'Chung toàn công ty';
  const fallbackSummary = (() => {
    if (!messages.length) {
      return {
        summary: `Chưa có tin nhắn văn bản mới hiển thị trong nhóm "${groupName}".`,
        highlights: [],
        linksAndFiles: [],
        pendingForBoss: [],
      };
    }
    const recent = messages.slice(-5);
    const links = [];
    for (const m of messages) {
      const urls = String(m.text || '').match(/https?:\/\/[^\s]+/g) || [];
      for (const u of urls) if (!links.includes(u)) links.push(u);
    }
    return {
      summary: `Ghi nhận ${messages.length} tin nhắn gần nhất trong nhóm "${groupName}" (${deptLabel}). Tin mới nhất từ ${recent[recent.length - 1].sender || 'thành viên'}: "${recent[recent.length - 1].text.slice(0, 140)}".`,
      highlights: recent.map((m) => `${m.sender ? m.sender + ': ' : ''}${m.text.slice(0, 130)}`),
      linksAndFiles: links.slice(0, 6),
      pendingForBoss: [],
    };
  })();

  if (!settings?.geminiApiKey || messages.length === 0) {
    return fallbackSummary;
  }

  const transcript = messages
    .map((m) => `[${m.time || ''}] ${m.sender || 'Thành viên'}: ${m.text}`)
    .join('\n')
    .slice(-12000);

  const prompt = `Bạn là trợ lý điều hành Luna tổng hợp tin nhắn nhóm Zalo công việc "${groupName}" (thuộc ${deptLabel}) cho Giám đốc anh Hiếu (Thương hiệu LOORAN / CTCP SOLMIRA).
Dưới đây là các tin nhắn gần nhất trong nhóm:
---
${transcript}
---
Hãy trả về ĐÚNG định dạng JSON thuần (không bọc \`\`\`json) với cấu trúc:
{
  "summary": "Tóm tắt ngắn gọn 2-3 câu rõ ràng, đầy đủ tên nhân sự và nội dung công việc mới nhất trong nhóm.",
  "highlights": ["Tối đa 4 ý chính về tiến độ, sản phẩm, con số hoặc báo cáo vừa cập nhật"],
  "linksAndFiles": ["Tối đa 5 đường link hoặc tên file quan trọng được gửi trong nhóm (kèm mô tả ngắn)"],
  "pendingForBoss": ["Các đầu việc đang xin ý kiến duyệt của anh Hiếu, vướng mắc hoặc trễ hạn cần chú ý (để mảng rỗng [] nếu không có)"]
}`;

  try {
    const model = settings.geminiModel || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(settings.geminiApiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.25, responseMimeType: 'application/json' },
      }),
    });
    if (!res.ok) return fallbackSummary;
    const data = await res.json();
    const rawText = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
    const cleanedJson = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(cleanedJson);
    return {
      summary: String(parsed.summary || fallbackSummary.summary),
      highlights: Array.isArray(parsed.highlights) ? parsed.highlights.map(String).slice(0, 5) : fallbackSummary.highlights,
      linksAndFiles: Array.isArray(parsed.linksAndFiles) ? parsed.linksAndFiles.map(String).slice(0, 6) : fallbackSummary.linksAndFiles,
      pendingForBoss: Array.isArray(parsed.pendingForBoss) ? parsed.pendingForBoss.map(String).slice(0, 4) : [],
    };
  } catch {
    return fallbackSummary;
  }
}

let activeZaloSyncPromise = null;

export async function syncZaloGroupsNow({ department = 'all' } = {}) {
  if (activeZaloSyncPromise) return activeZaloSyncPromise;
  activeZaloSyncPromise = runZaloSyncInternal({ department }).finally(() => {
    activeZaloSyncPromise = null;
  });
  return activeZaloSyncPromise;
}

async function runZaloSyncInternal({ department = 'all' } = {}) {
  let cdp = null;
  try {
    cdp = await ensureZaloBrowserReady({ visible: false });
    const loginState = await inspectZaloLoginState(cdp);

    if (!loginState.loggedIn) {
      let qrDataUrl = loginState.qrImgSrc || '';
      if (!qrDataUrl) {
        const shot = await cdp.send('Page.captureScreenshot', { format: 'png' }).catch(() => null);
        if (shot?.data) qrDataUrl = `data:image/png;base64,${shot.data}`;
      }
      return {
        ok: true,
        liveSynced: false,
        needsLogin: true,
        qrDataUrl,
        updates: getZaloLiveUpdates(),
        reply:
          'Dạ anh Hiếu ơi, Zalo Web trên máy chủ chưa đăng nhập ạ. Anh mở mục "💬 Nhóm Zalo" trên thanh trên cùng của Luna để quét mã QR đăng nhập 1 lần và tích chọn nhóm công việc cho em đọc nhé!',
      };
    }

    const cfg = getZaloConfig();
    const deptFilter = String(department || 'all').toLowerCase();
    let targetGroups = cfg.groups.filter((g) => g.enabled);

    if (deptFilter && deptFilter !== 'all') {
      const filtered = targetGroups.filter((g) => g.department === deptFilter);
      if (filtered.length > 0) targetGroups = filtered;
    }

    if (targetGroups.length === 0) {
      // Auto-discover groups first so the user immediately sees them in the UI
      const scanRes = await scanZaloGroups();
      const autoEnabled = (scanRes?.config?.groups || []).filter((g) => g.enabled);
      if (autoEnabled.length === 0) {
        return {
          ok: true,
          liveSynced: false,
          needsGroupSelection: true,
          config: scanRes.config || cfg,
          updates: getZaloLiveUpdates(),
          reply:
            'Dạ em đã quét danh sách nhóm trên Zalo Web nhưng anh Hiếu chưa tích chọn nhóm nào cho phép em đọc để bảo mật riêng tư ạ. Anh mở nút "💬 Nhóm Zalo" trên góc phải để tích chọn các nhóm công việc nhé!',
        };
      }
      targetGroups = autoEnabled;
    }

    const settings = getSettings();
    const prevUpdates = getZaloLiveUpdates();
    const resultsByGroupName = new Map((prevUpdates.groups || []).map((g) => [g.name, g]));

    for (const grp of targetGroups) {
      // Step 1: Try clicking directly in sidebar (scrolling top -> down in synchronous steps if needed)
      let clicked = false;
      for (const scrollPos of [0, 520, 1040, 1560]) {
        clicked = await evalInPage(
          cdp,
          ({ targetName, scrollPos: sp }) => {
            const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
            const want = norm(targetName);
            const scroller = document.querySelector('.ReactVirtualized__Grid');
            if (scroller && typeof sp === 'number') scroller.scrollTop = sp;

            const items = Array.from(document.querySelectorAll('[data-id="div_TabMsg_ThrdChItem"], .conv-item'));
            for (const item of items) {
              const titleEl = item.querySelector('.conv-item-title__name, [class*="title__name"], .truncate');
              const t = norm(titleEl ? titleEl.innerText : '');
              if (t && (t === want || t.includes(want))) {
                item.click();
                titleEl?.click();
                return true;
              }
            }
            return false;
          },
          { targetName: grp.name, scrollPos }
        );
        if (clicked) break;
        await sleep(140);
      }

      // Step 2: Fallback to Zalo's search input if group scrolled far down
      if (!clicked) {
        await evalInPage(
          cdp,
          ({ targetName }) => {
            const searchInput = document.querySelector(
              '#contact-search-input, input[placeholder*="Tìm kiếm"], input[placeholder*="Search"]'
            );
            if (!searchInput) return false;
            searchInput.focus();
            const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
            if (nativeSetter) nativeSetter.call(searchInput, targetName);
            else searchInput.value = targetName;
            searchInput.dispatchEvent(new Event('input', { bubbles: true }));
            searchInput.dispatchEvent(new Event('change', { bubbles: true }));
            return true;
          },
          { targetName: grp.name }
        );
        await sleep(900);
        clicked = await evalInPage(
          cdp,
          ({ targetName }) => {
            const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
            const want = norm(targetName);
            const items = Array.from(document.querySelectorAll('.conv-item, .msg-item, [id^="friend-item-"]'));
            for (const item of items) {
              const titleEl = item.querySelector('.conv-item-title__name, [class*="title__name"], .truncate');
              const t = norm(titleEl ? titleEl.innerText : '');
              if (t && (t === want || t.includes(want))) {
                item.click();
                titleEl?.click();
                return true;
              }
            }
            return false;
          },
          { targetName: grp.name }
        );
        await sleep(250);
        await evalInPage(cdp, () => {
          const closeSearchBtn = document.querySelector(
            '[data-id*="btn_Main_CloseSearch"], .search-close, [class*="close-search"]'
          );
          closeSearchBtn?.click();
        });
      }

      if (!clicked) continue;
      // Wait for Zalo Web to render & hydrate message bubbles (scroll to bottom to load newest messages)
      await sleep(1300);
      await evalInPage(cdp, () => {
        const sc = document.querySelector('#messageViewContainer, .message-view__scroll');
        if (sc) sc.scrollTop = sc.scrollHeight;
      });
      await sleep(500);

      // Step 3: Synchronously extract visible group messages directly from [id^="bb_msg_id_"] bubbles
      const opened = await evalInPage(cdp, () => {
        const headerEl = document.querySelector('#header, header, [class*="chat-header"]') || document.body;
        const headerText = String(headerEl.innerText || '').replace(/\s+/g, ' ').trim();
        const memberMatch = headerText.match(/(\d+)\s*(thành viên|members)/i);
        const memberCount = memberMatch ? `${memberMatch[1]} thành viên` : '';

        const bubbleNodes = Array.from(document.querySelectorAll('[id^="bb_msg_id_"]'));
        const extracted = [];
        let lastSender = '';
        const reactionTokens = new Set(['/-strong', '/-heart', ':>', ':o', ':-((' , ':-h']);

        for (const node of bubbleNodes.slice(-45)) {
          const cls = String(node.className || '');
          if (!cls.includes('wrap-message')) continue;

          const senderEl = node.querySelector('.card-sender-name, [class*="sender-name"]');
          if (senderEl && String(senderEl.innerText || '').trim()) {
            lastSender = String(senderEl.innerText || '').replace(/\s+/g, ' ').trim();
          } else if (/\bme\b/.test(cls)) {
            lastSender = 'Anh Hiếu';
          }

          const lines = String(node.innerText || '')
            .split(/\r?\n/)
            .map((l) => l.replace(/\s+/g, ' ').trim())
            .filter((l) => l && !reactionTokens.has(l));

          if (!lines.length) continue;

          if (lastSender && lines[0] === lastSender) {
            lines.shift();
          }

          let timeStr = '';
          if (lines.length > 0 && /^\d{1,2}:\d{2}$/.test(lines[lines.length - 1])) {
            timeStr = lines.pop();
          }

          let bodyTxt = lines.join(' ').trim();
          const anchorUrls = Array.from(node.querySelectorAll('a[href^="http"]'))
            .map((a) => a.href)
            .filter((h) => !h.includes('chat.zalo.me'));
          for (const u of anchorUrls) {
            if (!bodyTxt.includes(u)) bodyTxt += (bodyTxt ? ' ' : '') + u;
          }

          if (!bodyTxt) continue;
          extracted.push({
            sender: lastSender || 'Thành viên',
            time: timeStr,
            text: bodyTxt.slice(0, 500),
          });
        }

        return {
          ok: true,
          memberCount,
          messages: extracted.slice(-30),
        };
      });

      if (!opened?.ok) continue;

      const digest = await summarizeGroupWithGemini(grp.name, grp.department, opened.messages || [], settings);
      resultsByGroupName.set(grp.name, {
        name: grp.name,
        department: grp.department,
        departmentLabel: ZALO_DEPT_LABELS[grp.department] || 'Chung toàn công ty',
        memberCount: opened.memberCount || grp.memberHint || 'Nhóm công việc',
        syncedAt: formatVnTimestamp(new Date()),
        messageCount: (opened.messages || []).length,
        summary: digest.summary,
        highlights: digest.highlights,
        linksAndFiles: digest.linksAndFiles,
        pendingForBoss: digest.pendingForBoss,
        recentMessages: (opened.messages || []).slice(-12),
      });
    }

    const syncedAt = formatVnTimestamp(new Date());
    const allGroupDigests = Array.from(resultsByGroupName.values());
    const pendingTotal = allGroupDigests.reduce((acc, g) => acc + (g.pendingForBoss?.length || 0), 0);

    const overallSummary = allGroupDigests.length
      ? `Đã cập nhật ${targetGroups.length} nhóm Zalo công việc lúc ${syncedAt}${
          pendingTotal > 0 ? ` (có ${pendingTotal} đầu việc cần anh Hiếu chú ý/duyệt)` : ''
        }. ${allGroupDigests
          .slice(0, 3)
          .map((g) => `Nhóm ${g.name}: ${g.summary}`)
          .join(' ')}`
      : `Chưa đọc được tin nhắn mới từ các nhóm đã chọn (anh Hiếu kiểm tra lại tên nhóm trên Zalo Web nhé).`;

    const payload = {
      syncedAt,
      overallSummary,
      groups: allGroupDigests,
    };
    fs.writeFileSync(ZALO_UPDATES_FILE, JSON.stringify(payload, null, 2), 'utf8');

    const spokenReply = allGroupDigests.length
      ? `Dạ anh Hiếu, em vừa vào Zalo cập nhật xong ${targetGroups.length} nhóm công việc lúc ${syncedAt} rồi ạ! ${allGroupDigests
          .slice(0, 2)
          .map((g) => `Ở nhóm ${g.name}: ${g.summary}`)
          .join(' ')}${pendingTotal > 0 ? ` Hiện có ${pendingTotal} mục cần anh Hiếu xem duyệt, em mở bảng tổng hợp Zalo lên màn hình cho anh xem ngay nhé!` : ' Em mở bảng bản tin Zalo lên màn hình cho anh xem chi tiết nhé!'}`
      : `Dạ em đã vào Zalo Web nhưng chưa tìm thấy đúng tên nhóm đã chọn trên danh sách trò chuyện, anh Hiếu kiểm tra lại tên nhóm trong bảng Nhóm Zalo giúp em nhé!`;

    return {
      ok: true,
      liveSynced: allGroupDigests.length > 0,
      syncedAt,
      updates: payload,
      reply: spokenReply,
    };
  } catch (err) {
    return {
      ok: false,
      liveSynced: false,
      updates: getZaloLiveUpdates(),
      reply: `Dạ khi vào Zalo Web em gặp lỗi nhỏ: ${err.message}`,
    };
  } finally {
    cdp?.close();
  }
}

export function queryZaloUpdates({ department = 'all' } = {}) {
  const updates = getZaloLiveUpdates();
  const dept = String(department || 'all').toLowerCase();
  const list =
    dept && dept !== 'all' ? updates.groups.filter((g) => g.department === dept) : updates.groups;

  if (!list.length) {
    return {
      ok: true,
      hasData: false,
      openZaloModal: true,
      reply:
        'Dạ hiện chưa có bản tin Zalo nào được đồng bộ cho mục này. Em mở bảng Kết nối Nhóm Zalo để anh Hiếu tích chọn nhóm và bấm Cập nhật ngay nhé!',
    };
  }

  const spoken = `Dạ anh Hiếu, theo bản tin Zalo cập nhật lúc ${updates.syncedAt}: ${list
    .slice(0, 3)
    .map((g) => `Nhóm ${g.name} (${g.departmentLabel}): ${g.summary}`)
    .join(' ')}`;

  return {
    ok: true,
    hasData: true,
    openZaloModal: true,
    zaloDepartmentFilter: dept,
    updates,
    reply: spoken,
  };
}
