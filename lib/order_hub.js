// Order Hub — app con của Luna thay thế Lark Base (Task Management: Thiết kế + Media).
// Nguồn dữ liệu = đúng 2 file CSV mà mọi báo cáo / công cụ giọng nói của Luna đang đọc
// (data/lark_design.csv, data/lark_media.csv) => mọi báo cáo cũ tiếp tục chạy, không cần sửa.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scheduleCloudStateBackup } from './cloud_state.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const META_FILE = path.join(DATA_DIR, 'order_hub_meta.json');
const OVERLAY_FILE = path.join(DATA_DIR, 'order_hub_overlay.json');
const LOG_FILE = path.join(DATA_DIR, 'order_hub_log.json');
const REF_IMG_FILE = path.join(DATA_DIR, 'order_ref_images.json');
const BACKUP_DIR = path.join(DATA_DIR, 'backups', 'order_hub');

const orderUpdateListeners = [];
export function registerOrderUpdateListener(fn) {
  if (typeof fn === 'function') orderUpdateListeners.push(fn);
}

export const STATUSES = ['Chưa bắt đầu', 'Đang tiến hành', 'Chờ duyệt', 'Xong'];

const KNOWN_STAFF_MEMBERS = [
  'Minh - Content Leader',
  'Lê Hiếu - Thiết Kế',
  'Hương Ly Designer Looran',
  'Hiếu - Media',
  'Khuất Thành Ánh - Media',
  'Bùi Thảo Ngọc - TTS Content',
  'Đặng Tiến Dũng - Content Creator',
  'Trang - Content Creator',
  'Đặng Tâm Đoan - Content Marketing VJ',
  'Nguyễn Thị Hằng Nga - Vận hành sàn',
  'Đỗ Thị Huyền - VHS',
  'Diệu Linh - Booking',
];

// Đồng bộ tên Người order theo đúng chuẩn PIC ngắn gọn trên Google Sheet của team Content (Ngọc, Dũng, Trang, Minh...)
export function normalizeRequesterName(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  const k = stripDiacritics(s).replace(/\s+/g, ' ').trim();
  if (/\bbui thao ngoc\b|^ngoc(\s*-|$)/.test(k)) return 'Ngọc';
  if (/\bdang tien dung\b|^dung(\s*-|$)/.test(k)) return 'Dũng';
  if (/^trang(\s*-|$)|\btrang - content/.test(k)) return 'Trang';
  if (/^minh(\s*-|$)|\bminh - content/.test(k)) return 'Minh';
  if (/\bdang tam doan\b|^tam doan(\s*-|$)/.test(k)) return 'Tâm Đoan';
  if (/\bhang nga\b/.test(k)) return 'Hằng Nga';
  if (/\bdo thi huyen\b|^huyen(\s*-|$)/.test(k)) return 'Huyền';
  if (/\bdieu linh\b/.test(k)) return 'Diệu Linh';
  if (/\ble hieu\b/.test(k)) return 'Lê Hiếu';
  if (/\bhuong ly\b/.test(k)) return 'Hương Ly';
  return s.split(' - ')[0].trim() || s;
}

export const TABLES = {
  design: {
    key: 'design',
    label: 'Thiết kế',
    file: 'lark_design.csv',
    idCol: 'Design ID',
    prefix: 'DS',
    statusCol: 'Tình trạng',
    assigneeCol: 'Người nhận order',
    requesterCol: 'Người order',
    deadlineCol: 'Deadline',
    titleCol: 'Tiêu đề',
    headers: [
      'Design ID', 'Tiêu đề', 'Loại nội dung', 'Nền tảng', 'Kích thước', 'Text title', 'Text nội dung',
      'Số lượng file', 'Reference', 'Ref hình ảnh', 'Note', 'Ngày order', 'Người order', 'Người nhận order',
      'Tình trạng', 'Deadline', 'Link nghiệm thu', 'Check đẩy final', 'Người tạo', 'Task nguồn',
      'Khóa tiêu đề', 'Các mục mẹ',
    ],
    personCols: ['Người order', 'Người nhận order'],
    readonlyCols: ['Design ID', 'Khóa tiêu đề'],
    defaults: { 'Tình trạng': 'Chưa bắt đầu' },
  },
  media: {
    key: 'media',
    label: 'Media',
    file: 'lark_media.csv',
    idCol: 'Media ID',
    prefix: 'MD',
    statusCol: 'Trạng thái dựng',
    assigneeCol: 'Người dựng',
    requesterCol: 'Người order',
    deadlineCol: 'Deadline',
    titleCol: 'Tiêu đề',
    headers: [
      'Media ID', 'Tiêu đề', 'Loại nội dung', 'Text nội dung', 'KB order (Gửi link)', 'Reference', 'Ref hình ảnh',
      'Ngày order', 'Ngày quay', 'Người quay', 'Trạng thái quay', 'Người dựng', 'Người order', 'Deadline', 'Trạng thái dựng',
      'Link nghiệm thu', 'Check đẩy final', 'Người tạo', 'Task nguồn', 'Khóa tiêu đề',
    ],
    personCols: ['Người quay', 'Người dựng', 'Người order'],
    readonlyCols: ['Media ID', 'Khóa tiêu đề'],
    defaults: { 'Trạng thái quay': 'Chưa bắt đầu', 'Trạng thái dựng': 'Chưa bắt đầu' },
  },
  // Phiếu order của team Content: điền 1 lần -> tự đẩy sang Thiết kế và/hoặc Media (thay "Base Assistant" của Lark)
  content: {
    key: 'content',
    label: 'Content',
    file: 'order_hub_content.csv',
    idCol: 'Content ID',
    prefix: 'CT',
    statusCol: '',
    assigneeCol: '',
    requesterCol: 'Người order',
    deadlineCol: '',
    titleCol: 'Tiêu đề',
    headers: [
      'Content ID', 'Tiêu đề', 'Nội dung', 'Người order', 'Loại nội dung', 'Nền tảng', 'Kênh đăng tải', 'Pillar', 'P. Ngày air',
      'VJ PIC', 'Ngày trả demo', 'Link demo', 'Caption', 'Duyệt đăng', 'R. Ngày air', 'R. Link air', 'Note',
      'Cần thiết kế', 'Loại thiết kế', 'Kích thước', 'Text title', 'Text nội dung', 'Reference', 'Ref hình ảnh',
      'Người nhận thiết kế', 'Deadline thiết kế',
      'Cần media', 'Loại media', 'KB order (Gửi link)', 'Người dựng', 'Deadline media',
      'Sàn (order)', 'Người order (sàn)', 'Sản phẩm (order)', 'Link tham khảo (order)', 'Nhóm công việc',
      'Design IDs', 'Media IDs', 'Ngày order', 'Người tạo', 'Khóa tiêu đề',
    ],
    personCols: ['Người order', 'Người nhận thiết kế', 'Người dựng'],
    readonlyCols: ['Content ID', 'Khóa tiêu đề', 'Design IDs', 'Media IDs'],
    defaults: {},
  },
};

// ───────────────────────── helpers ─────────────────────────
function tableOf(key) {
  const t = TABLES[String(key || '').toLowerCase()];
  if (!t) throw new Error('Bảng order không hợp lệ (chỉ có "design" hoặc "media").');
  return t;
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

function vnNow() {
  const parts = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(new Date());
  const m = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return { date: `${m.day}/${m.month}/${m.year}`, stamp: `${m.day}/${m.month}/${m.year} · ${m.hour}:${m.minute}`, ymd: `${m.year}${m.month}${m.day}` };
}

export function stripDiacritics(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

function parseCsv(rawText) {
  const text = String(rawText || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\r') { /* skip */ }
    else if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else field += ch;
  }
  if (field.length > 0 || row.length > 0) { row.push(field); rows.push(row); }
  if (!rows.length) return { headers: [], records: [] };
  const headers = rows[0].map((h) => h.trim());
  const records = [];
  for (let r = 1; r < rows.length; r++) {
    const vals = rows[r];
    if (vals.every((v) => !String(v || '').trim())) continue;
    const obj = {};
    headers.forEach((h, c) => { obj[h] = String(vals[c] ?? '').trim(); });
    records.push(obj);
  }
  return { headers, records };
}

function csvCell(v) {
  const s = String(v ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function stringifyCsv(headers, records) {
  const lines = [headers.map(csvCell).join(',')];
  for (const rec of records) lines.push(headers.map((h) => csvCell(rec[h])).join(','));
  return `${lines.join('\r\n')}\r\n`;
}

function readTable(t) {
  const file = path.join(DATA_DIR, t.file);
  if (!fs.existsSync(file)) return { headers: [...t.headers], records: [] };
  const parsed = parseCsv(fs.readFileSync(file, 'utf8'));
  const headers = parsed.headers.length ? parsed.headers : [...t.headers];
  for (const h of t.headers) if (!headers.includes(h)) headers.push(h);
  return { headers, records: parsed.records };
}

function ensureDailyBackup(t) {
  try {
    const src = path.join(DATA_DIR, t.file);
    if (!fs.existsSync(src)) return;
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
    const dst = path.join(BACKUP_DIR, `${t.key}-${vnNow().ymd}.csv`);
    if (!fs.existsSync(dst)) fs.copyFileSync(src, dst);
    const old = fs.readdirSync(BACKUP_DIR).filter((f) => f.endsWith('.csv')).sort();
    while (old.length > 60) fs.unlinkSync(path.join(BACKUP_DIR, old.shift()));
  } catch {
    // backup is best-effort
  }
}

function writeTable(t, headers, records) {
  ensureDailyBackup(t);
  const file = path.join(DATA_DIR, t.file);
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, stringifyCsv(headers, records), 'utf8');
  fs.renameSync(tmp, file);
  scheduleCloudStateBackup(`table:${t.key}`);
}

function titleKey(title) {
  return String(title || '').toLowerCase().replace(/\s+/g, '');
}

export function normalizeDeadline(input) {
  const raw = String(input ?? '').trim();
  if (!raw) return '';
  let m = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  let d;
  let mo;
  let y;
  if (m) { y = +m[1]; mo = +m[2]; d = +m[3]; }
  else {
    m = raw.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
    if (!m) throw new Error(`Deadline "${raw}" không hợp lệ — dùng dạng ngày/tháng/năm, ví dụ 05/01/2027.`);
    d = +m[1]; mo = +m[2]; y = +m[3];
  }
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) {
    throw new Error(`Deadline "${raw}" không phải ngày có thật.`);
  }
  return `${String(d).padStart(2, '0')}/${String(mo).padStart(2, '0')}/${y}`;
}

export function normalizeStatus(input) {
  const s = stripDiacritics(input).trim();
  if (!s) return '';
  if (/(cho duyet|gui duyet|nop duyet|can duyet|review)/.test(s)) return 'Chờ duyệt';
  if (/(chua bat dau|chua lam|todo|to do)/.test(s)) return 'Chưa bắt đầu';
  if (/(chua xong|dang |nhan viec|bat dau lam|in progress)/.test(s)) return 'Đang tiến hành';
  if (/(xong|hoan thanh|hoan tat|done|duyet|nghiem thu)/.test(s)) return 'Xong';
  return '';
}

// ───────────────────────── meta / overlay / log ─────────────────────────
function getMetaRaw() {
  return readJson(META_FILE, { larkRetired: true, retiredAt: '26/12/2026' });
}

export function isLarkRetired() {
  const m = getMetaRaw();
  return m.larkRetired !== false;
}

export function setLarkRetired(flag = true) {
  const meta = getMetaRaw();
  meta.larkRetired = Boolean(flag);
  meta.retiredAt = meta.larkRetired ? (meta.retiredAt || vnNow().stamp) : '';
  writeJsonAtomic(META_FILE, meta);
  scheduleCloudStateBackup('meta:lark-retired');
  return meta;
}

function getOverlay() {
  const o = readJson(OVERLAY_FILE, {});
  for (const k of Object.keys(TABLES)) {
    o[k] = o[k] || { rows: {}, deleted: [] };
    o[k].rows = o[k].rows || {};
    o[k].deleted = o[k].deleted || [];
  }
  return o;
}

function saveOverlay(o) {
  writeJsonAtomic(OVERLAY_FILE, o);
}

function appendLog(entry) {
  const log = readJson(LOG_FILE, []);
  log.push({ ts: new Date().toISOString(), at: vnNow().stamp, ...entry });
  while (log.length > 5000) log.shift();
  writeJsonAtomic(LOG_FILE, log);
  scheduleCloudStateBackup('log');
}

// Gọi sau mỗi lần đồng bộ Lark (giai đoạn chuyển tiếp): giữ nguyên mọi order đã tạo/sửa trong Order Hub.
export function applyOrderHubOverlay() {
  const overlay = getOverlay();
  let touched = 0;
  for (const t of Object.values(TABLES)) {
    if (t.noOverlay) continue;
    const ov = overlay[t.key];
    if (!Object.keys(ov.rows).length && !ov.deleted.length) continue;
    const { headers, records } = readTable(t);
    const byId = new Map(records.map((r, i) => [r[t.idCol], i]));
    const additions = [];
    for (const [id, row] of Object.entries(ov.rows)) {
      if (byId.has(id)) records[byId.get(id)] = { ...records[byId.get(id)], ...row };
      else additions.push(row);
      touched++;
    }
    const delSet = new Set(ov.deleted);
    const final = [...additions, ...records].filter((r) => !delSet.has(r[t.idCol]));
    writeTable(t, headers, final);
  }
  return touched;
}

// Kiểm tra order đã có đủ nội dung (Tiêu đề thật + Text nội dung / Link Brief / Ảnh Ref) để hiển thị bên giao việc Thiết kế & Media chưa
export function isOrderContentReady(tableKey, r = {}) {
  const title = String(r['Tiêu đề'] || '').trim();
  if (!title || /^\[[A-Z]{2,6}-\d{4}-\d{1,4}\]/i.test(title)) return false;
  const st = String(r._status || r['Tình trạng'] || r['Trạng thái dựng'] || 'Chưa bắt đầu').trim();
  if (st !== 'Chưa bắt đầu' || Boolean(String(r['Link nghiệm thu'] || '').trim())) return true;
  const hasText = Boolean(String(r['Text nội dung'] || '').trim());
  const textTitle = String(r['Text title'] || '').trim();
  const hasDiffTextTitle = tableKey === 'design' && Boolean(textTitle) && textTitle.toLowerCase() !== title.toLowerCase();
  const hasRefOrKb = Boolean(
    String(r.Reference || '').trim() ||
    String(r['Ref hình ảnh'] || '').trim() ||
    String(r['KB order (Gửi link)'] || '').trim()
  );
  return hasText || hasDiffTextTitle || hasRefOrKb;
}

function inferFallbackOrderDate(t, r, logDateMap) {
  const existing = String(r['Ngày order'] || '').trim();
  if (existing) return existing;
  const id = String(r[t.idCol] || '').toUpperCase();
  if (logDateMap && logDateMap.has(id)) return logDateMap.get(id);
  // Suy luận cho các mã KB cũ từ tên bài (VD: KB5_2312 -> 23/12/2026, KB8_1812 -> 18/12/2026)
  const titleMatch = String(r['Tiêu đề'] || '').match(/(?:_|-|\s)(\d{2})(1[0-2]|0[1-9])(?:\b|$)/);
  if (titleMatch) {
    return `${titleMatch[1]}/${titleMatch[2]}/2026`;
  }
  return '';
}

function getCreatedDateMapFromLog() {
  const map = new Map();
  const log = readJson(LOG_FILE, []);
  for (const e of log) {
    if (e && e.action === 'create' && e.id && e.at) {
      const d = String(e.at).split(' ')[0].trim();
      if (/^\d{2}\/\d{2}\/\d{4}$/.test(d)) map.set(String(e.id).toUpperCase(), d);
    }
  }
  return map;
}

// ───────────────────────── queries ─────────────────────────
function enrich(t, r, logDateMap = null) {
  const reqCol = t.requesterCol;
  const normReq = reqCol && r[reqCol] ? normalizeRequesterName(r[reqCol]) : r[reqCol] || '';
  const orderDate = inferFallbackOrderDate(t, r, logDateMap);
  return {
    ...r,
    ...(orderDate && !r['Ngày order'] ? { 'Ngày order': orderDate } : {}),
    ...(reqCol ? { [reqCol]: normReq } : {}),
    _id: r[t.idCol],
    _status: r[t.statusCol] || 'Chưa bắt đầu',
    _ready: isOrderContentReady(t.key, r),
  };
}

const splitIds = (s) => String(s || '').split(/[,\s]+/).map((x) => x.trim().toUpperCase()).filter(Boolean);
const dlTs = (s) => {
  const m = String(s || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  return m ? new Date(+m[3], +m[2] - 1, +m[1]).getTime() : Infinity;
};

// Phiếu Content + tiến độ thật của các order Thiết kế / Media đã được đẩy đi
function enrichContent(r, designMap, mediaMap, srcIdx) {
  const links = [];
  const byCt = srcIdx?.get(r['Content ID']) || { design: [], media: [] };
  for (const [kind, col, map, tbl] of [['design', 'Design IDs', designMap, TABLES.design], ['media', 'Media IDs', mediaMap, TABLES.media]]) {
    const ids = [...new Set([...splitIds(r[col]), ...byCt[kind]])];
    for (const id of ids) {
      const o = map.get(id);
      links.push({
        id, table: kind, missing: !o,
        title: o ? o['Tiêu đề'] : '(đã bị xóa)',
        status: o ? (o[tbl.statusCol] || 'Chưa bắt đầu') : 'Đã xóa',
        assignee: o ? o[tbl.assigneeCol] || '' : '',
        deadline: o ? o.Deadline || '' : '',
      });
    }
  }
  const live = links.filter((l) => !l.missing);
  const done = live.filter((l) => l.status === 'Xong').length;
  let status = 'Chưa có order';
  if (live.length) {
    status = done === live.length ? 'Xong' : live.some((l) => l.status !== 'Chưa bắt đầu') ? 'Đang triển khai' : 'Chưa bắt đầu';
  }
  const pool = (done === live.length ? live : live.filter((l) => l.status !== 'Xong')).filter((l) => l.deadline);
  pool.sort((a, b) => (done === live.length ? dlTs(b.deadline) - dlTs(a.deadline) : dlTs(a.deadline) - dlTs(b.deadline)));
  return {
    ...r, _id: r['Content ID'], _status: status, _links: links, _done: done, _total: live.length,
    Deadline: pool[0]?.deadline || '',
  };
}

function contentContext() {
  const mk = (t) => new Map(readTable(t).records.map((x) => [x[t.idCol], x]));
  const designMap = mk(TABLES.design);
  const mediaMap = mk(TABLES.media);
  // Đảo ngược theo cột "Task nguồn" để phiếu Content luôn thấy đủ order dù cột liên kết bị thiếu
  const srcIdx = new Map();
  for (const [kind, map] of [['design', designMap], ['media', mediaMap]]) {
    for (const [id, o] of map) {
      const m = String(o['Task nguồn'] || '').trim().toUpperCase().match(/^CT\d+$/);
      if (!m) continue;
      if (!srcIdx.has(m[0])) srcIdx.set(m[0], { design: [], media: [] });
      srcIdx.get(m[0])[kind].push(id);
    }
  }
  return { designMap, mediaMap, srcIdx };
}

export function listOrders(tableKey) {
  const t = tableOf(tableKey);
  const { records } = readTable(t);
  if (t.key === 'content') {
    const { designMap, mediaMap, srcIdx } = contentContext();
    return records.map((r) => enrichContent(r, designMap, mediaMap, srcIdx));
  }
  const logDateMap = getCreatedDateMapFromLog();
  return records.map((r) => enrich(t, r, logDateMap));
}

export function getOrder(tableKey, id) {
  const t = tableOf(tableKey);
  const row = readTable(t).records.find((r) => r[t.idCol] === String(id).toUpperCase());
  if (!row) return null;
  if (t.key === 'content') {
    const { designMap, mediaMap, srcIdx } = contentContext();
    return enrichContent(row, designMap, mediaMap, srcIdx);
  }
  return enrich(t, row, getCreatedDateMapFromLog());
}

export function inferTableFromId(id) {
  const s = String(id || '').toUpperCase();
  if (/^DS\d+$/.test(s)) return 'design';
  if (/^MD\d+$/.test(s)) return 'media';
  return null;
}

export function getHubMeta() {
  const members = new Set(KNOWN_STAFF_MEMBERS);
  const types = new Set(['Hình ảnh', 'Motion', 'Video', 'PDF', 'In ấn', 'Khác']);
  const platforms = new Set(['Facebook', 'TikTok', 'Instagram', 'Tài liệu', 'Bao bì']);
  const counts = {};
  for (const t of Object.values(TABLES)) {
    const { records } = readTable(t);
    counts[t.key] = t.key === 'content' ? records.length : records.filter((r) => isOrderContentReady(t.key, r)).length;
    for (const r of records) {
      for (const c of t.personCols) {
        if (c === t.requesterCol) continue; // Người order dùng chuẩn tên ngắn đồng bộ Sheet Content
        if (r[c]) members.add(r[c]);
      }
      String(r['Loại nội dung'] || '').split(',').map((x) => x.trim()).filter(Boolean).forEach((x) => types.add(x));
      String(r['Nền tảng'] || '').split(',').map((x) => x.trim()).filter(Boolean).forEach((x) => platforms.add(x));
    }
  }
  const meta = getMetaRaw();
  return {
    members: [...members].sort((a, b) => a.localeCompare(b, 'vi')),
    types: [...types],
    platforms: [...platforms],
    statuses: STATUSES,
    counts,
    larkRetired: Boolean(meta.larkRetired),
    retiredAt: meta.retiredAt || '',
    tables: Object.fromEntries(
      Object.values(TABLES).map((t) => [
        t.key,
        {
          label: t.label, headers: t.headers, idCol: t.idCol, statusCol: t.statusCol,
          assigneeCol: t.assigneeCol, requesterCol: t.requesterCol, prefix: t.prefix,
          readonlyCols: t.readonlyCols,
        },
      ])
    ),
  };
}

export function matchMember(name) {
  const q = stripDiacritics(name).trim();
  if (!q) return '';
  const members = getHubMeta().members;
  const exact = members.find((m) => stripDiacritics(m) === q);
  if (exact) return exact;
  const hits = members.filter((m) => stripDiacritics(m).includes(q));
  return hits.length === 1 ? hits[0] : hits.length > 1 ? hits[0] : String(name).trim();
}

function nextId(t, records, overlay) {
  const re = new RegExp(`^${t.prefix}(\\d+)$`);
  let max = 0;
  if (t.key === 'content') {
    // Tiếp nối số CT đã dùng trong Lark (cột "Task nguồn" của Thiết kế / Media)
    for (const o of [TABLES.design, TABLES.media]) {
      for (const x of readTable(o).records) {
        const m = String(x['Task nguồn'] || '').match(/^CT(\d+)/i);
        if (m) max = Math.max(max, +m[1]);
      }
    }
  }
  for (const r of records) {
    const m = String(r[t.idCol] || '').match(re);
    if (m) max = Math.max(max, +m[1]);
  }
  for (const id of [...Object.keys(overlay[t.key]?.rows || {}), ...(overlay[t.key]?.deleted || [])]) {
    const m = String(id).match(re);
    if (m) max = Math.max(max, +m[1]);
  }
  return `${t.prefix}${max + 1}`;
}

function cleanFields(t, fields) {
  const out = {};
  for (const [k, v] of Object.entries(fields || {})) {
    if (!t.headers.includes(k) || t.readonlyCols.includes(k)) continue;
    out[k] = Array.isArray(v) ? v.join(', ') : String(v ?? '').trim();
  }
  if (t.requesterCol && out[t.requesterCol]) {
    out[t.requesterCol] = normalizeRequesterName(out[t.requesterCol]);
  }
  for (const k of Object.keys(out)) {
    if (/^Deadline/.test(k)) out[k] = normalizeDeadline(out[k]);
    else if (k === 'Ngày order' && out[k]) {
      try { out[k] = normalizeDeadline(out[k]); } catch { /* keep custom text if non-standard */ }
    }
  }
  for (const sc of ['Tình trạng', 'Trạng thái dựng', 'Trạng thái quay']) {
    if (sc in out) {
      const norm = normalizeStatus(out[sc]);
      if (!norm) throw new Error(`Trạng thái "${out[sc]}" không hợp lệ. Chọn: ${STATUSES.join(' / ')}.`);
      out[sc] = norm;
    }
  }
  return out;
}

// ───────────────────────── mutations ─────────────────────────
export function createOrder(tableKey, fields, actor = '') {
  const t = tableOf(tableKey);
  const clean = cleanFields(t, fields);
  if (!clean[t.titleCol]) throw new Error('Cần nhập Tiêu đề cho order.');
  const { headers, records } = readTable(t);
  const overlay = getOverlay();
  const id = nextId(t, records, overlay);
  const row = {};
  for (const h of headers) row[h] = '';
  Object.assign(row, t.defaults, clean);
  row[t.idCol] = id;
  row['Khóa tiêu đề'] = titleKey(row[t.titleCol]);
  if (!row['Ngày order']) row['Ngày order'] = vnNow().date;
  if (!row['Người tạo']) row['Người tạo'] = actor || 'Order Hub';
  if (!row[t.requesterCol] && actor) row[t.requesterCol] = normalizeRequesterName(actor);
  records.unshift(row);
  writeTable(t, headers, records);
  overlay[t.key].rows[id] = row;
  saveOverlay(overlay);
  appendLog({ table: t.key, id, actor, action: 'create', detail: `Tạo order "${row[t.titleCol]}"` });
  return enrich(t, row);
}

export function updateOrder(tableKey, id, fields, actor = '') {
  const t = tableOf(tableKey);
  const key = String(id || '').toUpperCase();
  const clean = cleanFields(t, fields);
  if (t.titleCol in clean && !clean[t.titleCol]) throw new Error('Tiêu đề không được để trống.');
  const { headers, records } = readTable(t);
  const idx = records.findIndex((r) => r[t.idCol] === key);
  if (idx < 0) throw new Error(`Không tìm thấy order ${key}.`);
  const before = records[idx];
  const changes = [];
  const after = { ...before };
  for (const [k, v] of Object.entries(clean)) {
    if ((before[k] || '') !== v) {
      changes.push(`${k}: ${before[k] || '—'} → ${v || '—'}`);
      after[k] = v;
    }
  }
  if (!changes.length) return enrich(t, before);
  if (t.titleCol in clean) after['Khóa tiêu đề'] = titleKey(after[t.titleCol]);
  records[idx] = after;
  writeTable(t, headers, records);
  const overlay = getOverlay();
  overlay[t.key].rows[key] = after;
  overlay[t.key].deleted = overlay[t.key].deleted.filter((x) => x !== key);
  saveOverlay(overlay);
  appendLog({ table: t.key, id: key, actor, action: 'update', detail: changes.join(' | ') });
  const enrichedAfter = enrich(t, after);
  for (const fn of orderUpdateListeners) {
    try {
      fn(t.key, enrichedAfter, actor);
    } catch {
      // ignore listener errors
    }
  }
  return enrichedAfter;
}

export function deleteOrder(tableKey, id, actor = '') {
  const t = tableOf(tableKey);
  const key = String(id || '').toUpperCase();
  const { headers, records } = readTable(t);
  const idx = records.findIndex((r) => r[t.idCol] === key);
  if (idx < 0) throw new Error(`Không tìm thấy order ${key}.`);
  const [gone] = records.splice(idx, 1);
  writeTable(t, headers, records);
  const overlay = getOverlay();
  delete overlay[t.key].rows[key];
  if (!overlay[t.key].deleted.includes(key)) overlay[t.key].deleted.push(key);
  saveOverlay(overlay);
  appendLog({ table: t.key, id: key, actor, action: 'delete', detail: `Xóa order "${gone[t.titleCol]}"` });
  return { id: key };
}

export function addComment(tableKey, id, text, actor = '') {
  const t = tableOf(tableKey);
  const key = String(id || '').toUpperCase();
  const msg = String(text || '').trim().slice(0, 2000);
  if (!msg) throw new Error('Nội dung bình luận trống.');
  if (!getOrder(t.key, key)) throw new Error(`Không tìm thấy order ${key}.`);
  appendLog({ table: t.key, id: key, actor, action: 'comment', detail: msg });
  return { ok: true };
}

export function getOrderLog(tableKey, id) {
  const t = tableOf(tableKey);
  const key = String(id || '').toUpperCase();
  return readJson(LOG_FILE, []).filter((e) => e.table === t.key && e.id === key).slice(-200).reverse();
}

export function getRecentActivity(limit = 40) {
  return readJson(LOG_FILE, []).slice(-limit).reverse();
}

export function exportCsv(tableKey) {
  const t = tableOf(tableKey);
  const { headers, records } = readTable(t);
  return `\uFEFF${stringifyCsv(headers, records)}`;
}

// ───────────────────────── Content → Thiết kế / Media (tự động đẩy order) ─────────────────────────
const CONTENT_TO_DESIGN = {
  'Tiêu đề': 'Tiêu đề', 'Người order': 'Người order', 'Nền tảng': 'Nền tảng', 'Loại thiết kế': 'Loại nội dung',
  'Kích thước': 'Kích thước', 'Text title': 'Text title', 'Text nội dung': 'Text nội dung', Reference: 'Reference',
  'Ref hình ảnh': 'Ref hình ảnh', 'Ngày order': 'Ngày order', Note: 'Note', 'Người nhận thiết kế': 'Người nhận order', 'Deadline thiết kế': 'Deadline',
};
const CONTENT_TO_MEDIA = {
  'Tiêu đề': 'Tiêu đề', 'Người order': 'Người order', 'Loại media': 'Loại nội dung',
  'KB order (Gửi link)': 'KB order (Gửi link)', Reference: 'Reference', 'Ref hình ảnh': 'Ref hình ảnh',
  'Ngày order': 'Ngày order', 'Người dựng': 'Người dựng', 'Deadline media': 'Deadline',
};
const isYes = (v) => /^(co|yes|true|1|x|on)$/.test(stripDiacritics(v).trim());

function mapContentFields(map, src, ctId, only) {
  const out = {};
  for (const [ck, ok] of Object.entries(map)) {
    if (only && !only.includes(ck)) continue;
    if (src[ck] !== undefined && (only || src[ck] !== '')) out[ok] = src[ck];
  }
  if (!only) {
    out['Task nguồn'] = ctId;
    if (map === CONTENT_TO_DESIGN) out['Các mục mẹ'] = ctId;
  }
  return out;
}

function appendId(row, col, id) {
  row[col] = [...splitIds(row[col]), id].join(', ');
}

// Ghi nhớ phiếu Content tạo/sửa trong Order Hub để đồng bộ Lark không ghi đè (null = đã xóa)
function touchContentOverlay(id, row) {
  const ov = getOverlay();
  if (row) {
    ov.content.rows[id] = row;
    ov.content.deleted = ov.content.deleted.filter((x) => x !== id);
  } else {
    delete ov.content.rows[id];
    if (!ov.content.deleted.includes(id)) ov.content.deleted.push(id);
  }
  saveOverlay(ov);
}

const yn = (v) => (v === 'true' ? 'Có' : v === 'false' ? 'Không' : '');

// Chuyển 1 dòng bảng Content của Lark (đã stringify) sang dòng Order Hub
function larkContentToRow(r, headers) {
  const row = {};
  for (const h of headers) row[h] = '';
  const ids = (s, p) => [...new Set(String(s || '').toUpperCase().match(new RegExp(`${p}\\d+`, 'g')) || [])];
  const dIds = ids(r['Order Design'], 'DS');
  const mIds = ids(r['Order Media'], 'MD');
  Object.assign(row, {
    'Content ID': String(r['Content ID'] || '').trim(),
    'Tiêu đề': r['Tiêu đề'], 'Nội dung': r['Nội dung'], 'Người order': r['Content PIC'],
    'Loại nội dung': r['Loại nội dung'], 'Nền tảng': r['Nền tảng'], 'Kênh đăng tải': r['Kênh đăng tải'], Pillar: r.Pillar,
    'P. Ngày air': r['P. Ngày air'], 'VJ PIC': r['VJ PIC'], 'Ngày trả demo': r['Ngày trả demo'], 'Link demo': r['Link demo'],
    Caption: r.Caption, 'Duyệt đăng': yn(r['Duyệt đăng']), 'R. Ngày air': r['R. Ngày air'], 'R. Link air': r['R. Link air'],
    Reference: r.Reference, 'Người dựng': r['Edit PIC'],
    'Sàn (order)': r['Sàn (order)'], 'Người order (sàn)': r['Người order (sàn)'], 'Sản phẩm (order)': r['Sản phẩm (order)'],
    'Link tham khảo (order)': r['Link tham khảo (order)'], 'Nhóm công việc': r['Nhóm công việc'],
    'Design IDs': dIds.join(', '), 'Media IDs': mIds.join(', '),
    'Cần thiết kế': dIds.length ? 'Có' : '', 'Cần media': mIds.length ? 'Có' : '',
    'Ngày order': r['Ngày điền'], 'Người tạo': 'Lark',
  });
  for (const k of Object.keys(row)) row[k] = String(row[k] ?? '').trim();
  row['Khóa tiêu đề'] = titleKey(row['Tiêu đề']);
  return row;
}

// Đồng bộ bảng Content của Lark -> Order Hub. Phiếu tạo riêng trong Order Hub (không có trên Lark) được giữ nguyên.
export function importLarkContent(larkRows) {
  const t = TABLES.content;
  const { headers, records } = readTable(t);
  const incoming = larkRows.filter((r) => /^CT\d+$/i.test(String(r['Content ID'] || '').trim())).map((r) => larkContentToRow(r, headers));
  const larkIds = new Set(incoming.map((r) => r['Content ID']));
  const hubOnly = records.filter((r) => !larkIds.has(r['Content ID']) && r['Người tạo'] !== 'Lark');
  const num = (r) => Number(String(r['Content ID']).replace(/\D/g, '')) || 0;
  const merged = [...hubOnly, ...incoming].sort((a, b) => num(b) - num(a));
  writeTable(t, headers, merged);
  applyOrderHubOverlay();
  appendLog({ table: 'content', id: '-', actor: 'Lark', action: 'sync', detail: `Đồng bộ bảng Content từ Lark: ${incoming.length} phiếu` });
  return { imported: incoming.length, hubOnly: hubOnly.length };
}

function requireDeadlines(c) {
  // Chỉ bắt buộc deadline cho nhánh CHƯA có order (phiếu import từ Lark đã có order sẵn thì bỏ qua)
  if (isYes(c['Cần thiết kế']) && !splitIds(c['Design IDs']).length && !c['Deadline thiết kế']) throw new Error('Content cần Thiết kế thì phải điền Deadline thiết kế.');
  if (isYes(c['Cần media']) && !splitIds(c['Media IDs']).length && !c['Deadline media']) throw new Error('Content cần Media thì phải điền Deadline media.');
}

export function createContent(fields, actor = '') {
  const t = TABLES.content;
  const clean = cleanFields(t, fields);
  if (!clean[t.titleCol]) throw new Error('Cần nhập Tiêu đề cho phiếu Content.');
  const needD = isYes(clean['Cần thiết kế']);
  const needM = isYes(clean['Cần media']);
  if (!needD && !needM) throw new Error('Chọn ít nhất 1 nơi cần đẩy order: Thiết kế hoặc Media.');
  clean['Cần thiết kế'] = needD ? 'Có' : '';
  clean['Cần media'] = needM ? 'Có' : '';
  requireDeadlines(clean);
  if (!clean['Người order'] && actor) clean['Người order'] = actor;

  const { headers, records } = readTable(t);
  const id = nextId(t, records, getOverlay());
  const row = {};
  for (const h of headers) row[h] = '';
  Object.assign(row, clean);
  row[t.idCol] = id;
  row['Khóa tiêu đề'] = titleKey(row[t.titleCol]);
  row['Ngày order'] = vnNow().date;
  row['Người tạo'] = actor || 'Content';

  const created = [];
  let design = null;
  let media = null;
  try {
    if (needD) {
      design = createOrder('design', mapContentFields(CONTENT_TO_DESIGN, { ...row, 'Text nội dung': row['Text nội dung'] || row['Nội dung'] || '' }, id), actor || 'Content');
      created.push(['design', design._id]);
      appendId(row, 'Design IDs', design._id);
    }
    if (needM) {
      media = createOrder('media', mapContentFields(CONTENT_TO_MEDIA, row, id), actor || 'Content');
      created.push(['media', media._id]);
      appendId(row, 'Media IDs', media._id);
    }
  } catch (err) {
    for (const [k, oid] of created) { try { deleteOrder(k, oid, actor); } catch { /* ignore */ } }
    throw err;
  }
  records.unshift(row);
  writeTable(t, headers, records);
  touchContentOverlay(id, row);
  appendLog({
    table: 'content', id, actor, action: 'create',
    detail: `Phiếu Content "${row[t.titleCol]}" → đẩy sang ${[design && `Thiết kế ${design._id}`, media && `Media ${media._id}`].filter(Boolean).join(' + ')}`,
  });
  return { content: getOrder('content', id), design, media };
}

export function updateContent(id, fields, actor = '') {
  const t = TABLES.content;
  const key = String(id || '').toUpperCase();
  const clean = cleanFields(t, fields);
  if (t.titleCol in clean && !clean[t.titleCol]) throw new Error('Tiêu đề không được để trống.');
  for (const k of ['Cần thiết kế', 'Cần media']) if (k in clean) clean[k] = isYes(clean[k]) ? 'Có' : '';
  const { headers, records } = readTable(t);
  const idx = records.findIndex((r) => r[t.idCol] === key);
  if (idx < 0) throw new Error(`Không tìm thấy phiếu Content ${key}.`);
  const before = records[idx];
  const after = { ...before };
  const changed = [];
  for (const [k, v] of Object.entries(clean)) {
    if ((before[k] || '') !== v) { after[k] = v; changed.push(k); }
  }
  const result = { propagated: [], skipped: [], created: [] };
  if (!changed.length) return { ...result, content: getOrder('content', key) };
  if (changed.includes(t.titleCol)) after['Khóa tiêu đề'] = titleKey(after[t.titleCol]);
  requireDeadlines(after);

  const dts = [['design', 'Design IDs', CONTENT_TO_DESIGN], ['media', 'Media IDs', CONTENT_TO_MEDIA]];
  // Đổi nội dung → cập nhật order liên kết, nhưng chỉ với order CHƯA BẮT ĐẦU (không phá việc đang làm)
  for (const [kind, col, map] of dts) {
    const patchKeys = changed.filter((k) => k in map);
    if (!patchKeys.length) continue;
    for (const oid of splitIds(after[col])) {
      const o = getOrder(kind, oid);
      if (!o) continue;
      if (o._status !== 'Chưa bắt đầu') { result.skipped.push(oid); continue; }
      updateOrder(kind, oid, mapContentFields(map, after, key, patchKeys), `${actor || 'Content'} (từ ${key})`);
      result.propagated.push(oid);
    }
  }
  // Bật thêm "Cần thiết kế/media" sau khi tạo → đẩy order mới ngay
  for (const [kind, col, map, flag] of [['design', 'Design IDs', CONTENT_TO_DESIGN, 'Cần thiết kế'], ['media', 'Media IDs', CONTENT_TO_MEDIA, 'Cần media']]) {
    if (isYes(after[flag]) && !splitIds(after[col]).length) {
      const o = createOrder(kind, mapContentFields(map, after, key), actor || 'Content');
      appendId(after, col, o._id);
      result.created.push(o._id);
    }
  }
  records[idx] = after;
  writeTable(t, headers, records);
  touchContentOverlay(key, after);
  appendLog({ table: 'content', id: key, actor, action: 'update', detail: `Cập nhật: ${changed.join(', ')}${result.propagated.length ? ` | đồng bộ sang ${result.propagated.join(', ')}` : ''}${result.skipped.length ? ` | không đổi ${result.skipped.join(', ')} (đã bắt đầu làm)` : ''}${result.created.length ? ` | tạo thêm ${result.created.join(', ')}` : ''}` });
  return { ...result, content: getOrder('content', key) };
}

export function addLinkedOrder(id, kind, fields = {}, actor = '') {
  const t = TABLES.content;
  const key = String(id || '').toUpperCase();
  if (!['design', 'media'].includes(kind)) throw new Error('Loại order thêm không hợp lệ.');
  const { headers, records } = readTable(t);
  const idx = records.findIndex((r) => r[t.idCol] === key);
  if (idx < 0) throw new Error(`Không tìm thấy phiếu Content ${key}.`);
  const row = records[idx];
  const map = kind === 'design' ? CONTENT_TO_DESIGN : CONTENT_TO_MEDIA;
  const base = mapContentFields(map, row, key);
  const extra = cleanFields(TABLES[kind], fields);
  const order = createOrder(kind, { ...base, ...extra }, actor || 'Content');
  appendId(row, kind === 'design' ? 'Design IDs' : 'Media IDs', order._id);
  row[kind === 'design' ? 'Cần thiết kế' : 'Cần media'] = 'Có';
  writeTable(t, headers, records);
  touchContentOverlay(key, row);
  appendLog({ table: 'content', id: key, actor, action: 'update', detail: `Thêm order liên kết ${order._id}` });
  return { order, content: getOrder('content', key) };
}

export function deleteContent(id, cascade, actor = '') {
  const t = TABLES.content;
  const key = String(id || '').toUpperCase();
  const { headers, records } = readTable(t);
  const idx = records.findIndex((r) => r[t.idCol] === key);
  if (idx < 0) throw new Error(`Không tìm thấy phiếu Content ${key}.`);
  const [gone] = records.splice(idx, 1);
  const removed = [];
  const kept = [];
  for (const [kind, col] of [['design', 'Design IDs'], ['media', 'Media IDs']]) {
    for (const oid of splitIds(gone[col])) {
      const o = getOrder(kind, oid);
      if (!o) continue;
      if (cascade && o._status === 'Chưa bắt đầu') { deleteOrder(kind, oid, actor); removed.push(oid); } else kept.push(oid);
    }
  }
  writeTable(t, headers, records);
  touchContentOverlay(key, null);
  appendLog({ table: 'content', id: key, actor, action: 'delete', detail: `Xóa phiếu Content "${gone[t.titleCol]}"${removed.length ? ` | xóa kèm ${removed.join(', ')}` : ''}${kept.length ? ` | giữ lại ${kept.join(', ')}` : ''}` });
  return { id: key, removed, kept };
}

// ───────────────────────── voice-tool wrappers ─────────────────────────
export function voiceCreateContent(args = {}) {
  const f = {
    'Tiêu đề': args.title,
    'Người order': args.requester ? matchMember(args.requester) : '',
    'Nền tảng': args.platform || '',
    'Cần thiết kế': args.need_design ? 'Có' : '',
    'Cần media': args.need_media ? 'Có' : '',
    'Loại thiết kế': args.design_type || '',
    'Kích thước': args.size || '',
    'Text nội dung': args.brief || '',
    Reference: args.reference_link || '',
    'Người nhận thiết kế': args.design_assignee ? matchMember(args.design_assignee) : '',
    'Deadline thiết kế': args.design_deadline || '',
    'Loại media': args.media_type || '',
    'KB order (Gửi link)': args.kb_link || '',
    'Người dựng': args.media_assignee ? matchMember(args.media_assignee) : '',
    'Deadline media': args.media_deadline || '',
  };
  try {
    const r = createContent(f, 'Luna (giọng nói)');
    const parts = [r.design && `Thiết kế ${r.design._id}`, r.media && `Media ${r.media._id}`].filter(Boolean).join(' và ');
    return { ok: true, id: r.content._id, openOrderHub: 'content', reply: `Đã tạo phiếu Content ${r.content._id} "${r.content['Tiêu đề']}" và tự đẩy sang ${parts}.` };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}
export function voiceCreateOrder(args = {}) {
  const team = String(args.team || '').toLowerCase().includes('media') ? 'media' : 'design';
  const t = TABLES[team];
  const f = {};
  f[t.titleCol] = args.title;
  if (args.type) f['Loại nội dung'] = args.type;
  if (args.platform && team === 'design') f['Nền tảng'] = args.platform;
  if (args.size && team === 'design') f['Kích thước'] = args.size;
  if (args.brief) f[team === 'design' ? 'Text nội dung' : 'KB order (Gửi link)'] = args.brief;
  if (args.reference_link && team === 'design') f.Reference = args.reference_link;
  if (args.assignee) f[t.assigneeCol] = matchMember(args.assignee);
  if (args.requester) f[t.requesterCol] = matchMember(args.requester);
  if (args.deadline) f.Deadline = args.deadline;
  const row = createOrder(team, f, 'Luna (giọng nói)');
  return {
    ok: true,
    team,
    id: row._id,
    row,
    openOrderHub: team,
    reply: `Đã tạo order ${row._id} "${row[t.titleCol]}"${row[t.assigneeCol] ? `, giao cho ${row[t.assigneeCol]}` : ', chưa phân công'}${row.Deadline ? `, hạn ${row.Deadline}` : ''}.`,
  };
}

export function voiceUpdateOrder(args = {}) {
  const id = String(args.id || '').toUpperCase().replace(/\s+/g, '');
  const team = inferTableFromId(id);
  if (!team) return { ok: false, error: `Mã "${args.id}" không đúng dạng DS### (thiết kế) hoặc MD#### (media).` };
  const t = TABLES[team];
  const f = {};
  if (args.status) {
    const st = normalizeStatus(args.status);
    if (!st) return { ok: false, error: `Trạng thái "${args.status}" không hợp lệ.` };
    f[t.statusCol] = st;
  }
  if (args.assignee) f[t.assigneeCol] = matchMember(args.assignee);
  if (args.deadline) f.Deadline = args.deadline;
  if (args.acceptance_link) f['Link nghiệm thu'] = args.acceptance_link;
  if (!Object.keys(f).length) return { ok: false, error: 'Chưa có thông tin nào để cập nhật.' };
  try {
    const row = updateOrder(team, id, f, 'Luna (giọng nói)');
    return {
      ok: true, team, id, row, openOrderHub: team,
      reply: `Đã cập nhật ${id}: ${Object.entries(f).map(([k, v]) => `${k} = ${v}`).join(', ')}.`,
    };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function saveUploadedRefImage(dataUrl, rawName = 'ref.jpg') {
  const m = String(dataUrl || '').match(/^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!m) throw new Error('Định dạng ảnh Ref không hợp lệ (hỗ trợ PNG, JPG, WebP, GIF).');
  const mime = m[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : m[1].toLowerCase();
  const dataB64 = m[2].replace(/\s+/g, '');
  if (dataB64.length > 4.5 * 1024 * 1024) throw new Error('Ảnh quá lớn (tối đa ~3MB sau nén).');
  const store = readJson(REF_IMG_FILE, {});
  const id = `ref_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  store[id] = {
    mime,
    dataB64,
    name: String(rawName || 'ref.jpg').slice(0, 120),
    createdAt: vnNow().stamp,
  };
  writeJsonAtomic(REF_IMG_FILE, store);
  scheduleCloudStateBackup('order:ref-img');
  return { id, url: `/api/orders/ref-img/${id}`, name: store[id].name };
}

function getUploadedRefImage(id) {
  const cleanId = String(id || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanId) return null;
  const store = readJson(REF_IMG_FILE, {});
  return store[cleanId] || null;
}

// ───────────────────────── HTTP API ─────────────────────────
export async function handleOrderHubApi({ req, res, pathname, readJsonBody, sendJson, session }) {
  const parts = pathname.replace(/^\/api\/orders\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  const method = req.method;
  const fail = (status, err) => sendJson(res, status, { ok: false, error: err?.message || String(err) });

  // Tài khoản nhân viên (staff): dùng được order nhưng không xóa, xuất CSV, xem nhật ký chung hay chốt chuyển Lark
  if (session && session.role === 'staff' && (['retire-lark', 'export', 'activity'].includes(parts[0]) || parts[2] === 'delete')) {
    return fail(403, 'Tài khoản nhân viên không có quyền thao tác này (chỉ tài khoản Admin).'), true;
  }

  try {
    if (parts[0] === 'ref-img') {
      if (method === 'POST' && !parts[1]) {
        const body = await readJsonBody(req);
        const saved = saveUploadedRefImage(body.dataUrl, body.name);
        return sendJson(res, 200, { ok: true, ...saved }), true;
      }
      if (method === 'GET' && parts[1]) {
        const item = getUploadedRefImage(parts[1]);
        if (!item || !item.dataB64) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Ref image not found');
          return true;
        }
        const buf = Buffer.from(item.dataB64, 'base64');
        res.writeHead(200, {
          'Content-Type': item.mime || 'image/jpeg',
          'Content-Length': buf.length,
          'Cache-Control': 'public, max-age=31536000, immutable',
        });
        res.end(buf);
        return true;
      }
    }
    if (!parts.length || parts[0] === 'meta') {
      if (method !== 'GET') return false;
      return sendJson(res, 200, { ok: true, ...getHubMeta() }), true;
    }
    if (parts[0] === 'activity' && method === 'GET') {
      return sendJson(res, 200, { ok: true, items: getRecentActivity(60) }), true;
    }
    if (parts[0] === 'retire-lark' && method === 'POST') {
      const body = await readJsonBody(req);
      const meta = setLarkRetired(body.retired !== false);
      appendLog({ table: '-', id: '-', actor: String(body.actor || ''), action: 'retire-lark', detail: meta.larkRetired ? 'Đã tắt đồng bộ Lark — Luna là nguồn dữ liệu duy nhất' : 'Bật lại đồng bộ Lark' });
      return sendJson(res, 200, { ok: true, larkRetired: meta.larkRetired }), true;
    }
    if (parts[0] === 'export' && parts[1] && method === 'GET') {
      const t = tableOf(parts[1]);
      const body = exportCsv(t.key);
      res.writeHead(200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="luna_orders_${t.key}_${vnNow().ymd}.csv"`,
      });
      return res.end(body), true;
    }

    const t = tableOf(parts[0]);
    const id = parts[1];
    const action = parts[2];

    if (t.key === 'content') {
      const act = (b) => String(b.actor || '').slice(0, 80);
      if (!id && method === 'POST') {
        const body = await readJsonBody(req);
        const r = createContent(body.fields, act(body));
        return sendJson(res, 200, { ok: true, row: r.content, design: r.design, media: r.media }), true;
      }
      if (id && action === 'update' && method === 'POST') {
        const body = await readJsonBody(req);
        const r = updateContent(id, body.fields, act(body));
        return sendJson(res, 200, { ok: true, row: r.content, propagated: r.propagated, skipped: r.skipped, created: r.created, log: getOrderLog('content', id) }), true;
      }
      if (id && action === 'add-order' && method === 'POST') {
        const body = await readJsonBody(req);
        const r = addLinkedOrder(id, body.kind, body.fields, act(body));
        return sendJson(res, 200, { ok: true, row: r.content, order: r.order, log: getOrderLog('content', id) }), true;
      }
      if (id && action === 'delete' && method === 'POST') {
        const body = await readJsonBody(req);
        return sendJson(res, 200, { ok: true, ...deleteContent(id, Boolean(body.cascade), act(body)) }), true;
      }
    }

    if (!id && method === 'GET') {
      return sendJson(res, 200, { ok: true, table: t.key, rows: listOrders(t.key) }), true;
    }
    if (!id && method === 'POST') {
      const body = await readJsonBody(req);
      const row = createOrder(t.key, body.fields, String(body.actor || '').slice(0, 80));
      return sendJson(res, 200, { ok: true, row }), true;
    }
    if (id && !action && method === 'GET') {
      const row = getOrder(t.key, id);
      if (!row) return fail(404, `Không tìm thấy order ${id}.`), true;
      return sendJson(res, 200, { ok: true, row, log: getOrderLog(t.key, id) }), true;
    }
    if (id && action === 'update' && method === 'POST') {
      const body = await readJsonBody(req);
      const row = updateOrder(t.key, id, body.fields, String(body.actor || '').slice(0, 80));
      return sendJson(res, 200, { ok: true, row, log: getOrderLog(t.key, id) }), true;
    }
    if (id && action === 'delete' && method === 'POST') {
      const body = await readJsonBody(req);
      deleteOrder(t.key, id, String(body.actor || '').slice(0, 80));
      return sendJson(res, 200, { ok: true }), true;
    }
    if (id && action === 'comment' && method === 'POST') {
      const body = await readJsonBody(req);
      addComment(t.key, id, body.text, String(body.actor || '').slice(0, 80));
      return sendJson(res, 200, { ok: true, log: getOrderLog(t.key, id) }), true;
    }
    return false;
  } catch (err) {
    return fail(400, err), true;
  }
}
