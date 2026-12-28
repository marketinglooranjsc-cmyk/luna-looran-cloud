import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DRIVE_LIVE_DELIVERABLE_UPDATES } from './drive_data.js';
import { isOrderContentReady } from './order_hub.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const DESIGN_CSV = path.join(DATA_DIR, 'lark_design.csv');
const MEDIA_CSV = path.join(DATA_DIR, 'lark_media.csv');
const SYNC_META_FILE = path.join(DATA_DIR, 'lark_sync_meta.json');

function getDynamicLarkUpdatedAt() {
  try {
    if (fs.existsSync(SYNC_META_FILE)) {
      const meta = JSON.parse(fs.readFileSync(SYNC_META_FILE, 'utf8'));
      if (meta?.syncedAt) return meta.syncedAt;
    }
  } catch {
    // ignore
  }
  try {
    const dTime = fs.existsSync(DESIGN_CSV) ? fs.statSync(DESIGN_CSV).mtime : null;
    const mTime = fs.existsSync(MEDIA_CSV) ? fs.statSync(MEDIA_CSV).mtime : null;
    const latest = dTime && mTime ? (dTime > mTime ? dTime : mTime) : dTime || mTime || new Date();
    const parts = new Intl.DateTimeFormat('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(latest);
    const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    return `${map.day}/${map.month}/${map.year} · ${map.hour}:${map.minute}`;
  } catch {
    return '15/12/2026';
  }
}

export const LARK_URLS = {
  base: 'https://docs.google.com/spreadsheets/d/1e0jQ704MJihQhJA6yRD-aelAyJdu-RVGNeflO9OdXo8/edit?gid=20270101#gid=20270101&range=Q:W',
  design: 'https://docs.google.com/spreadsheets/d/1e0jQ704MJihQhJA6yRD-aelAyJdu-RVGNeflO9OdXo8/edit?gid=20270101#gid=20270101&range=Q:W',
  media: 'https://docs.google.com/spreadsheets/d/1e0jQ704MJihQhJA6yRD-aelAyJdu-RVGNeflO9OdXo8/edit?gid=20270101#gid=20270101&range=Q:W',
};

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
      // skip CR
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

  if (rows.length === 0) return [];
  const headers = rows[0].map((h) => h.trim());
  const records = [];

  for (let r = 1; r < rows.length; r++) {
    const vals = rows[r];
    if (vals.every((v) => !String(v || '').trim())) continue;
    const obj = {};
    for (let c = 0; c < headers.length; c++) {
      obj[headers[c]] = String(vals[c] ?? '').trim();
    }
    records.push(obj);
  }
  return records;
}

function cleanLink(url) {
  const u = String(url || '').trim();
  if (!u || !/^https?:\/\/[^\s]+\.[^\s]+/i.test(u)) return '';
  return u;
}

function parseDeadlineInfo(dlStr, isDone) {
  const raw = String(dlStr || '').trim();
  if (!raw) {
    return {
      timestamp: Number.POSITIVE_INFINITY,
      daysDiff: null,
      deadlineState: isDone ? 'done' : 'none',
      deadlineLabel: isDone ? 'Đã xong' : 'Chưa gắn hạn',
    };
  }
  const m = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) {
    return {
      timestamp: Number.POSITIVE_INFINITY - 1,
      daysDiff: null,
      deadlineState: isDone ? 'done' : 'upcoming',
      deadlineLabel: raw,
    };
  }
  const day = Number(m[1]);
  const month = Number(m[2]) - 1;
  const year = Number(m[3]);
  const dueMidnight = new Date(year, month, day).getTime();

  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const daysDiff = Math.round((dueMidnight - todayMidnight) / 86400000);

  if (isDone) {
    return { timestamp: dueMidnight, daysDiff, deadlineState: 'done', deadlineLabel: 'Đã xong' };
  }
  if (daysDiff < 0) {
    return {
      timestamp: dueMidnight,
      daysDiff,
      deadlineState: 'overdue',
      deadlineLabel: `Quá hạn ${Math.abs(daysDiff)} ngày`,
    };
  }
  if (daysDiff === 0) {
    return { timestamp: dueMidnight, daysDiff: 0, deadlineState: 'today', deadlineLabel: 'Hạn hôm nay' };
  }
  if (daysDiff <= 3) {
    return { timestamp: dueMidnight, daysDiff, deadlineState: 'soon', deadlineLabel: `Còn ${daysDiff} ngày` };
  }
  return { timestamp: dueMidnight, daysDiff, deadlineState: 'upcoming', deadlineLabel: `Còn ${daysDiff} ngày` };
}

function sortIncompleteByUrgency(items) {
  return [...items]
    .filter((i) => !i.isDone)
    .sort((a, b) => {
      if (a.deadlineTs !== b.deadlineTs) return a.deadlineTs - b.deadlineTs;
      if (Boolean(b.isPending) !== Boolean(a.isPending)) return Number(Boolean(b.isPending)) - Number(Boolean(a.isPending));
      return String(b.id).localeCompare(String(a.id));
    });
}

export function getDesignLarkReport() {
  if (!fs.existsSync(DESIGN_CSV)) {
    return { larkUrl: LARK_URLS.design, stats: { total: 0, completed: 0, incomplete: 0, unassigned: 0, completionRate: 0, byAssignee: [] }, items: [] };
  }
  const rows = parseCsv(fs.readFileSync(DESIGN_CSV, 'utf8')).filter((r) => isOrderContentReady('design', r));
  const items = rows.map((r) => {
    const status = r['Tình trạng'] || 'Chưa bắt đầu';
    const statusLower = status.toLowerCase();
    const isDone = statusLower === 'xong' || statusLower === 'hoàn thành';
    const isPending = statusLower.includes('chờ duyệt');
    const isInProgress = statusLower.includes('đang tiến hành') || statusLower.includes('đang làm');
    const assignee = r['Người nhận order'] || 'Chưa phân công';
    // Deduplicate identical columns (e.g. when 'Text title' and 'Text nội dung' hold the exact same text)
    const rawParts = [];
    for (const col of [r['Text nội dung'], r['Text title'], r['Note']]) {
      const cleaned = String(col || '').trim();
      if (cleaned && !rawParts.some((existing) => existing === cleaned || existing.includes(cleaned))) {
        rawParts.push(cleaned);
      }
    }
    const fullBriefText = rawParts.join('\n\n').trim();
    const briefRaw = fullBriefText.replace(/\s+/g, ' ');
    const deadline = r['Deadline'] || '';
    const dlInfo = parseDeadlineInfo(deadline, isDone);
    const id = r['Design ID'] || '';
    const liveUpd = DRIVE_LIVE_DELIVERABLE_UPDATES[id] || null;
    return {
      id,
      title: (r['Tiêu đề'] || '(Chưa đặt tiêu đề)').replace(/\s+/g, ' ').trim(),
      type: r['Loại nội dung'] || 'Hình ảnh',
      platform: r['Nền tảng'] || '',
      size: r['Kích thước'] || '',
      filesCount: r['Số lượng file'] || '',
      orderDate: r['Ngày order'] || '',
      requester: r['Người order'] || '',
      assignee,
      isUnassigned: !r['Người nhận order'],
      status,
      isDone,
      isPending,
      isInProgress,
      deadline,
      deadlineTs: dlInfo.timestamp,
      daysDiff: dlInfo.daysDiff,
      deadlineState: dlInfo.deadlineState,
      deadlineLabel: dlInfo.deadlineLabel,
      acceptanceUrl: cleanLink(r['Link nghiệm thu']) || liveUpd?.acceptanceUrl || '',
      driveNote: liveUpd?.driveNote || '',
      refUrl: cleanLink(r['Reference'] || r['Ref hình ảnh']),
      sourceTask: r['Task nguồn'] || '',
      fullBrief: fullBriefText,
      briefPreview: briefRaw.length > 220 ? briefRaw.slice(0, 220) + '…' : briefRaw,
    };
  });

  const total = items.length;
  const completed = items.filter((i) => i.isDone).length;
  const pendingApproval = items.filter((i) => i.isPending).length;
  const inProgress = items.filter((i) => i.isInProgress).length;
  const notStarted = items.filter((i) => !i.isDone && !i.isPending && !i.isInProgress).length;
  const incomplete = total - completed;
  const unassigned = items.filter((i) => i.isUnassigned && !i.isDone).length;
  const overdueCount = items.filter((i) => !i.isDone && i.deadlineState === 'overdue').length;
  const dueSoonCount = items.filter((i) => !i.isDone && (i.deadlineState === 'today' || i.deadlineState === 'soon')).length;
  const completionRate = total ? Number(((completed / total) * 100).toFixed(1)) : 0;
  const urgentDeadlines = sortIncompleteByUrgency(items);

  const assigneeMap = new Map();
  for (const item of items) {
    if (!assigneeMap.has(item.assignee)) {
      assigneeMap.set(item.assignee, {
        name: item.assignee,
        total: 0,
        completed: 0,
        pendingApproval: 0,
        inProgress: 0,
        notStarted: 0,
        incomplete: 0,
      });
    }
    const g = assigneeMap.get(item.assignee);
    g.total += 1;
    if (item.isDone) g.completed += 1;
    else {
      g.incomplete += 1;
      if (item.isPending) g.pendingApproval += 1;
      else if (item.isInProgress) g.inProgress += 1;
      else g.notStarted += 1;
    }
  }
  const byAssignee = Array.from(assigneeMap.values())
    .map((g) => ({ ...g, rate: g.total ? Number(((g.completed / g.total) * 100).toFixed(1)) : 0 }))
    .sort((a, b) => b.total - a.total);

  return {
    team: 'Team Thiết Kế',
    larkUrl: LARK_URLS.design,
    updatedAt: getDynamicLarkUpdatedAt(),
    stats: {
      total,
      completed,
      incomplete,
      pendingApproval,
      inProgress,
      notStarted,
      unassigned,
      overdueCount,
      dueSoonCount,
      completionRate,
      byAssignee,
    },
    urgentDeadlines,
    items,
  };
}

export function getMediaLarkReport() {
  if (!fs.existsSync(MEDIA_CSV)) {
    return { larkUrl: LARK_URLS.media, stats: { total: 0, completed: 0, incomplete: 0, pendingApproval: 0, notStarted: 0, unassigned: 0, completionRate: 0, byAssignee: [] }, items: [] };
  }
  const rows = parseCsv(fs.readFileSync(MEDIA_CSV, 'utf8')).filter((r) => isOrderContentReady('media', r));
  const items = rows.map((r) => {
    const status = r['Trạng thái dựng'] || 'Chưa bắt đầu';
    const lower = status.toLowerCase();
    const isDone = lower === 'xong' || lower === 'hoàn thành';
    const isPending = lower.includes('chờ duyệt');
    const assignee = r['Người dựng'] || 'Chưa phân công';
    const deadline = r['Deadline'] || '';
    const dlInfo = parseDeadlineInfo(deadline, isDone);
    const id = r['Media ID'] || '';
    const liveUpd = DRIVE_LIVE_DELIVERABLE_UPDATES[id] || null;
    return {
      id,
      title: (r['Tiêu đề'] || '(Chưa đặt tiêu đề)').replace(/\s+/g, ' ').trim(),
      type: r['Loại nội dung'] || 'Video',
      kbUrl: cleanLink(r['KB order (Gửi link)']),
      shootDate: r['Ngày quay'] || '',
      shooter: r['Người quay'] || '',
      shootStatus: r['Trạng thái quay'] || '',
      assignee,
      isUnassigned: !r['Người dựng'],
      requester: r['Người order'] || '',
      deadline,
      deadlineTs: dlInfo.timestamp,
      daysDiff: dlInfo.daysDiff,
      deadlineState: dlInfo.deadlineState,
      deadlineLabel: dlInfo.deadlineLabel,
      status,
      isDone,
      isPending,
      acceptanceUrl: cleanLink(r['Link nghiệm thu']) || liveUpd?.acceptanceUrl || '',
      driveNote: liveUpd?.driveNote || '',
      sourceTask: r['Task nguồn'] || '',
    };
  });

  const total = items.length;
  const completed = items.filter((i) => i.isDone).length;
  const pendingApproval = items.filter((i) => i.isPending).length;
  const notStarted = items.filter((i) => !i.isDone && !i.isPending).length;
  const incomplete = total - completed;
  const unassigned = items.filter((i) => i.isUnassigned && !i.isDone).length;
  const overdueCount = items.filter((i) => !i.isDone && i.deadlineState === 'overdue').length;
  const dueSoonCount = items.filter((i) => !i.isDone && (i.deadlineState === 'today' || i.deadlineState === 'soon')).length;
  const completionRate = total ? Number(((completed / total) * 100).toFixed(1)) : 0;
  const urgentDeadlines = sortIncompleteByUrgency(items);

  const assigneeMap = new Map();
  for (const item of items) {
    if (!assigneeMap.has(item.assignee)) {
      assigneeMap.set(item.assignee, { name: item.assignee, total: 0, completed: 0, pendingApproval: 0, notStarted: 0, incomplete: 0 });
    }
    const g = assigneeMap.get(item.assignee);
    g.total += 1;
    if (item.isDone) g.completed += 1;
    else {
      g.incomplete += 1;
      if (item.isPending) g.pendingApproval += 1;
      else g.notStarted += 1;
    }
  }
  const byAssignee = Array.from(assigneeMap.values())
    .map((g) => ({ ...g, rate: g.total ? Number(((g.completed / g.total) * 100).toFixed(1)) : 0 }))
    .sort((a, b) => b.total - a.total);

  return {
    team: 'Team Media',
    larkUrl: LARK_URLS.media,
    updatedAt: getDynamicLarkUpdatedAt(),
    stats: { total, completed, incomplete, pendingApproval, notStarted, unassigned, overdueCount, dueSoonCount, completionRate, byAssignee },
    urgentDeadlines,
    items,
  };
}

export function extractLarkTaskCode(rawText) {
  const normalized = String(rawText || '')
    .replace(/\b(?:đê\s*ét|d\s*s)\s*(\d{2,4})\b/gi, 'DS$1')
    .replace(/\b(?:mờ\s*đê|m\s*đê|m\s*d)\s*(\d{3,5})\b/gi, 'MD$1')
    .replace(/\b(?:xê\s*tê|c\s*t)\s*(\d{2,4})\b/gi, 'CT$1');

  const m = normalized.match(/\b(DS|MD|CT)\s*[-_.]?\s*(\d{2,5})\b/i);
  if (!m) return null;
  return `${m[1].toUpperCase()}${m[2]}`;
}

export function getLarkTaskByCode(codeOrText) {
  const code = extractLarkTaskCode(codeOrText) || String(codeOrText || '').trim().toUpperCase();
  if (!code) return null;

  const design = getDesignLarkReport();
  const dItem = design.items.find(
    (i) => i.id.toUpperCase() === code || (i.sourceTask && i.sourceTask.toUpperCase() === code)
  );
  if (dItem) {
    const combinedCheck = `${dItem.size} ${dItem.fullBrief}`.toLowerCase();
    const detectedRatio =
      combinedCheck.includes('1:1') && !combinedCheck.includes('4:5')
        ? '1:1'
        : combinedCheck.includes('9:16') && !combinedCheck.includes('4:5')
          ? '9:16'
          : '4:5';
    const richBrief = [
      `Mã bài Lark: ${dItem.id}${dItem.sourceTask ? ` (Task nguồn: ${dItem.sourceTask})` : ''}`,
      `Tiêu đề: ${dItem.title}`,
      dItem.size ? `Kích thước yêu cầu: ${dItem.size}` : '',
      dItem.refUrl ? `Link ảnh tham khảo (Ref): ${dItem.refUrl}` : '',
      dItem.fullBrief ? `Chi tiết Brief thiết kế từ Lark:\n${dItem.fullBrief}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    return {
      found: true,
      team: 'design',
      code: dItem.id,
      title: dItem.title,
      status: dItem.status,
      assignee: dItem.assignee,
      requester: dItem.requester,
      deadline: dItem.deadline,
      refUrl: dItem.refUrl,
      ratio: detectedRatio,
      fullBrief: richBrief,
      item: dItem,
    };
  }

  const media = getMediaLarkReport();
  const mItem = media.items.find(
    (i) => i.id.toUpperCase() === code || (i.sourceTask && i.sourceTask.toUpperCase() === code)
  );
  if (mItem) {
    const richBrief = [
      `Mã bài Media trên Lark: ${mItem.id}${mItem.sourceTask ? ` (Task nguồn: ${mItem.sourceTask})` : ''}`,
      `Tiêu đề video / motion: ${mItem.title}`,
      `Định dạng: ${mItem.type} (Khung dọc 9:16 chuẩn TikTok/Reels LOORAN)`,
      mItem.kbUrl ? `Link kịch bản gốc (KB Order): ${mItem.kbUrl}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    return {
      found: true,
      team: 'media',
      code: mItem.id,
      title: mItem.title,
      status: mItem.status,
      assignee: mItem.assignee,
      requester: mItem.requester,
      deadline: mItem.deadline,
      refUrl: mItem.kbUrl,
      ratio: '9:16',
      fullBrief: richBrief,
      item: mItem,
    };
  }

  return null;
}

export function getAllLarkReports() {
  return {
    baseUrl: LARK_URLS.base,
    design: getDesignLarkReport(),
    media: getMediaLarkReport(),
  };
}

export function queryLarkReport({ team = 'both', filter = 'all' } = {}) {
  const design = getDesignLarkReport();
  const media = getMediaLarkReport();
  const t = String(team || 'both').toLowerCase();
  const syncedLabel = design.updatedAt;

  if (t.includes('design') || t.includes('thiết kế') || t.includes('tke')) {
    const s = design.stats;
    const assigneeBreakdown = s.byAssignee
      .filter((a) => a.incomplete > 0)
      .map((a) => `${a.name} còn ${a.incomplete} bài`)
      .join(', ');
    const pendingSamples = design.items
      .filter((i) => !i.isDone)
      .slice(0, 4)
      .map((i) => `${i.id} (${i.status})`)
      .join(', ');
    return {
      ok: true,
      navigateTo: 'design',
      openDesignTab: 'report',
      reportFilter: filter,
      reply: `Dạ anh Hiếu, theo dữ liệu Order nội bộ và Sheet Content mới nhất (${syncedLabel}) của Phòng Thiết kế: tổng cộng ${s.total} ấn phẩm đã hoàn thành ${s.completed} bài (${s.completionRate}%), còn ${s.incomplete} bài gồm ${s.pendingApproval} bài chờ duyệt, ${s.inProgress} bài đang tiến hành và ${s.notStarted} bài chưa bắt đầu${assigneeBreakdown ? ` (${assigneeBreakdown})` : ''}${pendingSamples ? `, ví dụ ${pendingSamples}` : ''}. Em mở bảng Báo cáo Deadline cho anh xem nhé!`,
      stats: s,
    };
  }

  if (t.includes('media')) {
    const s = media.stats;
    const assigneeBreakdown = s.byAssignee
      .filter((a) => a.incomplete > 0)
      .map((a) => `${a.name} còn ${a.incomplete} bài`)
      .join(', ');
    const pendingSamples = media.items
      .filter((i) => !i.isDone)
      .slice(0, 4)
      .map((i) => `${i.id} (${i.status})`)
      .join(', ');
    return {
      ok: true,
      navigateTo: 'media',
      openMediaTab: 'report',
      reportFilter: filter,
      reply: `Dạ anh Hiếu, theo dữ liệu Order nội bộ và Sheet Content mới nhất (${syncedLabel}) của Phòng Media: tổng cộng ${s.total} ấn phẩm đã dựng xong ${s.completed} bài (${s.completionRate}%), còn ${s.incomplete} bài gồm ${s.pendingApproval} bài chờ duyệt và ${s.notStarted} bài chưa bắt đầu${assigneeBreakdown ? ` (${assigneeBreakdown})` : ''}${pendingSamples ? `, ví dụ ${pendingSamples}` : ''}. Em mở bảng Báo cáo Deadline trong phòng Media cho anh nhé!`,
      stats: s,
    };
  }

  const ds = design.stats;
  const ms = media.stats;
  return {
    ok: true,
    navigateTo: 'design',
    openDesignTab: 'report',
    reportFilter: filter,
    reply: `Dạ anh Hiếu, dữ liệu Order nội bộ và Sheet Content cập nhật lúc ${syncedLabel}: Phòng Thiết kế đã xong ${ds.completed} trên ${ds.total} ấn phẩm (${ds.completionRate}%), còn ${ds.incomplete} bài (${ds.pendingApproval} chờ duyệt, ${ds.inProgress} đang tiến hành, ${ds.notStarted} chưa bắt đầu). Phòng Media đã xong ${ms.completed} trên ${ms.total} video (${ms.completionRate}%), còn ${ms.incomplete} bài (${ms.pendingApproval} chờ duyệt, ${ms.notStarted} chưa bắt đầu). Em cập nhật ngay trên màn hình cho anh xem nhé!`,
    stats: { design: ds, media: ms },
  };
}

export function getLarkReportPromptSummary() {
  const design = getDesignLarkReport();
  const media = getMediaLarkReport();
  const ds = design.stats;
  const ms = media.stats;

  const designIncomplete = design.items
    .filter((i) => !i.isDone)
    .map((i) => `${i.id}: ${i.title} [${i.status}, ${i.assignee}, DL: ${i.deadline || 'chưa gắn'}]`)
    .join('; ');

  const mediaIncomplete = media.items
    .filter((i) => !i.isDone)
    .map((i) => `${i.id}: ${i.title} [${i.status}, ${i.assignee}, DL: ${i.deadline || 'chưa gắn'}]`)
    .join('; ');

  return `
BÁO CÁO TIẾN ĐỘ ẤN PHẨM TRÊN ORDER NỘI BỘ LUNA & SHEET CONTENT (Đã ngắt Lark · Đồng bộ mới nhất: ${design.updatedAt}):
1. TEAM THIẾT KẾ (Tổng ${ds.total} ấn phẩm):
   - Đã hoàn thành (Xong): ${ds.completed}/${ds.total} (${ds.completionRate}%).
   - Chưa hoàn thành: ${ds.incomplete} ấn phẩm (gồm ${ds.pendingApproval} Chờ duyệt, ${ds.inProgress} Đang tiến hành, ${ds.notStarted} Chưa bắt đầu; ${ds.unassigned} chưa phân công).
   - Theo nhân sự: ${ds.byAssignee.map((a) => `${a.name}: ${a.completed}/${a.total} xong (chờ duyệt ${a.pendingApproval}, đang làm ${a.inProgress}, chưa bắt đầu ${a.notStarted})`).join(' | ')}.
   - Danh sách ${ds.incomplete} bài Thiết kế chưa hoàn thành: ${designIncomplete}.
2. TEAM MEDIA (Tổng ${ms.total} ấn phẩm):
   - Đã hoàn thành (Xong): ${ms.completed}/${ms.total} (${ms.completionRate}%).
   - Chưa hoàn thành: ${ms.incomplete} ấn phẩm (gồm ${ms.pendingApproval} bài Chờ duyệt và ${ms.notStarted} bài Chưa bắt đầu; ${ms.unassigned} bài chưa phân công).
   - Theo nhân sự: ${ms.byAssignee.map((a) => `${a.name}: ${a.completed}/${a.total} xong (chờ duyệt ${a.pendingApproval}, chưa bắt đầu ${a.notStarted})`).join(' | ')}.
   - Danh sách ${ms.incomplete} bài Media chưa hoàn thành: ${mediaIncomplete}.`;
}
