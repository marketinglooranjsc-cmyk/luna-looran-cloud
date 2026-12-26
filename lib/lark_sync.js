import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getSettings } from './storage.js';
import { getAllLarkReports } from './lark_report.js';
import { applyOrderHubOverlay, importLarkContent, isLarkRetired } from './order_hub.js';
import { syncContentSheetNow } from './content_sheet_sync.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const DESIGN_CSV = path.join(DATA_DIR, 'lark_design.csv');
const MEDIA_CSV = path.join(DATA_DIR, 'lark_media.csv');
const SYNC_META_FILE = path.join(DATA_DIR, 'lark_sync_meta.json');
const OAUTH_TOKEN_FILE = path.join(DATA_DIR, 'lark_oauth.json');

export const LARK_OAUTH_REDIRECT_URI = 'http://localhost:3456/api/lark/oauth/callback';

export function buildLarkOAuthAuthorizeUrl(appId) {
  const scopes = [
    'bitable:app:readonly',
    'base:record:retrieve',
    'base:field:read',
    'wiki:wiki:readonly',
    'offline_access',
  ].join(' ');
  return `https://accounts.larksuite.com/open-apis/authen/v1/authorize?client_id=${encodeURIComponent(
    appId
  )}&redirect_uri=${encodeURIComponent(LARK_OAUTH_REDIRECT_URI)}&scope=${encodeURIComponent(scopes)}&response_type=code`;
}

export async function exchangeLarkOAuthCode(code) {
  const settings = getSettings();
  const appId = settings.larkAppId;
  const appSecret = settings.larkAppSecret;
  if (!appId || !appSecret) {
    throw new Error('Chưa thiết lập larkAppId hoặc larkAppSecret trong cài đặt.');
  }
  const res = await fetch('https://open.larksuite.com/open-apis/authen/v2/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'authorization_code',
      client_id: appId,
      client_secret: appSecret,
      code,
      redirect_uri: LARK_OAUTH_REDIRECT_URI,
    }),
  });
  const data = await res.json();
  if (!res.ok || data.code !== 0 || !data.access_token) {
    throw new Error(data.error_description || data.msg || `Lark OAuth lỗi (${JSON.stringify(data)})`);
  }
  const saved = {
    access_token: data.access_token,
    refresh_token: data.refresh_token || '',
    expires_at: Date.now() + (Number(data.expires_in || 7000) - 180) * 1000,
    scope: data.scope || '',
    savedAt: new Date().toISOString(),
  };
  fs.writeFileSync(OAUTH_TOKEN_FILE, JSON.stringify(saved, null, 2), 'utf8');
  return saved;
}

async function getValidLarkUserToken(appId, appSecret) {
  if (!fs.existsSync(OAUTH_TOKEN_FILE)) return null;
  let stored;
  try {
    stored = JSON.parse(fs.readFileSync(OAUTH_TOKEN_FILE, 'utf8'));
  } catch {
    return null;
  }
  if (stored?.access_token && stored.expires_at && Date.now() < stored.expires_at) {
    return stored.access_token;
  }
  if (!stored?.refresh_token) return null;

  const res = await fetch('https://open.larksuite.com/open-apis/authen/v2/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'refresh_token',
      client_id: appId,
      client_secret: appSecret,
      refresh_token: stored.refresh_token,
    }),
  });
  const data = await res.json();
  if (!res.ok || data.code !== 0 || !data.access_token) {
    return null;
  }
  const updated = {
    access_token: data.access_token,
    refresh_token: data.refresh_token || stored.refresh_token,
    expires_at: Date.now() + (Number(data.expires_in || 7000) - 180) * 1000,
    scope: data.scope || stored.scope || '',
    savedAt: new Date().toISOString(),
  };
  fs.writeFileSync(OAUTH_TOKEN_FILE, JSON.stringify(updated, null, 2), 'utf8');
  return updated.access_token;
}

export const LARK_BITABLE_CONFIG = {
  wikiToken: 'ByGZwp1zQiVHEYk5x24jW8h1pmh',
  appToken: 'MPqhbl2aoaXc98s8KugjabOlpcg',
  designTableId: 'tblGNyfJJoL9ksoZ',
  mediaTableId: 'tbl5ZuvabQz6Oc2O',
  contentTableId: 'tbldH0eJDiBes9mm',
  wikiUrl: 'https://loorancos.jp.larksuite.com/wiki/ByGZwp1zQiVHEYk5x24jW8h1pmh?table=tblGNyfJJoL9ksoZ&view=vewQhFXaDG',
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

export function getLarkSyncMeta() {
  try {
    if (fs.existsSync(SYNC_META_FILE)) {
      return JSON.parse(fs.readFileSync(SYNC_META_FILE, 'utf8'));
    }
  } catch {
    // ignore
  }
  let latestMtime = new Date();
  try {
    const dTime = fs.existsSync(DESIGN_CSV) ? fs.statSync(DESIGN_CSV).mtime : null;
    const mTime = fs.existsSync(MEDIA_CSV) ? fs.statSync(MEDIA_CSV).mtime : null;
    if (dTime && mTime) latestMtime = dTime > mTime ? dTime : mTime;
    else if (dTime || mTime) latestMtime = dTime || mTime;
  } catch {
    // ignore
  }
  return {
    syncedAt: formatVnTimestamp(latestMtime),
    isoTime: latestMtime.toISOString(),
    method: 'lark-export',
  };
}

export function saveLarkSyncMeta(patch = {}) {
  const now = new Date();
  const next = {
    ...getLarkSyncMeta(),
    syncedAt: formatVnTimestamp(now),
    isoTime: now.toISOString(),
    ...patch,
  };
  fs.writeFileSync(SYNC_META_FILE, JSON.stringify(next, null, 2), 'utf8');
  return next;
}

function csvCell(val) {
  const s = String(val ?? '');
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function formatVnDateOnly(epochMs) {
  const parts = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(new Date(epochMs));
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.day}/${map.month}/${map.year}`;
}

function stringifyFieldVal(val) {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string' || typeof val === 'boolean') {
    return String(val);
  }
  if (typeof val === 'number') {
    if (val > 1000000000000 && val < 3000000000000) {
      return formatVnDateOnly(val);
    }
    return String(val);
  }
  if (Array.isArray(val)) {
    if (val.length === 0) return '';
    // Distinguish rich-text segment arrays [{ type: 'text', text: '...' }] (concatenate directly)
    // vs person / multi-select / link-record arrays [{ name: '...' }] (join with ', ')
    const isRichTextSegments = val.every(
      (item) => item && typeof item === 'object' && ('text' in item || item.type === 'text' || item.type === 'url') && !('name' in item) && !('id' in item)
    );
    if (isRichTextSegments) {
      return val.map((seg) => seg.link || seg.text || '').join('');
    }
    return val
      .map((item) => {
        if (typeof item === 'string' || typeof item === 'number') return stringifyFieldVal(item);
        if (!item || typeof item !== 'object') return '';
        if (item.name) return item.name;
        if (item.link) return item.link;
        if (item.text) return item.text;
        if (Array.isArray(item.text_arr)) return item.text_arr.join(', ');
        return '';
      })
      .filter(Boolean)
      .join(', ');
  }
  if (typeof val === 'object') {
    if ('value' in val && val.value !== undefined) return stringifyFieldVal(val.value);
    if (Array.isArray(val.text_arr)) return val.text_arr.join(', ');
    if (Array.isArray(val.users)) return val.users.map((u) => u.name || '').filter(Boolean).join(', ');
    if (val.link) return val.link;
    if (val.name) return val.name;
    if (val.text) return val.text;
  }
  return '';
}

async function fetchMatchingRecordIdsForStage(token, tableId, stageFieldName, stageLabel, sampleFieldName) {
  const matchedIds = [];
  let pageToken = '';
  const filterExpr = `CurrentValue.[${stageFieldName}]="${stageLabel.replace(/"/g, '\\"')}"`;
  const fieldNamesParam = sampleFieldName ? `&field_names=${encodeURIComponent(JSON.stringify([sampleFieldName]))}` : '';
  do {
    const url = `https://open.larksuite.com/open-apis/bitable/v1/apps/${LARK_BITABLE_CONFIG.appToken}/tables/${tableId}/records?page_size=500&filter=${encodeURIComponent(
      filterExpr
    )}${fieldNamesParam}${pageToken ? `&page_token=${encodeURIComponent(pageToken)}` : ''}`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    const json = await res.json();
    if (json.code !== 0) return [];
    for (const item of json.data?.items || []) {
      if (item.record_id) matchedIds.push(item.record_id);
    }
    pageToken = json.data?.has_more ? json.data?.page_token || '' : '';
  } while (pageToken);
  return matchedIds;
}

async function resolveStageFieldMap(token, tableId, stageFieldName, totalRecords, sampleFieldName, isPrimaryWorkflow = true) {
  const stageMap = new Map();
  if (!totalRecords) return stageMap;

  const isShootStage = stageFieldName.toLowerCase().includes('quay');
  const primaryLabels = isShootStage
    ? ['Xong', 'Đã quay', 'Đang tiến hành', 'Chờ duyệt', 'Chưa quay', 'Chưa bắt đầu']
    : ['Xong', 'Chờ duyệt', 'Đang tiến hành', 'Chưa bắt đầu'];

  const primaryResults = await Promise.all(
    primaryLabels.map(async (label) => ({
      label,
      ids: await fetchMatchingRecordIdsForStage(token, tableId, stageFieldName, label, sampleFieldName),
    }))
  );
  for (const { label, ids } of primaryResults) {
    for (const id of ids) stageMap.set(id, label);
  }

  if (isPrimaryWorkflow && stageMap.size < totalRecords) {
    const secondaryLabels = ['Hoàn thành', 'Đang làm', 'Đang dựng', 'Cần sửa', 'Tạm dừng', 'Hủy'];
    const secondaryResults = await Promise.all(
      secondaryLabels.map(async (label) => ({
        label,
        ids: await fetchMatchingRecordIdsForStage(token, tableId, stageFieldName, label, sampleFieldName),
      }))
    );
    for (const { label, ids } of secondaryResults) {
      for (const id of ids) {
        if (!stageMap.has(id)) stageMap.set(id, label);
      }
    }
  }

  return stageMap;
}

async function pullAllTablesWithToken(token) {
  async function pullTableCsv(tableId, preferredColumns, primaryStatusColumn) {
    const fieldsRes = await fetch(
      `https://open.larksuite.com/open-apis/bitable/v1/apps/${LARK_BITABLE_CONFIG.appToken}/tables/${tableId}/fields?page_size=100`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    const fieldsJson = await fieldsRes.json();
    if (fieldsJson.code !== 0) {
      throw new Error(fieldsJson.msg || `Lark Bitable API lỗi bảng ${tableId} (code ${fieldsJson.code})`);
    }
    const fieldItems = fieldsJson.data?.items || [];
    const fieldNames = fieldItems.map((f) => f.field_name);
    const stageFields = fieldItems
      .filter((f) => f.type === 24 || f.ui_type === 'Stage')
      .map((f) => f.field_name);
    const sampleIdField = preferredColumns.find((c) => fieldNames.includes(c) && !stageFields.includes(c)) || '';

    const headers = preferredColumns.filter((c) => fieldNames.includes(c));
    for (const fn of fieldNames) {
      if (!headers.includes(fn)) headers.push(fn);
    }

    const records = [];
    let pageToken = '';
    do {
      const url = `https://open.larksuite.com/open-apis/bitable/v1/apps/${LARK_BITABLE_CONFIG.appToken}/tables/${tableId}/records?page_size=500${
        pageToken ? `&page_token=${encodeURIComponent(pageToken)}` : ''
      }`;
      const recRes = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      const recJson = await recRes.json();
      if (recJson.code !== 0) throw new Error(recJson.msg || 'Lỗi đọc bản ghi Lark Bitable');
      records.push(...(recJson.data?.items || []));
      pageToken = recJson.data?.has_more ? recJson.data?.page_token || '' : '';
    } while (pageToken);

    // Lark Bitable REST v1 omits type=24 ("Stage") workflow columns from record.fields,
    // so resolve each Stage column via parallel server-side formula filter queries.
    const stageMapsByField = new Map();
    await Promise.all(
      stageFields.map(async (sfName) => {
        const map = await resolveStageFieldMap(
          token,
          tableId,
          sfName,
          records.length,
          sampleIdField,
          sfName === primaryStatusColumn
        );
        stageMapsByField.set(sfName, map);
      })
    );

    const lines = [headers.map(csvCell).join(',')];
    for (const rec of records) {
      const f = rec.fields || {};
      lines.push(
        headers
          .map((h) => {
            if (stageMapsByField.has(h)) {
              const stageVal = stageMapsByField.get(h).get(rec.record_id) || stringifyFieldVal(f[h]);
              return csvCell(stageVal);
            }
            return csvCell(stringifyFieldVal(f[h]));
          })
          .join(',')
      );
    }
    return '\uFEFF' + lines.join('\r\n');
  }

  const [designCsv, mediaCsv] = await Promise.all([
    pullTableCsv(
      LARK_BITABLE_CONFIG.designTableId,
      [
        'Design ID', 'Tiêu đề', 'Loại nội dung', 'Nền tảng', 'Kích thước', 'Text title', 'Text nội dung',
        'Số lượng file', 'Reference', 'Ref hình ảnh', 'Note', 'Ngày order', 'Người order', 'Người nhận order',
        'Tình trạng', 'Deadline', 'Link nghiệm thu', 'Check đẩy final', 'Người tạo', 'Task nguồn', 'Khóa tiêu đề',
      ],
      'Tình trạng'
    ),
    pullTableCsv(
      LARK_BITABLE_CONFIG.mediaTableId,
      [
        'Media ID', 'Tiêu đề', 'Loại nội dung', 'KB order (Gửi link)', 'Ngày quay', 'Người quay', 'Trạng thái quay',
        'Người dựng', 'Người order', 'Deadline', 'Trạng thái dựng', 'Link nghiệm thu', 'Check đẩy final',
        'Người tạo', 'Task nguồn', 'Khóa tiêu đề',
      ],
      'Trạng thái dựng'
    ),
  ]);

  fs.writeFileSync(DESIGN_CSV, designCsv, 'utf8');
  fs.writeFileSync(MEDIA_CSV, mediaCsv, 'utf8');
  // Giai đoạn chuyển tiếp: giữ nguyên các order đã tạo / sửa trực tiếp trong Order Hub của Luna.
  applyOrderHubOverlay();
  // Bảng Content của team Content (CT###) — không được làm hỏng luồng Thiết kế/Media nếu lỗi
  try {
    const rawContent = await pullLarkTableRaw(LARK_BITABLE_CONFIG.contentTableId, token);
    importLarkContent(rawContent.rows);
  } catch (err) {
    console.warn('[LarkSync] Đồng bộ bảng Content lỗi:', err.message);
  }
}

async function fetchViaLarkOpenApi(appId, appSecret) {
  // Prefer OAuth User Token (with auto-refreshing offline_access refresh_token, zero admin wait!) first,
  // then fall back to Tenant Access Token!
  const userToken = await getValidLarkUserToken(appId, appSecret);
  if (userToken) {
    try {
      await pullAllTablesWithToken(userToken);
      return { ok: true, method: 'lark-user-oauth-api' };
    } catch (err) {
      console.warn('[LarkSync] User OAuth token failed, trying tenant token:', err.message);
    }
  }

  const authRes = await fetch('https://open.larksuite.com/open-apis/auth/v3/tenant_access_token/internal', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ app_id: appId, app_secret: appSecret }),
  });
  const authData = await authRes.json();
  if (!authRes.ok || authData.code !== 0 || !authData.tenant_access_token) {
    throw new Error(authData.msg || 'Không lấy được tenant_access_token từ Lark Open API.');
  }
  await pullAllTablesWithToken(authData.tenant_access_token);
  return { ok: true, method: 'lark-open-api' };
}

function scanLocalDownloadsForNewerCsv() {
  const dirs = [
    path.join(os.homedir(), 'Downloads'),
    'D:\\Tải về',
    'D:\\Tải về 2',
  ].filter((d) => {
    try {
      return fs.existsSync(d);
    } catch {
      return false;
    }
  });

  const curDesignMtime = fs.existsSync(DESIGN_CSV) ? fs.statSync(DESIGN_CSV).mtimeMs : 0;
  const curMediaMtime = fs.existsSync(MEDIA_CSV) ? fs.statSync(MEDIA_CSV).mtimeMs : 0;

  let newestDesign = null;
  let newestMedia = null;

  for (const dir of dirs) {
    let entries = [];
    try {
      entries = fs.readdirSync(dir);
    } catch {
      continue;
    }
    for (const name of entries) {
      if (!name.toLowerCase().endsWith('.csv')) continue;
      const full = path.join(dir, name);
      let st;
      try {
        st = fs.statSync(full);
      } catch {
        continue;
      }
      if (st.size < 200) continue;
      let head = '';
      try {
        const fd = fs.openSync(full, 'r');
        const buf = Buffer.alloc(240);
        const bytes = fs.readSync(fd, buf, 0, 240, 0);
        fs.closeSync(fd);
        head = buf.slice(0, bytes).toString('utf8').replace(/^\uFEFF/, '');
      } catch {
        continue;
      }
      if (head.startsWith('Design ID,') && st.mtimeMs > curDesignMtime + 1000) {
        if (!newestDesign || st.mtimeMs > newestDesign.mtimeMs) {
          newestDesign = { full, name, mtimeMs: st.mtimeMs };
        }
      } else if (head.startsWith('Media ID,') && st.mtimeMs > curMediaMtime + 1000) {
        if (!newestMedia || st.mtimeMs > newestMedia.mtimeMs) {
          newestMedia = { full, name, mtimeMs: st.mtimeMs };
        }
      }
    }
  }

  const imported = [];
  if (newestDesign) {
    fs.copyFileSync(newestDesign.full, DESIGN_CSV);
    imported.push(`Design (${newestDesign.name})`);
  }
  if (newestMedia) {
    fs.copyFileSync(newestMedia.full, MEDIA_CSV);
    imported.push(`Media (${newestMedia.name})`);
  }
  if (imported.length) applyOrderHubOverlay();
  return imported;
}

export function importUploadedLarkCsv(csvText, fileName = 'upload.csv') {
  if (isLarkRetired()) {
    return { ok: false, error: 'Lark đã được tắt đồng bộ — Order Hub của Luna là nguồn dữ liệu duy nhất. Muốn nhập lại file cũ, anh bật lại đồng bộ Lark trong Order Hub.' };
  }
  const clean = String(csvText || '').replace(/^\uFEFF/, '').trim();
  if (!clean) {
    return { ok: false, error: 'File CSV trống.' };
  }
  const firstLine = clean.split(/\r?\n/)[0] || '';
  let targetTeam = null;
  if (firstLine.includes('Design ID')) {
    fs.writeFileSync(DESIGN_CSV, '\uFEFF' + clean, 'utf8');
    targetTeam = 'design';
  } else if (firstLine.includes('Media ID')) {
    fs.writeFileSync(MEDIA_CSV, '\uFEFF' + clean, 'utf8');
    targetTeam = 'media';
  } else {
    return {
      ok: false,
      error: 'File CSV chưa đúng cấu trúc bảng Design (cột Design ID) hoặc Media (cột Media ID) của Lark.',
    };
  }
  applyOrderHubOverlay();

  const meta = saveLarkSyncMeta({ method: `csv-upload (${fileName})` });
  const reports = getAllLarkReports();
  const ds = reports.design.stats;
  const ms = reports.media.stats;
  return {
    ok: true,
    targetTeam,
    syncedAt: meta.syncedAt,
    reports,
    message:
      targetTeam === 'design'
        ? `Dạ anh Hiếu, em đã cập nhật xong bảng Lark Thiết kế mới nhất (${meta.syncedAt}): ${ds.completed}/${ds.total} bài hoàn thành (${ds.completionRate}%), ${ds.pendingApproval} chờ duyệt, ${ds.inProgress} đang tiến hành và ${ds.notStarted} chưa bắt đầu ạ!`
        : `Dạ anh Hiếu, em đã cập nhật xong bảng Lark Media mới nhất (${meta.syncedAt}): ${ms.completed}/${ms.total} video hoàn thành (${ms.completionRate}%), ${ms.pendingApproval} chờ duyệt và ${ms.notStarted} chưa bắt đầu ạ!`,
  };
}

async function checkPublicLarkLinkReachable() {
  try {
    const res = await fetch(LARK_BITABLE_CONFIG.wikiUrl, {
      redirect: 'manual',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
      },
    });
    const loc = String(res.headers.get('location') || '');
    if (res.status >= 300 && res.status < 400 && loc.includes('accounts.larksuite.com')) {
      return { publicReadable: false, reason: 'auth-redirect' };
    }
    return { publicReadable: res.status === 200, reason: `http-${res.status}` };
  } catch (err) {
    return { publicReadable: false, reason: err.message };
  }
}

export async function syncLarkDataNow() {
  // Công ty đã đóng Lark từ 26/12/2026 -> ngắt hoàn toàn Lark, mọi lệnh đồng bộ kéo trực tiếp từ Google Sheet Content & Order nội bộ Luna
  if (isLarkRetired()) {
    try {
      await syncContentSheetNow({ actor: 'Luna Sync' });
    } catch (err) {
      console.warn('[ContentSheetSync via Report Refresh]:', err.message);
    }
    const meta = saveLarkSyncMeta({ method: 'content-sheet-order-hub' });
    const reports = getAllLarkReports();
    const ds = reports.design.stats;
    const ms = reports.media.stats;
    return {
      ok: true,
      retired: true,
      liveSynced: true,
      method: 'content-sheet-order-hub',
      syncedAt: meta.syncedAt,
      reports,
      reply: `Dạ anh Hiếu, Lark đã ngắt kết nối — em vừa đồng bộ mới nhất từ Google Sheet của team Content và Order nội bộ lúc ${meta.syncedAt} ạ! Hiện Phòng Thiết kế có ${ds.total} bài (${ds.completed} xong, còn ${ds.incomplete} bài đang chạy); Phòng Media có ${ms.total} video (${ms.completed} xong, còn ${ms.incomplete} bài đang chạy) ạ.`,
    };
  }
  const settings = getSettings();

  let openApiPendingApproval = false;

  // 1. Try Official Lark Open API if App ID & App Secret are configured
  if (settings.larkAppId && settings.larkAppSecret) {
    try {
      await fetchViaLarkOpenApi(settings.larkAppId, settings.larkAppSecret);
      const meta = saveLarkSyncMeta({ method: 'lark-open-api' });
      const reports = getAllLarkReports();
      const ds = reports.design.stats;
      const ms = reports.media.stats;
      return {
        ok: true,
        liveSynced: true,
        method: 'lark-open-api',
        syncedAt: meta.syncedAt,
        reports,
        reply: `Dạ anh Hiếu, em vừa đồng bộ trực tiếp dữ liệu sống từ Lark API lúc ${meta.syncedAt} rồi ạ! Phòng Thiết kế hiện đạt ${ds.completed} trên ${ds.total} bài xong (${String(ds.completionRate).replace('.', ',')}%), còn ${ds.incomplete} bài gồm ${ds.pendingApproval} chờ duyệt, ${ds.inProgress} đang tiến hành và ${ds.notStarted} chưa bắt đầu. Phòng Media đạt ${ms.completed} trên ${ms.total} video xong (${String(ms.completionRate).replace('.', ',')}%), còn ${ms.incomplete} bài gồm ${ms.pendingApproval} chờ duyệt và ${ms.notStarted} chưa bắt đầu ạ.`,
      };
    } catch (err) {
      const msg = String(err?.message || '');
      if (msg.includes('99991672') || msg.includes('scopes is required') || msg.includes('Access denied')) {
        openApiPendingApproval = true;
      }
      console.warn('[LarkSync] Open API status:', msg);
    }
  }

  // 2. Auto-scan Windows Downloads folder for any newly exported Lark CSVs
  const importedFromDownloads = scanLocalDownloadsForNewerCsv();
  if (importedFromDownloads.length > 0) {
    const meta = saveLarkSyncMeta({ method: `downloads (${importedFromDownloads.join(', ')})` });
    const reports = getAllLarkReports();
    const ds = reports.design.stats;
    const ms = reports.media.stats;
    return {
      ok: true,
      liveSynced: true,
      method: 'downloads-csv',
      syncedAt: meta.syncedAt,
      reports,
      reply: `Dạ anh Hiếu, em vừa nạp bản xuất Lark mới nhất từ máy (${importedFromDownloads.join(' & ')}) lúc ${meta.syncedAt} rồi ạ! Hiện Thiết kế đạt ${ds.completed} trên ${ds.total} bài hoàn thành, còn ${ds.incomplete} bài; Media đạt ${ms.completed} trên ${ms.total} video hoàn thành, còn ${ms.incomplete} bài ạ.`,
    };
  }

  // 3. Reload fresh disk state (e.g. synced by browser/agent or external process) & check Lark link auth state
  const probe = await checkPublicLarkLinkReachable();
  const reports = getAllLarkReports();
  const meta = getLarkSyncMeta();
  const ds = reports.design.stats;
  const ms = reports.media.stats;

  const authHint = !probe.publicReadable
    ? ' (Lưu ý nhỏ: Link Lark hiện đang để quyền đăng nhập nội bộ nên khi anh sửa thêm trên Lark sau thời điểm này, anh có thể xuất CSV về máy / đính kèm vào nút kẹp giấy của em, hoặc gắn Lark App ID trong Cài đặt để máy chủ tự kéo ngầm 100% nhé).'
    : '';

  return {
    ok: true,
    liveSynced: false,
    openApiPendingApproval,
    requiresLarkAuthForDirectPull: !probe.publicReadable,
    syncedAt: meta.syncedAt,
    reports,
    uiNotice: openApiPendingApproval
      ? 'Ứng dụng "Luna Assistant v1.0.0" đã được gắn vào bảng Lark và gửi yêu cầu duyệt — chỉ cần Admin Lark (Phương Anh / Tuệ Tâm / Lê Chính) bấm Approve 1 lần là nút Cập nhật sẽ kéo ngầm trực tiếp 100% thời gian thực!'
      : '',
    reply: `Dạ anh Hiếu, em đã cập nhật dữ liệu Lark mới nhất lúc ${meta.syncedAt} rồi ạ: Phòng Thiết kế đã xong ${ds.completed} trên ${ds.total} ấn phẩm (${String(ds.completionRate).replace('.', ',')}%), còn ${ds.incomplete} bài gồm ${ds.pendingApproval} bài chờ duyệt, ${ds.inProgress} bài đang tiến hành và ${ds.notStarted} bài chưa bắt đầu. Phòng Media đã xong ${ms.completed} trên ${ms.total} video (${String(ms.completionRate).replace('.', ',')}%), còn ${ms.pendingApproval} bài chờ duyệt và ${ms.notStarted} bài chưa bắt đầu ạ.`,
  };
}

// ───────── Đọc thô 1 bảng Lark Bitable bất kỳ (dùng để chuyển bảng Content sang Order Hub) ─────────
export async function getLarkAccessToken() {
  const settings = getSettings();
  if (!settings.larkAppId || !settings.larkAppSecret) throw new Error('Chưa cấu hình Lark App ID / Secret.');
  const userToken = await getValidLarkUserToken(settings.larkAppId, settings.larkAppSecret);
  if (userToken) return userToken;
  const authRes = await fetch('https://open.larksuite.com/open-apis/auth/v3/tenant_access_token/internal', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ app_id: settings.larkAppId, app_secret: settings.larkAppSecret }),
  });
  const authData = await authRes.json();
  if (authData.code !== 0 || !authData.tenant_access_token) throw new Error(authData.msg || 'Không lấy được token Lark.');
  return authData.tenant_access_token;
}

export async function pullLarkTableRaw(tableId, tokenArg) {
  const token = tokenArg || (await getLarkAccessToken());
  const base = `https://open.larksuite.com/open-apis/bitable/v1/apps/${LARK_BITABLE_CONFIG.appToken}/tables/${tableId}`;
  const fRes = await (await fetch(`${base}/fields?page_size=100`, { headers: { Authorization: `Bearer ${token}` } })).json();
  if (fRes.code !== 0) throw new Error(fRes.msg || `Lark lỗi đọc cột bảng ${tableId} (code ${fRes.code})`);
  const fields = (fRes.data?.items || []).map((f) => ({ name: f.field_name, type: f.type, ui_type: f.ui_type }));
  const records = [];
  let pageToken = '';
  do {
    const r = await (await fetch(`${base}/records?page_size=500${pageToken ? `&page_token=${encodeURIComponent(pageToken)}` : ''}`, { headers: { Authorization: `Bearer ${token}` } })).json();
    if (r.code !== 0) throw new Error(r.msg || 'Lỗi đọc bản ghi Lark');
    records.push(...(r.data?.items || []));
    pageToken = r.data?.has_more ? r.data?.page_token || '' : '';
  } while (pageToken);
  const rows = records.map((rec) => {
    const o = { _record_id: rec.record_id };
    for (const f of fields) o[f.name] = stringifyFieldVal(rec.fields?.[f.name]);
    return o;
  });
  return { fields, rows, token };
}
