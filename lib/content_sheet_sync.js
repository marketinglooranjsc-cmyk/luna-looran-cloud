// Đồng bộ 2 chiều định kỳ & tức thời giữa Google Sheet của team Content
// ("LOORAN | Content Planning & Reporting", tab [01.27] Tracking chi tiết, gid=20270101, cột Q:W)
// và Order nội bộ của Luna (Thiết kế DS### + Media MD####).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  listOrders,
  createOrder,
  updateOrder,
  deleteOrder,
  stripDiacritics,
  normalizeDeadline,
  normalizeRequesterName,
  registerOrderUpdateListener,
} from './order_hub.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const CONFIG_FILE = path.join(DATA_DIR, 'content_sheet_config.json');
const SNAPSHOT_FILE = path.join(DATA_DIR, 'content_sheet_snapshot.json');
const OUTBOX_FILE = path.join(DATA_DIR, 'content_sheet_outbox.json');
const BRIDGE_GS_FILE = path.join(ROOT_DIR, 'Luna_Content_Sheet_Bridge.gs');

const DEFAULT_CONFIG = {
  enabled: true,
  spreadsheetId: '1e0jQ704MJihQhJA6yRD-aelAyJdu-RVGNeflO9OdXo8',
  gid: '20270101',
  sheetTitle: '[01.27] Tracking chi tiết',
  sheetUrl:
    'https://docs.google.com/spreadsheets/d/1e0jQ704MJihQhJA6yRD-aelAyJdu-RVGNeflO9OdXo8/edit?gid=20270101#gid=20270101&range=Q:W',
  webhookUrl: '',
  intervalMinutes: 2,
  lastSyncAt: '',
  lastSyncSummary: '',
  lastWriteBackAt: '',
  lastError: '',
};

// Link cố định của các file Plan con thường gắn chữ trong cột N ("Link order") của team Content
const KNOWN_DOC_LINKS = {
  'looran | plan content anh':
    'https://docs.google.com/spreadsheets/d/10lYTcjlefKQB3BIF8JME72Fd80Z97TvGpYUBt6Nq3sI/edit?gid=0#gid=0',
  'looran | kb quay':
    'https://docs.google.com/spreadsheets/d/1-ngZ7wi_Zj_JVfWtqG2OdjoA7k9oiFisXaAJsG5c_Ko/edit?gid=603094329#gid=603094329',
  'looran | kb ai':
    'https://docs.google.com/spreadsheets/d/1E1bGdvm-M5JVX-iQY-xqrFJNDrtUyGUqOuLjNcouiG0/edit?gid=566510712#gid=566510712',
};

const PLAN_ANH_SHEET_ID = '10lYTcjlefKQB3BIF8JME72Fd80Z97TvGpYUBt6Nq3sI';
const KB_QUAY_SHEET_ID = '1-ngZ7wi_Zj_JVfWtqG2OdjoA7k9oiFisXaAJsG5c_Ko';
const KB_QUAY_DEFAULT_GIDS = ['603094329', '946044094', '116472761']; // 24.12, 23.12, 18.12

const PIC_FULL_NAMES = {
  dung: 'Đặng Tiến Dũng - Content Creator',
  ngoc: 'Bùi Thảo Ngọc - TTS Content',
  minh: 'Minh - Content Leader',
  trang: 'Trang - Content Creator',
};

function vnStamp(date = new Date()) {
  const parts = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const m = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${m.day}/${m.month}/${m.year} · ${m.hour}:${m.minute}`;
}

function readJson(file, fallback) {
  try {
    if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    // ignore
  }
  return fallback;
}

function writeJsonAtomic(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

export function getContentSheetConfig() {
  return { ...DEFAULT_CONFIG, ...readJson(CONFIG_FILE, {}) };
}

export function saveContentSheetConfig(patch = {}) {
  const cur = getContentSheetConfig();
  const next = { ...cur };
  if (patch.sheetUrl !== undefined) {
    const rawUrl = String(patch.sheetUrl || '').trim();
    if (rawUrl) {
      next.sheetUrl = rawUrl;
      const mId = rawUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
      if (mId) next.spreadsheetId = mId[1];
      const mGid = rawUrl.match(/[?#&]gid=(\d+)/);
      if (mGid) next.gid = mGid[1];
    }
  }
  if (patch.webhookUrl !== undefined) {
    next.webhookUrl = String(patch.webhookUrl || '').trim();
  }
  if (patch.enabled !== undefined) {
    next.enabled = Boolean(patch.enabled);
  }
  if (patch.intervalMinutes !== undefined) {
    const mins = Math.max(1, Math.min(60, Number(patch.intervalMinutes) || 2));
    next.intervalMinutes = mins;
  }
  if (patch.lastSyncAt !== undefined) next.lastSyncAt = patch.lastSyncAt;
  if (patch.lastSyncSummary !== undefined) next.lastSyncSummary = patch.lastSyncSummary;
  if (patch.lastWriteBackAt !== undefined) next.lastWriteBackAt = patch.lastWriteBackAt;
  if (patch.lastError !== undefined) next.lastError = patch.lastError;
  writeJsonAtomic(CONFIG_FILE, next);
  return next;
}

export function getBridgeAppsScriptSource() {
  try {
    return fs.readFileSync(BRIDGE_GS_FILE, 'utf8');
  } catch {
    return '';
  }
}

function getOutboxMap() {
  return readJson(OUTBOX_FILE, {});
}

function saveOutboxMap(map) {
  writeJsonAtomic(OUTBOX_FILE, map);
}

export function getOutboxItems() {
  return Object.values(getOutboxMap());
}

function enqueueOutbox(item) {
  const cid = String(item?.contentId || '').trim().toUpperCase();
  if (!cid) return;
  const map = getOutboxMap();
  const oidUpper = String(item.orderId || '').trim().toUpperCase();
  // Xóa mọi bản ghi ROW-<cũ> trùng orderId để tránh gửi số dòng cũ bị lệch khi Content chèn/xóa dòng
  if (oidUpper) {
    for (const k of Object.keys(map)) {
      if (k !== cid && /^ROW-\d+$/i.test(k) && String(map[k]?.orderId || '').trim().toUpperCase() === oidUpper) {
        delete map[k];
      }
    }
  }
  const prev = map[cid] || {};
  map[cid] = {
    contentId: cid,
    orderId: item.orderId || prev.orderId || '',
    title: item.title || prev.title || '',
    statusU: item.statusU || prev.statusU || '',
    lunaStatus: item.lunaStatus || prev.lunaStatus || '',
    assignee: item.assignee !== undefined ? item.assignee : prev.assignee || '',
    finalLink: item.finalLink !== undefined ? item.finalLink : prev.finalLink || '',
    actor: item.actor || prev.actor || 'Luna AI',
    queuedAt: vnStamp(),
  };
  saveOutboxMap(map);
}

// Ánh xạ trạng thái order trong Luna -> đúng danh mục Dropdown "Nhận M&D" (DM_Config) của Sheet Content
export function lunaStatusToSheetStatusU(lunaStatus) {
  switch (String(lunaStatus || '').trim()) {
    case 'Xong':
      return 'Đã nhận final';
    case 'Chờ duyệt':
      return 'Chờ duyệt demo';
    case 'Đang tiến hành':
      return 'Đang thực hiện';
    default:
      return 'Đã gửi ticket M&D';
  }
}

// Phân luồng theo đúng quy tắc anh Hiếu đã chốt:
// - Video -> Media (MD)
// - Ảnh / Ảnh cuộn -> Thiết kế (DS)
// - Riêng bài Fanpage (Pillar Ảnh + Format Motion) -> Thiết kế (DS)
export function resolveTargetTeamFromSheetRow(row) {
  const fmt = stripDiacritics(row.format || '').trim();
  const pil = stripDiacritics(row.pillar || '').trim();
  const ch = stripDiacritics(row.channel || '').trim();
  const pl = stripDiacritics(row.platform || '').trim();

  if (/(anh|hinh|cuon|pdf|banner|poster|thumb)/.test(fmt)) return 'design';
  if ((ch.includes('fanpage') || pl === 'meta') && pil.includes('anh')) return 'design';
  if (pil === 'anh' || pil.includes('anh cuon')) return 'design';
  return 'media';
}

function mapPicName(shortPic) {
  return normalizeRequesterName(shortPic);
}

function mapPlatformForDesign(platform, channel) {
  const ch = stripDiacritics(channel || '');
  if (ch.includes('fanpage') || ch.includes('facebook')) return 'Facebook';
  if (ch.includes('instagram')) return 'Instagram';
  if (stripDiacritics(platform || '').includes('tiktok')) return 'TikTok';
  if (stripDiacritics(platform || '') === 'meta') return 'Facebook';
  return String(platform || channel || '').trim();
}

function resolveDocLink(val) {
  const trimmed = String(val || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const k = stripDiacritics(trimmed).replace(/\s+/g, ' ').trim();
  return KNOWN_DOC_LINKS[k] || '';
}

function safeDeadline(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  try {
    return normalizeDeadline(s);
  } catch {
    return '';
  }
}

function parseCsvMatrix(rawText) {
  const text = String(rawText || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      // ignore
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

async function fetchSheetRowsCsv(cfg) {
  const exportUrl = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(
    cfg.spreadsheetId
  )}/export?format=csv&gid=${encodeURIComponent(cfg.gid || '20270101')}`;
  const res = await fetch(exportUrl, { redirect: 'follow' });
  if (!res.ok) {
    throw new Error(`Không đọc được Google Sheet Content (HTTP ${res.status}).`);
  }
  const csvText = await res.text();
  const matrix = parseCsvMatrix(csvText);
  let headerIdx = -1;
  for (let r = 0; r < Math.min(15, matrix.length); r++) {
    if (String(matrix[r][0] || '').trim() === 'CONTENT_ID') {
      headerIdx = r;
      break;
    }
  }
  if (headerIdx === -1) {
    throw new Error('Không tìm thấy dòng tiêu đề CONTENT_ID trong tab Google Sheet.');
  }

  const hRow = matrix[headerIdx].map((h) => stripDiacritics(String(h || '').replace(/\s+/g, ' ').trim()));
  const colIdx = (patterns, fallbackIdx) => {
    for (const pat of patterns) {
      const idx = hRow.findIndex((h) => (typeof pat === 'string' ? h === pat : pat.test(h)));
      if (idx !== -1) return idx;
    }
    return fallbackIdx;
  };

  const cChannel = colIdx([/^kenh$/], 1);
  const cAir = colIdx([/ngay air/], 2);
  const cPillar = colIdx([/pillar|tuyen noi dung/], 3);
  const cPic = colIdx([/^pic\b|pic phu trach/], 4);
  const cTitle = colIdx([/^title|hook noi dung/], 5);
  const cWeek = colIdx([/week air/], 6);
  const cOccasion = colIdx([/ghi chu dip/], 7);
  const cPlatform = colIdx([/^nen tang$/], 8);
  const cFormat = colIdx([/^format$/], 9);
  const cKpiType = colIdx([/^loai bai/], 10);
  const cSourceId = colIdx([/^source_id/], 11);
  const cProgress = colIdx([/trang thai tien do/], 12);
  const cLinkOrder = colIdx([/^link order$/], 13);
  const cLinkDraft = colIdx([/^link draft/], 14);
  const cOrderDate = colIdx([/^ngay order$/], 16);
  const cOrderCode = colIdx([/^ma order$/], 17);
  const cNeedMd = colIdx([/can order m&d/], 18);
  const cTicket = colIdx([/ticket m&d/], 19);
  const cDeadline = colIdx([/deadline nhan m&d/], 20);
  const cStatusU = colIdx([/trang thai nhan m&d/], 21);
  const cFinalLink = colIdx([/link final m&d/], 22);
  const cLateWarn = colIdx([/canh bao tre m&d/], 23);
  const cNote = colIdx([/^note$/], 40);

  const cell = (v, idx) => (idx >= 0 ? String(v[idx] || '').trim() : '');

  const rows = [];
  for (let r = headerIdx + 1; r < matrix.length; r++) {
    const v = matrix[r];
    const rawCid = String(v[0] || '').trim();
    const rawTitle = cell(v, cTitle);
    const rawNeedMd = cell(v, cNeedMd);
    if (!rawCid && !rawTitle && stripDiacritics(rawNeedMd) !== 'co') continue;
    const cid = rawCid || `ROW-${r + 1}`;
    const rawLinkN = cell(v, cLinkOrder);
    const rawLinkO = cell(v, cLinkDraft);
    const rawTicket = cell(v, cTicket);
    rows.push({
      sheetRow: r + 1,
      contentId: cid,
      channel: cell(v, cChannel),
      airDate: cell(v, cAir),
      pillar: cell(v, cPillar),
      pic: cell(v, cPic),
      title: cell(v, cTitle),
      weekAir: cell(v, cWeek),
      occasion: cell(v, cOccasion),
      platform: cell(v, cPlatform),
      format: cell(v, cFormat),
      kpiType: cell(v, cKpiType),
      sourceId: cell(v, cSourceId),
      progressM: cell(v, cProgress),
      linkOrderN: resolveDocLink(rawLinkN) || rawLinkN,
      linkOrderText: rawLinkN,
      linkDraftO: resolveDocLink(rawLinkO) || rawLinkO,
      orderDateQ: cell(v, cOrderDate),
      orderCodeQ: cell(v, cOrderCode),
      needMDR: cell(v, cNeedMd),
      ticketS: rawTicket,
      ticketSText: rawTicket,
      deadlineT: cell(v, cDeadline),
      statusU: cell(v, cStatusU),
      finalLinkV: cell(v, cFinalLink),
      lateWarnW: cell(v, cLateWarn),
      noteAN: cell(v, cNote),
    });
  }

  return { source: 'google-csv', sheetTitle: cfg.sheetTitle, rows };
}

async function fetchSheetRowsLive(cfg) {
  // 1. Ưu tiên gọi qua Apps Script Web App nếu đã cài (lấy được luôn RichText hyperlinks ẩn)
  if (cfg.webhookUrl && /^https:\/\/script\.google\.com\//i.test(cfg.webhookUrl)) {
    try {
      const u = new URL(cfg.webhookUrl);
      u.searchParams.set('action', 'pull');
      u.searchParams.set('gid', cfg.gid || '20270101');
      const res = await fetch(u.toString(), { redirect: 'follow' });
      if (res.ok) {
        const data = await res.json();
        if (data?.ok && Array.isArray(data.rows)) {
          // Chuẩn hóa link chữ ("LOORAN | KB quay", "LOORAN | KB AI"...) trên tất cả dòng từ Apps Script
          for (const ar of data.rows) {
            const resolvedN = resolveDocLink(ar.linkOrderN || ar.linkOrderText);
            if (resolvedN) ar.linkOrderN = resolvedN;
            const resolvedO = resolveDocLink(ar.linkDraftO);
            if (resolvedO) ar.linkDraftO = resolvedO;
          }

          // Luôn đối chiếu thêm bản CSV để:
          // 1) Bổ sung Ngày order (orderDateQ) nếu Apps Script chưa trả trường này
          // 2) Kéo đầy đủ các dòng chưa điền CONTENT_ID (như TVC LOORAN, Unbox Hộp mask mix, KB1..KB4 AI...) mà Apps Script cũ bỏ qua!
          try {
            const csvRes = await fetchSheetRowsCsv(cfg);
            const dateByCid = new Map();
            const dateByRow = new Map();
            const seenSheetRows = new Set(data.rows.map((ar) => Number(ar.sheetRow)));
            const seenCids = new Set(data.rows.map((ar) => String(ar.contentId || '').trim().toUpperCase()).filter(Boolean));
            for (const cr of csvRes.rows) {
              if (cr.orderDateQ) {
                if (cr.contentId) dateByCid.set(cr.contentId.toUpperCase(), cr.orderDateQ);
                if (cr.sheetRow) dateByRow.set(Number(cr.sheetRow), cr.orderDateQ);
              }
              const rowNum = Number(cr.sheetRow);
              const cidUpper = String(cr.contentId || '').trim().toUpperCase();
              if (!seenSheetRows.has(rowNum) && (!cidUpper || !seenCids.has(cidUpper))) {
                data.rows.push(cr);
                seenSheetRows.add(rowNum);
                if (cidUpper) seenCids.add(cidUpper);
              }
            }
            for (const ar of data.rows) {
              if (!ar.orderDateQ) {
                ar.orderDateQ =
                  dateByCid.get(String(ar.contentId || '').trim().toUpperCase()) ||
                  dateByRow.get(Number(ar.sheetRow)) ||
                  '';
              }
            }
            data.rows.sort((a, b) => Number(a.sheetRow || 0) - Number(b.sheetRow || 0));
          } catch {
            // ignore CSV supplement failure
          }
          return { source: 'apps-script', sheetTitle: data.sheetTitle || cfg.sheetTitle, rows: data.rows };
        }
      }
    } catch {
      // fallback sang direct CSV export
    }
  }

  // 2. Đọc trực tiếp từ Google Sheets CSV Export (chạy ngay lập tức 24/7 không cần token)
  return fetchSheetRowsCsv(cfg);
}

function normTitleTokens(str) {
  return stripDiacritics(String(str || ''))
    .replace(/^(viral|official)\s*[-–_]*\s*/i, '')
    .replace(/\bkb\s*\d+\s*[-–_]*\s*\d*\s*[-–_]*/gi, '')
    .replace(/\(\d+\)/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchCsvSafe(sheetId, gid = '0') {
  try {
    const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(sheetId)}/export?format=csv&gid=${encodeURIComponent(gid)}`;
    const res = await fetch(url, { redirect: 'follow' });
    if (!res.ok) return [];
    return parseCsvMatrix(await res.text());
  } catch {
    return [];
  }
}

// Đọc tự động Text nội dung chi tiết (từng slide chữ / từng cảnh kịch bản & lời thoại)
// từ các file Google Sheet con của team Content: "LOORAN | PLAN CONTENT ẢNH", "LOORAN | KB quay" và tab "Order nội dung"
async function fetchChildBriefCatalog(mainSheetId, sheetRows = []) {
  const entries = [];

  // 1. Đọc "LOORAN | PLAN CONTENT ẢNH"
  const anhMatrix = await fetchCsvSafe(PLAN_ANH_SHEET_ID, '0');
  if (anhMatrix.length > 2) {
    const isShortPic = (s) => /^(pic|content anh|dung|ngoc|trang|minh)$/i.test(stripDiacritics(s).trim());
    let cur = null;
    for (let r = 2; r < anhMatrix.length; r++) {
      const row = anhMatrix[r];
      const c0 = String(row[0] || '').trim();
      const c1 = String(row[1] || '').trim();
      const c2 = String(row[2] || '').trim();
      const c4 = String(row[4] || '').trim();
      if (!c0 && !c1 && !c2 && !c4) continue;

      const looksLikeSectionHeader = c0 && !isShortPic(c0) && ((!c1 && !c2) || /\bkb\d/i.test(c0));
      if (looksLikeSectionHeader) {
        if (cur && cur.slides.length) entries.push(cur);
        const norm = normTitleTokens(c0);
        cur = {
          kind: 'anh',
          rawHeader: c0,
          norm,
          tokens: norm.split(' ').filter((w) => w.length >= 2),
          slides: [],
          refs: [],
          notes: [],
          sheetUrl: `https://docs.google.com/spreadsheets/d/${PLAN_ANH_SHEET_ID}/edit?gid=0#gid=0`,
        };
        continue;
      }
      if (!cur) continue;
      if (/^https?:\/\//i.test(c1)) cur.refs.push(c1);
      const slideParts = [];
      if (c2) slideParts.push(c2.replace(/\s*\n\s*/g, ' | '));
      if (c1 && !/^https?:\/\//i.test(c1) && c1.toUpperCase() !== 'LINK') slideParts.push(`[Hình: ${c1}]`);
      if (slideParts.length) cur.slides.push(slideParts.join(' — '));
      if (c4) cur.notes.push(c4);
    }
    if (cur && cur.slides.length) entries.push(cur);
  }

  // 2. Đọc các tab trong "LOORAN | KB quay"
  const kbGids = new Set(KB_QUAY_DEFAULT_GIDS);
  for (const sr of sheetRows) {
    for (const u of [sr.linkOrderN, sr.linkDraftO]) {
      if (String(u || '').includes(KB_QUAY_SHEET_ID)) {
        const m = String(u).match(/[?#&]gid=(\d+)/);
        if (m) kbGids.add(m[1]);
      }
    }
  }

  for (const gid of kbGids) {
    const kbMatrix = await fetchCsvSafe(KB_QUAY_SHEET_ID, gid);
    if (kbMatrix.length < 2) continue;
    const isPicOnly = (s) => /^(pic|dung|ngoc|trang|minh)$/i.test(stripDiacritics(s).trim());
    let cur = null;
    for (let r = 1; r < kbMatrix.length; r++) {
      const row = kbMatrix[r];
      const c0 = String(row[0] || '').trim();
      const thumb = String(row[1] || '').trim();
      const txt = String(row[2] || '').trim();
      const voice = String(row[3] || '').trim();
      const scene = String(row[4] || '').trim();
      const note = String(row[5] || '').trim();
      if (!c0 && !thumb && !txt && !voice && !scene && !note) continue;

      const isBlockHeader = c0 && !isPicOnly(c0) && (/\b(viral|official|kb\s*\d)/i.test(c0) || (!thumb && !txt && !voice));
      if (isBlockHeader) {
        if (cur && (cur.lines.length || cur.thumb)) entries.push(cur);
        const norm = normTitleTokens(c0);
        cur = {
          kind: 'kb',
          rawHeader: c0,
          norm,
          tokens: norm.split(' ').filter((w) => w.length >= 2),
          thumb: '',
          lines: [],
          refs: [],
          sheetUrl: `https://docs.google.com/spreadsheets/d/${KB_QUAY_SHEET_ID}/edit?gid=${gid}#gid=${gid}`,
        };
        continue;
      }
      if (!cur) continue;
      if (thumb && !cur.thumb) cur.thumb = thumb;
      if (/^https?:\/\//i.test(note)) cur.refs.push(note);
      const seg = [];
      if (txt) seg.push(`Text: ${txt.replace(/\s*\n\s*/g, ' / ')}`);
      if (voice) seg.push(`Thoại: ${voice.replace(/\s*\n\s*/g, ' ')}`);
      if (scene) seg.push(`Cảnh: ${scene}`);
      if (seg.length) cur.lines.push(seg.join(' | '));
    }
    if (cur && (cur.lines.length || cur.thumb)) entries.push(cur);
  }

  // 3. Đọc tab "Order nội dung" (gid=20270301) trong chính file Sheet Content nếu có đơn điền từ Google Form
  const orderTab = await fetchCsvSafe(mainSheetId, '20270301');
  for (let r = 1; r < orderTab.length; r++) {
    const row = orderTab[r];
    const title = String(row[4] || '').trim();
    const brief = String(row[5] || '').trim();
    const linkedCid = String(row[12] || '').trim().toUpperCase();
    const ref = String(row[9] || '').trim();
    if (!title && !brief) continue;
    const norm = normTitleTokens(title);
    entries.push({
      kind: 'order',
      contentId: linkedCid,
      rawHeader: title,
      norm,
      tokens: norm.split(' ').filter((w) => w.length >= 2),
      brief,
      refs: ref ? [ref] : [],
      sheetUrl: '',
    });
  }

  for (const e of entries) {
    if (e.kind === 'anh') {
      e.textTitle = e.slides[0] || '';
      e.textContent = e.slides.map((s, idx) => `Slide ${idx + 1}: ${s}`).join('\n');
      if (e.notes.length) e.textContent += `\nGhi chú: ${e.notes.join(' | ')}`;
      e.refImages = e.refs.join(', ');
    } else if (e.kind === 'kb') {
      e.textTitle = e.thumb || '';
      const head = e.thumb ? `Thumbnail: ${e.thumb}\n` : '';
      const body = e.lines.map((l, idx) => `Cảnh ${idx + 1}: ${l}`).join('\n');
      const refLine = e.refs.length ? `\nRef mẫu: ${e.refs.join(' ')}` : '';
      e.textContent = `${head}${body}${refLine}`.trim();
    } else if (e.kind === 'order') {
      e.textTitle = e.rawHeader;
      e.textContent = e.brief;
      e.refImages = e.refs.join(', ');
    }
  }

  return entries;
}

function findMatchingBrief(sr, catalog, targetTeam) {
  const cid = String(sr.contentId || '').trim().toUpperCase();
  const byId = catalog.find((e) => e.contentId && e.contentId === cid);
  if (byId) return byId;

  const rowNorm = normTitleTokens(sr.title);
  if (!rowNorm || rowNorm.length < 4) return null;
  const rowTokens = rowNorm.split(' ').filter((w) => w.length >= 2);
  if (!rowTokens.length) return null;

  let best = null;
  let bestScore = 0;

  for (const e of catalog) {
    if (!e.norm) continue;
    // Kịch bản quay TikTok (kb) chỉ ghép cho Video/Media; Plan Content Ảnh (anh) chỉ ghép cho Ảnh/Thiết kế
    if (e.kind === 'kb' && targetTeam === 'design') continue;
    if (e.kind === 'anh' && targetTeam === 'media') continue;
    let score = 0;
    if (e.norm === rowNorm) {
      score = 1.0;
    } else if (e.norm.length >= 8 && rowNorm.length >= 8 && (e.norm.includes(rowNorm) || rowNorm.includes(e.norm))) {
      score = 0.92;
    } else {
      const hit = rowTokens.filter((t) => e.tokens.includes(t)).length;
      const ratioA = hit / rowTokens.length;
      const ratioB = e.tokens.length ? hit / e.tokens.length : 0;
      score = Math.max(ratioA * 0.75 + ratioB * 0.25, ratioB >= 0.85 && hit >= 3 ? 0.84 : 0);
      if (rowNorm.includes('cang luoi cang') && e.norm.includes('cang luoi cang')) score = Math.max(score, 0.9);
    }
    if (score > bestScore) {
      bestScore = score;
      best = e;
    }
  }

  return bestScore >= 0.72 ? best : null;
}

export async function flushContentSheetOutbox(actor = 'Luna AI') {
  const cfg = getContentSheetConfig();
  const outboxMap = getOutboxMap();
  const pending = Object.values(outboxMap);
  if (!pending.length) return { ok: true, sent: 0, remaining: 0 };

  if (!cfg.webhookUrl || !/^https:\/\/script\.google\.com\//i.test(cfg.webhookUrl)) {
    return {
      ok: false,
      needsWebhook: true,
      sent: 0,
      remaining: pending.length,
      message: `Đang chờ cài URL Cầu nối Apps Script để tự ghi ${pending.length} cập nhật ngược về Cột Q–V của Google Sheet Content.`,
    };
  }

  const finalOnlyPending = pending
    .filter((p) => String(p?.finalLink || '').trim())
    .map((p) => ({
      contentId: p.contentId,
      title: p.title || '',
      finalLink: String(p.finalLink || '').trim(),
      // Chỉ gửi đúng finalLink (để trống orderId / statusU / lunaStatus / assignee)
      // nên kể cả bản Apps Script cũ cũng CHỈ ghi đúng 1 ô Link Final, tuyệt đối không động ô bảo vệ nào khác!
    }));
  if (!finalOnlyPending.length) {
    saveOutboxMap({});
    saveContentSheetConfig({ lastError: '' });
    return { ok: true, sent: 0, remaining: 0 };
  }

  try {
    const res = await fetch(cfg.webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      redirect: 'follow',
      body: JSON.stringify({
        action: 'writeback',
        spreadsheetId: cfg.spreadsheetId || '1e0jQ704MJihQhJA6yRD-aelAyJdu-RVGNeflO9OdXo8',
        gid: Number(cfg.gid || 20270101),
        actor,
        updates: finalOnlyPending,
      }),
    });
    const text = await res.text();
    let data = null;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error('URL Apps Script chưa trả về JSON (hãy chọn quyền truy cập Web App là "Bất kỳ ai / Anyone").');
    }
    if (!res.ok || !data?.ok) {
      throw new Error(data?.error || `HTTP ${res.status}`);
    }

    const appliedSet = new Set((data.applied || []).map((a) => String(a.contentId || '').toUpperCase()));
    const nextMap = getOutboxMap();
    for (const cid of Object.keys(nextMap)) {
      if (appliedSet.has(cid.toUpperCase()) || data.appliedCount === pending.length) {
        delete nextMap[cid];
      }
    }
    saveOutboxMap(nextMap);
    const stamp = vnStamp();
    saveContentSheetConfig({ lastWriteBackAt: stamp, lastError: '' });

    // Cập nhật trạng thái writeBackPending trong snapshot
    const snap = readJson(SNAPSHOT_FILE, null);
    if (snap && Array.isArray(snap.items)) {
      for (const it of snap.items) {
        if (appliedSet.has(String(it.contentId || '').toUpperCase())) {
          const sent = pending.find((p) => p.contentId === String(it.contentId || '').toUpperCase());
          if (sent) {
            if (sent.orderId) it.orderCodeQ = sent.orderId;
            if (sent.statusU) it.sheetStatusU = sent.statusU;
            if (sent.finalLink) it.sheetFinalV = sent.finalLink;
          }
          it.writeBackPending = Boolean(nextMap[String(it.contentId || '').toUpperCase()]);
        }
      }
      writeJsonAtomic(SNAPSHOT_FILE, snap);
    }

    return { ok: true, sent: data.appliedCount ?? pending.length, remaining: Object.keys(nextMap).length };
  } catch (err) {
    saveContentSheetConfig({ lastError: err.message });
    return { ok: false, sent: 0, remaining: pending.length, error: err.message };
  }
}

function isSheetContentId(taskSource) {
  const s = String(taskSource || '').trim().toUpperCase();
  if (!s) return false;
  // Khớp cả 2 tab trên file Google Sheet Content:
  // 1) Tab [01.27] Tracking chi tiết: OFF-0127-01, VR-0127-02, FB-0127-02, FB-1226-29, IG-..., ROW-8...
  // 2) Tab [12.26] Bàn giao Lark: CT534, CT536, CT678...
  if (/^CT\d+$/i.test(s)) return true;
  if (/^ROW-\d+$/i.test(s)) return true;
  if (/^[A-Z]{2,6}-\d{4}-\d{1,4}$/.test(s)) return true;
  const snap = readJson(SNAPSHOT_FILE, null);
  if (snap && Array.isArray(snap.items)) {
    return snap.items.some((x) => String(x.contentId || '').toUpperCase() === s);
  }
  return false;
}

// Tự động kích hoạt ngay giây phút Thiết kế hoặc Media cập nhật trạng thái / dán Link nghiệm thu trong Luna!
export async function pushOrderHandoffToContentSheet(tableKey, orderRow, actor = 'Luna Order Hub') {
  const src = String(orderRow?.['Task nguồn'] || '').trim().toUpperCase();
  if (!isSheetContentId(src)) return null;

  const statusCol = tableKey === 'media' ? 'Trạng thái dựng' : 'Tình trạng';
  const assigneeCol = tableKey === 'media' ? 'Người dựng' : 'Người nhận order';
  const lunaSt = orderRow[statusCol] || orderRow._status || 'Chưa bắt đầu';
  const orderId = orderRow['Design ID'] || orderRow['Media ID'] || orderRow._id || '';
  const finalLink = String(orderRow['Link nghiệm thu'] || '').trim();
  const assignee = String(orderRow[assigneeCol] || '').trim();
  const statusU = lunaStatusToSheetStatusU(lunaSt);
  const title = String(orderRow['Tiêu đề'] || '').trim();

  // Chỉ trả ngược về Google Sheet Content khi đã có Link Final (không động vào các cột khác của Content!)
  if (!finalLink) return null;

  // QUAN TRỌNG: Với dòng không có CONTENT_ID thật (dùng mã tạm ROW-<n>),
  // KHÔNG bao giờ đẩy thẳng số dòng cũ lên Sheet (tránh trường hợp Content chèn/xóa dòng làm ghi nhầm sang bài khác như FB-1226-29!).
  // Luôn đồng bộ lại Sheet trước để đối chiếu đúng số dòng mới nhất theo Mã Order / Tiêu đề.
  if (/^ROW-\d+$/i.test(src)) {
    return syncContentSheetNow({ actor: actor || 'Luna Order Hub' });
  }

  enqueueOutbox({
    contentId: src,
    orderId,
    title,
    statusU,
    lunaStatus: lunaSt,
    assignee,
    finalLink,
    actor: actor || 'Luna Order Hub',
  });

  // Cập nhật ngay snapshot hiển thị trên tab "Sheet Content"
  const snap = readJson(SNAPSHOT_FILE, null);
  if (snap && Array.isArray(snap.items)) {
    const found = snap.items.find((x) => String(x.contentId || '').toUpperCase() === src);
    if (found) {
      found.orderId = orderId;
      found.lunaStatus = lunaSt;
      found.assignee = orderRow[tableKey === 'media' ? 'Người dựng' : 'Người nhận order'] || '';
      found.lunaFinalLink = finalLink;
      found.writeBackPending = true;
      writeJsonAtomic(SNAPSHOT_FILE, snap);
    }
  }

  return flushContentSheetOutbox(actor);
}

let activeSyncPromise = null;

export async function syncContentSheetNow({ actor = 'Luna Sync' } = {}) {
  if (activeSyncPromise) return activeSyncPromise;
  activeSyncPromise = runSyncInternal(actor).finally(() => {
    activeSyncPromise = null;
  });
  return activeSyncPromise;
}

async function runSyncInternal(actor) {
  const cfg = getContentSheetConfig();
  const pulled = await fetchSheetRowsLive(cfg);
  const allSheetRows = pulled.rows || [];

  // Lấy toàn bộ dòng có Cột R ("Cần Order M&D?") = "Có" (kể cả dòng chưa điền Title theo yêu cầu anh Hiếu)
  const needMdRows = allSheetRows.filter((r) => stripDiacritics(r.needMDR) === 'co');
  // Kéo luôn Text nội dung / Kịch bản chi tiết từ các file Sheet con ("PLAN CONTENT ẢNH", "KB quay", "Order nội dung")
  const briefCatalog = await fetchChildBriefCatalog(cfg.spreadsheetId, needMdRows);

  const designOrders = listOrders('design');
  const mediaOrders = listOrders('media');

  const bySource = new Map();
  const byOrderId = new Map();
  for (const o of designOrders) {
    byOrderId.set(o._id.toUpperCase(), { team: 'design', row: o });
    const src = String(o['Task nguồn'] || '').trim().toUpperCase();
    if (src) bySource.set(src, { team: 'design', row: o });
  }
  for (const o of mediaOrders) {
    byOrderId.set(o._id.toUpperCase(), { team: 'media', row: o });
    const src = String(o['Task nguồn'] || '').trim().toUpperCase();
    if (src) bySource.set(src, { team: 'media', row: o });
  }

  let createdDesign = 0;
  let createdMedia = 0;
  let updatedOrders = 0;
  let heldIncomplete = 0;
  let withdrawnPlaceholders = 0;
  let queuedWriteBacks = 0;
  const snapshotItems = [];

  for (const sr of needMdRows) {
    const cid = sr.contentId.toUpperCase();
    const targetTeam = resolveTargetTeamFromSheetRow(sr);
    const hasRealTitle = Boolean(sr.title && sr.title.trim());
    const cleanTitle = hasRealTitle
      ? sr.title.replace(/\s*\n\s*/g, ' — ').trim()
      : `[${sr.contentId}] ${sr.channel || sr.platform} · ${sr.pillar || sr.format}${
          sr.airDate ? ` (Air ${sr.airDate})` : ''
        }`;

    const picFull = mapPicName(sr.pic);
    const dl = safeDeadline(sr.deadlineT);
    const ordDate = safeDeadline(sr.orderDateQ) || String(sr.orderDateQ || '').trim();
    const sTicketLink = /^https?:\/\//i.test(sr.ticketS) ? sr.ticketS.trim() : '';
    const nLink = /^https?:\/\//i.test(sr.linkOrderN) ? sr.linkOrderN.trim() : '';
    const oLink = /^https?:\/\//i.test(sr.linkDraftO) ? sr.linkDraftO.trim() : '';
    const matchedBrief = findMatchingBrief(sr, briefCatalog, targetTeam);
    const bestBriefUrl = nLink || oLink || sTicketLink || matchedBrief?.sheetUrl || '';

    const realTextContent = [matchedBrief?.textContent || '', sr.noteAN || ''].filter(Boolean).join('\n').trim();
    const realTextTitle = matchedBrief?.textTitle || (hasRealTitle ? cleanTitle : '');
    const realRefImages = matchedBrief?.refImages || '';

    const hasDistinctTextTitle =
      Boolean(matchedBrief?.textTitle && matchedBrief.textTitle.trim()) &&
      matchedBrief.textTitle.trim().toLowerCase() !== cleanTitle.toLowerCase();
    const hasBriefBody = Boolean(realTextContent || bestBriefUrl || realRefImages || hasDistinctTextTitle);
    const alreadyDoneOnSheet =
      stripDiacritics(sr.statusU).includes('da nhan final') || /^https?:\/\//i.test(sr.finalLinkV);
    const readyForMd = Boolean((hasRealTitle && hasBriefBody) || alreadyDoneOnSheet);
    const missingReason = readyForMd
      ? ''
      : !hasRealTitle && !hasBriefBody
      ? 'Thiếu Tiêu đề & Brief'
      : !hasRealTitle
      ? 'Thiếu Tiêu đề bài'
      : 'Thiếu Text / Link Brief';

    const contextNote = [
      `Sheet Content: ${sr.contentId}`,
      sr.channel ? `Kênh: ${sr.channel}` : '',
      sr.pillar ? `Pillar: ${sr.pillar}` : '',
      sr.format ? `Format: ${sr.format}` : '',
      sr.airDate ? `Lịch air: ${sr.airDate}` : '',
      sr.occasion ? `Dịp: ${sr.occasion}` : '',
      sr.linkOrderText && !/^https?:\/\//i.test(sr.linkOrderText) ? `Nguồn: ${sr.linkOrderText}` : '',
    ]
      .filter(Boolean)
      .join(' · ');

    // Tìm order đã liên kết trong Luna:
    // - Nếu là dòng không có CONTENT_ID thật (ROW-<n>): ƯU TIÊN TUYỆT ĐỐI khớp theo Mã Order (cột R/T) hoặc Tiêu đề,
    //   KHÔNG khớp mù theo số dòng ROW-<n> vì khi Content chèn/xóa dòng số ROW-<n> sẽ lệch sang bài khác!
    const isSyntheticRowId = /^ROW-\d+$/i.test(cid);
    let linked = null;
    const codeMatch = `${sr.orderCodeQ} ${sr.ticketSText}`.toUpperCase().match(/\b(DS\d+|MD\d+)\b/);
    if (!isSyntheticRowId) {
      linked = bySource.get(cid) || null;
    }
    if (!linked && codeMatch && byOrderId.has(codeMatch[1])) {
      linked = byOrderId.get(codeMatch[1]);
    }
    if (!linked && isSyntheticRowId && hasRealTitle) {
      const wantNorm = normTitleTokens(cleanTitle);
      if (wantNorm.length >= 4) {
        const pool = targetTeam === 'design' ? designOrders : mediaOrders;
        const foundByTitle = pool.find((o) => {
          const srcO = String(o['Task nguồn'] || '').trim().toUpperCase();
          if (srcO && !/^ROW-\d+$/.test(srcO)) return false;
          return normTitleTokens(o['Tiêu đề']) === wantNorm;
        });
        if (foundByTitle) linked = { team: targetTeam, row: foundByTitle };
      }
    }

    let finalOrder = linked?.row || null;
    let finalTeam = linked?.team || targetTeam;

    // Quy tắc lọc của anh Hiếu: Bài nào bên Sheet Content CHƯA CÓ ĐỦ NỘI DUNG (thiếu Tiêu đề hoặc thiếu Text/Link Brief)
    // thì KHÔNG hiện sang bảng giao việc Thiết kế & Media (chỉ giữ nguyên ở tab Sheet Content để anh Hiếu theo dõi tiến độ Content).
    if (!readyForMd) {
      if (finalOrder) {
        const asgCol = finalTeam === 'design' ? 'Người nhận order' : 'Người dựng';
        const untouched =
          finalOrder._status === 'Chưa bắt đầu' &&
          !String(finalOrder[asgCol] || '').trim() &&
          !String(finalOrder['Link nghiệm thu'] || '').trim() &&
          !String(finalOrder['Ref hình ảnh'] || '').includes('/api/orders/ref-img/');
        if (untouched) {
          try {
            deleteOrder(finalTeam, finalOrder._id, 'Sheet Content (ẩn bài chưa đủ ND)');
            bySource.delete(cid);
            byOrderId.delete(finalOrder._id.toUpperCase());
            const omap = getOutboxMap();
            if (omap[cid]) {
              delete omap[cid];
              saveOutboxMap(omap);
            }
            withdrawnPlaceholders++;
            finalOrder = null;
            linked = null;
          } catch {
            // ignore
          }
        }
      }

      if (!finalOrder) {
        heldIncomplete++;
        snapshotItems.push({
          sheetRow: sr.sheetRow,
          contentId: sr.contentId,
          channel: sr.channel,
          airDate: sr.airDate,
          weekAir: sr.weekAir,
          pillar: sr.pillar,
          format: sr.format,
          platform: sr.platform,
          pic: normalizeRequesterName(picFull || sr.pic),
          title: cleanTitle,
          hasRealTitle,
          readyForMd: false,
          missingReason,
          textContent: realTextContent,
          refLink: bestBriefUrl,
          refImages: realRefImages,
          progressM: sr.progressM,
          briefUrl: bestBriefUrl,
          orderDate: ordDate,
          deadline: dl || sr.deadlineT,
          team: targetTeam,
          orderId: '',
          assignee: '',
          lunaStatus: 'Chờ đủ ND',
          lunaFinalLink: '',
          orderCodeQ: sr.orderCodeQ,
          sheetStatusU: sr.statusU,
          sheetFinalV: sr.finalLinkV,
          lateWarnW: sr.lateWarnW,
          writeBackPending: false,
        });
        continue;
      }
    }

    if (!linked) {
      const initStatus = alreadyDoneOnSheet ? 'Xong' : 'Chưa bắt đầu';
      const initFinal = /^https?:\/\//i.test(sr.finalLinkV) ? sr.finalLinkV.trim() : '';

      if (targetTeam === 'design') {
        const fields = {
          'Tiêu đề': cleanTitle,
          'Loại nội dung': /motion/i.test(sr.format) ? 'Motion' : 'Hình ảnh',
          'Nền tảng': mapPlatformForDesign(sr.platform, sr.channel),
          'Text title': realTextTitle,
          'Text nội dung': realTextContent,
          Reference: bestBriefUrl,
          'Ref hình ảnh': realRefImages,
          Note: contextNote,
          ...(ordDate ? { 'Ngày order': ordDate } : {}),
          'Người order': picFull,
          'Tình trạng': initStatus,
          Deadline: dl,
          'Link nghiệm thu': initFinal,
          'Task nguồn': sr.contentId,
        };
        finalOrder = createOrder('design', fields, 'Sheet Content');
        finalTeam = 'design';
        createdDesign++;
      } else {
        const fields = {
          'Tiêu đề': cleanTitle,
          'Loại nội dung': /motion/i.test(sr.format) ? 'Motion' : 'Video',
          'Text nội dung': realTextContent,
          'KB order (Gửi link)': bestBriefUrl,
          Reference: sTicketLink || '',
          'Ref hình ảnh': realRefImages,
          ...(ordDate ? { 'Ngày order': ordDate } : {}),
          'Người order': picFull,
          Deadline: dl,
          'Trạng thái dựng': initStatus,
          'Link nghiệm thu': initFinal,
          'Task nguồn': sr.contentId,
        };
        finalOrder = createOrder('media', fields, 'Sheet Content');
        finalTeam = 'media';
        createdMedia++;
      }

      bySource.set(cid, { team: finalTeam, row: finalOrder });
      byOrderId.set(finalOrder._id.toUpperCase(), { team: finalTeam, row: finalOrder });
      // Không ghi ngược mã order / trạng thái khi chưa có Link Final để tránh đụng các ô bảo vệ của team Content
    } else {
      // Đã có order trong Luna -> cập nhật bổ sung Title / Text nội dung / Link brief / Deadline từ Sheet & các file Plan con
      const patch = {};
      const curTitle = String(finalOrder['Tiêu đề'] || '');
      const wasPlaceholderTitle = curTitle.startsWith(`[${sr.contentId}]`);
      if (hasRealTitle && (wasPlaceholderTitle || (finalOrder._status === 'Chưa bắt đầu' && curTitle !== cleanTitle))) {
        patch['Tiêu đề'] = cleanTitle;
      }
      if (dl && finalOrder._status !== 'Xong' && finalOrder.Deadline !== dl) {
        patch.Deadline = dl;
      }
      if (picFull && finalOrder['Người order'] !== picFull) {
        patch['Người order'] = picFull;
      }
      if (ordDate && !finalOrder['Ngày order']) {
        patch['Ngày order'] = ordDate;
      }

      const curText = String(finalOrder['Text nội dung'] || '').trim();
      const curIsOldMeta =
        curText.startsWith('Sheet Content:') ||
        (finalTeam === 'design' && curText.startsWith('Thumbnail:'));
      if (realTextContent && (curIsOldMeta || !curText || (finalOrder._status === 'Chưa bắt đầu' && curText !== realTextContent))) {
        patch['Text nội dung'] = realTextContent;
      } else if (!realTextContent && curIsOldMeta) {
        patch['Text nội dung'] = '';
        if (finalTeam === 'design' && String(finalOrder.Reference || '').includes(KB_QUAY_SHEET_ID)) {
          patch.Reference = '';
          patch['Text title'] = cleanTitle;
        }
      }

      if (finalTeam === 'design') {
        if (realTextTitle && !finalOrder['Text title']) patch['Text title'] = realTextTitle;
        if (realRefImages && !finalOrder['Ref hình ảnh']) patch['Ref hình ảnh'] = realRefImages;
        if (contextNote && (!finalOrder.Note || finalOrder.Note === sr.occasion)) patch.Note = contextNote;
      }

      if (bestBriefUrl) {
        const briefCol = finalTeam === 'design' ? 'Reference' : 'KB order (Gửi link)';
        const curBrief = String(finalOrder[briefCol] || '').trim();
        if (!/^https?:\/\//i.test(curBrief)) {
          patch[briefCol] = bestBriefUrl;
        }
      } else if (finalTeam === 'media') {
        const curKb = String(finalOrder['KB order (Gửi link)'] || '').trim();
        if (curKb.startsWith('Sheet Content:')) patch['KB order (Gửi link)'] = '';
      }

      if (!finalOrder['Task nguồn'] || (isSyntheticRowId && /^ROW-\d+$/i.test(String(finalOrder['Task nguồn'] || '')) && String(finalOrder['Task nguồn']).toUpperCase() !== cid)) {
        patch['Task nguồn'] = sr.contentId;
      }
      if (Object.keys(patch).length > 0) {
        finalOrder = updateOrder(finalTeam, finalOrder._id, patch, 'Sheet Content (cập nhật)');
        updatedOrders++;
      }

      // Kiểm tra chiều ngược lại (Luna -> Sheet): CHỈ trả ngược đúng ô Link Final M&D khi có Link nghiệm thu mới (không đụng các cột khác / ô bảo vệ của Content)
      const expectedU = lunaStatusToSheetStatusU(finalOrder._status);
      const lunaFinal = String(finalOrder['Link nghiệm thu'] || '').trim();
      const needPushBack = Boolean(lunaFinal && sr.finalLinkV.trim() !== lunaFinal);

      if (needPushBack) {
        enqueueOutbox({
          contentId: sr.contentId,
          orderId: finalOrder._id,
          title: finalOrder['Tiêu đề'] || cleanTitle,
          statusU: expectedU,
          finalLink: lunaFinal,
          actor: 'Luna Sync',
        });
        queuedWriteBacks++;
      }
    }

    const assigneeCol = finalTeam === 'design' ? 'Người nhận order' : 'Người dựng';
    const outboxNow = getOutboxMap();

    snapshotItems.push({
      sheetRow: sr.sheetRow,
      contentId: sr.contentId,
      channel: sr.channel,
      airDate: sr.airDate,
      weekAir: sr.weekAir,
      pillar: sr.pillar,
      format: sr.format,
      platform: sr.platform,
      pic: normalizeRequesterName(picFull || sr.pic),
      title: cleanTitle,
      hasRealTitle,
      readyForMd: true,
      missingReason: '',
      textContent: String(finalOrder['Text nội dung'] || realTextContent || '').trim(),
      refLink: String(finalOrder.Reference || bestBriefUrl || '').trim(),
      refImages: String(finalOrder['Ref hình ảnh'] || realRefImages || '').trim(),
      progressM: sr.progressM,
      briefUrl: bestBriefUrl,
      orderDate: ordDate || String(finalOrder['Ngày order'] || '').trim(),
      deadline: dl || sr.deadlineT,
      team: finalTeam,
      orderId: finalOrder._id,
      assignee: finalOrder[assigneeCol] || '',
      lunaStatus: finalOrder._status,
      lunaFinalLink: finalOrder['Link nghiệm thu'] || '',
      orderCodeQ: sr.orderCodeQ,
      sheetStatusU: sr.statusU,
      sheetFinalV: sr.finalLinkV,
      lateWarnW: sr.lateWarnW,
      writeBackPending: Boolean(outboxNow[cid]),
    });
  }

  // Dọn các bản ghi outbox cũ không có Link Final hoặc ROW-<số dòng cũ> không còn nằm trong danh sách dòng sống trên Sheet
  const liveRowIds = new Set(needMdRows.map((r) => String(r.contentId || '').toUpperCase()));
  const curOutbox = getOutboxMap();
  let prunedOutbox = false;
  for (const k of Object.keys(curOutbox)) {
    const item = curOutbox[k];
    if (!String(item?.finalLink || '').trim() || (/^ROW-\d+$/i.test(k) && !liveRowIds.has(k.toUpperCase()))) {
      delete curOutbox[k];
      prunedOutbox = true;
    }
  }
  if (prunedOutbox) saveOutboxMap(curOutbox);

  const flushRes = await flushContentSheetOutbox(actor);
  const outboxAfter = getOutboxMap();
  for (const it of snapshotItems) {
    it.writeBackPending = Boolean(outboxAfter[it.contentId.toUpperCase()]);
  }

  const readyCount = snapshotItems.filter((x) => x.readyForMd !== false && x.orderId).length;
  const syncedAt = vnStamp();
  const summary = `Đồng bộ ${needMdRows.length} task Content: ${readyCount} bài đủ ND đã đẩy sang M&D · ${heldIncomplete} bài chờ Content bổ sung ND${
    createdDesign || createdMedia ? ` (tạo mới ${createdDesign} Thiết kế + ${createdMedia} Media)` : ''
  }${withdrawnPlaceholders ? ` (thu gọn ${withdrawnPlaceholders} bài trống khỏi M&D)` : ''}${
    flushRes.sent ? ` · đã trả ${flushRes.sent} cập nhật về Sheet` : ''
  }`;

  saveContentSheetConfig({
    lastSyncAt: syncedAt,
    lastSyncSummary: summary,
    lastError: flushRes.error || '',
  });

  const snapshot = {
    syncedAt,
    source: pulled.source,
    sheetTitle: pulled.sheetTitle,
    totalPlanRows: allSheetRows.length,
    totalNeedMd: needMdRows.length,
    createdDesign,
    createdMedia,
    updatedOrders,
    queuedWriteBacks,
    writeBackResult: flushRes,
    items: snapshotItems,
  };
  writeJsonAtomic(SNAPSHOT_FILE, snapshot);

  return {
    ok: true,
    syncedAt,
    summary,
    ...snapshot,
  };
}

export function getContentSheetStatus() {
  const cfg = getContentSheetConfig();
  const snap = readJson(SNAPSHOT_FILE, {
    syncedAt: cfg.lastSyncAt || '',
    totalPlanRows: 0,
    totalNeedMd: 0,
    items: [],
  });
  const outbox = getOutboxItems();
  return {
    ok: true,
    config: {
      ...cfg,
      hasWebhook: Boolean(cfg.webhookUrl && /^https:\/\/script\.google\.com\//i.test(cfg.webhookUrl)),
    },
    pendingWriteBacks: outbox.length,
    snapshot: snap,
  };
}

let periodicTimer = null;

export function startContentSheetAutoSync() {
  // Đăng ký listener để ngay khi Thiết kế / Media sửa trạng thái hoặc dán Link nghiệm thu trong Order Hub -> bắn về Sheet ngay!
  registerOrderUpdateListener((tableKey, afterRow, actor) => {
    if (tableKey === 'design' || tableKey === 'media') {
      pushOrderHandoffToContentSheet(tableKey, afterRow, actor).catch(() => {});
    }
  });

  const scheduleNext = () => {
    clearInterval(periodicTimer);
    const cfg = getContentSheetConfig();
    const ms = Math.max(60000, (Number(cfg.intervalMinutes) || 2) * 60 * 1000);
    periodicTimer = setInterval(() => {
      const latest = getContentSheetConfig();
      if (!latest.enabled) return;
      syncContentSheetNow({ actor: 'Luna Định kỳ' }).catch((err) => {
        console.warn('[ContentSheetSync] Periodic error:', err.message);
      });
    }, ms);
  };

  scheduleNext();

  // Chạy đồng bộ lần đầu ngay sau khi server khởi động 2.5s
  setTimeout(() => {
    const cfg = getContentSheetConfig();
    if (cfg.enabled) {
      syncContentSheetNow({ actor: 'Luna Khởi động' })
        .then((r) => console.log(`  📗 [Sheet Content] ${r.summary}`))
        .catch((err) => console.warn('  ⚠️ [Sheet Content] Lỗi đồng bộ đầu:', err.message));
    }
  }, 2500);
}
