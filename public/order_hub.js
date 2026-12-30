/* Order Hub — nằm trong Phòng Marketing của Luna (Content → Thiết kế · Media), thay thế Lark Base. */
(function () {
  'use strict';

  const STATUSES = ['Chưa bắt đầu', 'Đang tiến hành', 'Chờ duyệt', 'Xong'];
  const CONTENT_ST = ['Chưa có order', 'Chưa bắt đầu', 'Đang triển khai', 'Xong'];
  const LS = { actor: 'luna_order_actor', table: 'luna_order_table', view: 'luna_order_view', scale: 'luna_order_scale', cols: 'luna_order_cols_v6' };
  const SCALES = [0.72, 0.79, 0.86, 0.93, 1, 1.1];
  const ICON = { design: '🎨', media: '🎬', content: '✍️', sheet: '📗' };

  const FIELDS = {
    design: [
      { g: 'Phân loại' },
      { k: 'Loại nội dung', t: 'chips', src: 'types', full: true, noVideo: true },
      { k: 'Nền tảng', t: 'chips', src: 'platforms', full: true },
      { k: 'Kích thước', t: 'text', ph: 'VD: 4:5, 9:16, 1080x1350' },
      { k: 'Số lượng file', t: 'text' },
      { g: 'Giao việc & hạn' },
      { k: 'Ngày order', t: 'date', label: 'Ngày order' },
      { k: 'Người order', t: 'person' },
      { k: 'Người nhận order', t: 'person', label: 'Người nhận (làm)' },
      { k: 'Deadline', t: 'date' },
      { k: 'Tình trạng', t: 'status' },
      { g: 'Nội dung brief' },
      { k: 'Text title', t: 'area', full: true, label: 'Text title (chữ đặt trên ấn phẩm)' },
      { k: 'Text nội dung', t: 'area', full: true, label: 'Nội dung / Brief chi tiết' },
      { k: 'Reference', t: 'reflink', full: true, label: 'Link Ref / Mẫu tham chiếu (Pinterest, Canva, Drive, TikTok...)' },
      { k: 'Ref hình ảnh', t: 'refimg', full: true, label: 'Ảnh Ref (Ctrl+V dán ảnh chụp màn hình · Kéo thả · Tải ảnh · Link ảnh)' },
      { k: 'Note', t: 'area', full: true, label: 'Ghi chú' },
      { g: 'Nghiệm thu & liên kết' },
      { k: 'Link nghiệm thu', t: 'text', full: true, label: 'Link nghiệm thu (Drive)' },
      { k: 'Check đẩy final', t: 'text' },
      { k: 'Task nguồn', t: 'text', label: 'Task nguồn (VD: CT501)' },
    ],
    media: [
      { g: 'Phân loại & kịch bản' },
      { k: 'Loại nội dung', t: 'chips', opts: ['Video', 'Motion'], full: true },
      { k: 'KB order (Gửi link)', t: 'text', full: true, label: 'Kịch bản order (link Google Sheet / Drive)' },
      { k: 'Text nội dung', t: 'area', full: true, label: 'Text nội dung / Kịch bản chi tiết (Thumbnail · Text · Thoại · Cảnh quay)' },
      { k: 'Reference', t: 'reflink', full: true, label: 'Link Ref / Video mẫu tham chiếu (TikTok, Drive, Pinterest...)' },
      { k: 'Ref hình ảnh', t: 'refimg', full: true, label: 'Ảnh Ref / Storyboard (Ctrl+V dán ảnh · Kéo thả · Tải ảnh)' },
      { g: 'Quay' },
      { k: 'Ngày quay', t: 'date' },
      { k: 'Người quay', t: 'person' },
      { k: 'Trạng thái quay', t: 'status' },
      { g: 'Dựng & hạn' },
      { k: 'Ngày order', t: 'date', label: 'Ngày order' },
      { k: 'Người dựng', t: 'person', label: 'Người dựng (làm)' },
      { k: 'Người order', t: 'person' },
      { k: 'Deadline', t: 'date' },
      { k: 'Trạng thái dựng', t: 'status' },
      { g: 'Nghiệm thu & liên kết' },
      { k: 'Link nghiệm thu', t: 'text', full: true, label: 'Link nghiệm thu (Drive)' },
      { k: 'Check đẩy final', t: 'text' },
      { k: 'Task nguồn', t: 'text', label: 'Task nguồn (VD: CT501)' },
    ],
    content: [
      { g: 'Thông tin Content' },
      { k: 'Người order', t: 'person', label: 'Content PIC (người order)' },
      { k: 'Loại nội dung', t: 'select', opts: ['', 'Video', 'Hình ảnh', 'Motion', 'Khác'] },
      { k: 'Pillar', t: 'select', opts: ['', 'Review', 'Branding', 'Viral', 'Repost video'] },
      { k: 'P. Ngày air', t: 'date', label: 'Ngày air dự kiến' },
      { k: 'Nền tảng', t: 'chips', opts: ['TikTok', 'Meta', 'Website', 'Khác'], full: true },
      { k: 'Kênh đăng tải', t: 'chips', opts: ['@looran.official', '@chuyentruocguong', '@looran.thu2', 'Fanpage', 'Instagram', 'Threads', 'Website', 'Khác'], full: true },
      { k: 'Nội dung', t: 'area', full: true, label: 'Nội dung / Kịch bản' },
      { k: 'Reference', t: 'reflink', full: true, label: 'Link Ref / Mẫu tham chiếu' },
      { k: 'Ref hình ảnh', t: 'refimg', full: true, label: 'Ảnh Ref đính kèm (tự động đẩy sang Thiết kế & Media)' },
      { k: 'Note', t: 'area', full: true, label: 'Ghi chú chung' },
      { g: 'Sản xuất & đăng bài' },
      { k: 'VJ PIC', t: 'text' },
      { k: 'Ngày trả demo', t: 'date' },
      { k: 'Link demo', t: 'text', full: true },
      { k: 'Caption', t: 'area', full: true },
      { k: 'Duyệt đăng', t: 'select', opts: ['', 'Có', 'Không'] },
      { k: 'R. Ngày air', t: 'date', label: 'Ngày air thực tế' },
      { k: 'R. Link air', t: 'text', full: true, label: 'Link bài đã air' },
      { g: '🎨 Đẩy sang Thiết kế', toggle: 'Cần thiết kế', defaultOn: true },
      { k: 'Loại thiết kế', t: 'chips', src: 'types', full: true, noVideo: true },
      { k: 'Kích thước', t: 'text', ph: 'VD: 4:5, 9:16' },
      { k: 'Người nhận thiết kế', t: 'person', label: 'Người thiết kế nhận' },
      { k: 'Deadline thiết kế', t: 'date', label: 'Deadline thiết kế *' },
      { k: 'Text title', t: 'area', full: true, label: 'Text title (chữ đặt trên ấn phẩm)' },
      { k: 'Text nội dung', t: 'area', full: true, label: 'Brief cho Thiết kế (trống = dùng "Nội dung")' },
      { g: '🎬 Đẩy sang Media', toggle: 'Cần media' },
      { k: 'Loại media', t: 'chips', opts: ['Video', 'Motion'], full: true },
      { k: 'KB order (Gửi link)', t: 'text', full: true, label: 'Link kịch bản / KB order' },
      { k: 'Người dựng', t: 'person', label: 'Người dựng nhận (Edit PIC)' },
      { k: 'Deadline media', t: 'date', label: 'Deadline media *' },
      { g: 'Order từ sàn TMĐT' },
      { k: 'Sàn (order)', t: 'select', opts: ['', 'Shopee', 'TikTok Shop', 'Lazada', 'Khác'] },
      { k: 'Nhóm công việc', t: 'select', opts: ['', '1. Sản xuất kênh', '2. Order sàn', '3. Phối hợp KOC'] },
      { k: 'Người order (sàn)', t: 'text' },
      { k: 'Sản phẩm (order)', t: 'text' },
      { k: 'Link tham khảo (order)', t: 'text', full: true },
    ],
  };

  let prefs = {};
  try { prefs = JSON.parse(localStorage.getItem(LS.cols) || '{}'); } catch { prefs = {}; }
  const savePrefs = () => localStorage.setItem(LS.cols, JSON.stringify(prefs));

  const S = {
    open: false,
    table: ['design', 'media', 'sheet'].includes(localStorage.getItem(LS.table)) ? localStorage.getItem(LS.table) : 'design',
    view: localStorage.getItem(LS.view) === 'board' ? 'board' : 'table',
    scale: Number(localStorage.getItem(LS.scale)) || 0.86,
    meta: null,
    me: null,
    lastPin: null,
    sheetState: null,
    sheetSyncing: false,
    sheetTeamFilter: '',
    rows: { design: [], media: [], content: [] },
    sig: { design: '', media: '', content: '', sheet: '' },
    f: { q: '', status: '', assignee: '', requester: '', due: '', ready: 'ready', mine: false },
    limit: 100,
    colMenu: false,
    actor: localStorage.getItem(LS.actor) || '',
    drawer: null,
    root: null,
    globals: false,
    pollTimer: null,
    reportTimer: null,
  };

  // ───────── utils ─────────
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plain = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const isContent = () => S.table === 'content';
  const isSheet = () => S.table === 'sheet';
  const T = () => S.meta.tables[isSheet() ? 'design' : S.table];
  const statusCol = () => T().statusCol;
  const assigneeCol = () => T().assigneeCol;
  const stList = () => (isContent() ? CONTENT_ST : STATUSES);
  const applyScale = () => document.documentElement.style.setProperty('--ohs', String(S.scale));
  applyScale();

  async function api(url, body) {
    const opts = body !== undefined ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : undefined;
    const res = await fetch(url, opts);
    let j = {};
    try { j = await res.json(); } catch { /* ignore */ }
    if (!res.ok || j.ok === false) throw new Error(j.error || `Lỗi máy chủ (${res.status})`);
    return j;
  }

  let toastTimer = null;
  function toast(msg, isErr) {
    let el = $('#ohToast');
    if (!el) { el = document.createElement('div'); el.id = 'ohToast'; el.className = 'oh-toast'; document.body.appendChild(el); }
    el.textContent = msg;
    el.classList.toggle('err', Boolean(isErr));
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('on'), isErr ? 5200 : 3200);
  }

  function dl(row) {
    const raw = (row.Deadline || '').trim();
    if (row._status === 'Xong') return { state: 'done', label: raw ? `Xong · ${raw}` : 'Đã xong', ts: -1 };
    const m = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (!m) return { state: 'none', label: raw || 'Chưa gắn hạn', ts: Infinity };
    const due = new Date(+m[3], +m[2] - 1, +m[1]).getTime();
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const diff = Math.round((due - today) / 86400000);
    if (diff < 0) return { state: 'overdue', label: `Quá hạn ${-diff} ngày · ${raw}`, ts: due, diff };
    if (diff === 0) return { state: 'today', label: 'Hạn hôm nay', ts: due, diff };
    if (diff <= 3) return { state: 'soon', label: `Còn ${diff} ngày · ${raw}`, ts: due, diff };
    return { state: 'upcoming', label: `Còn ${diff} ngày · ${raw}`, ts: due, diff };
  }

  function initials(name) {
    const parts = String(name || '').split(' - ')[0].trim().split(/\s+/);
    return ((parts[parts.length - 2] || '')[0] || '') + ((parts[parts.length - 1] || '')[0] || '') || '?';
  }
  const toISODate = (s) => { const m = String(s || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''; };
  const fromISODate = (s) => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; };
  const stIdx = (s) => Math.max(0, STATUSES.indexOf(s));
  const alive = () => Boolean(S.root && S.root.isConnected);
  const locked = () => Boolean(S.me && !S.me.isLocal);
  const isStaff = () => S.me?.role === 'staff';

  // ───────── data ─────────
  async function loadMeta() {
    S.meta = await api('/api/orders/meta');
    try { S.me = await api('/api/auth/me'); } catch { S.me = null; }
    if (locked()) S.actor = S.me.name; // thiết bị từ xa: luôn là đúng người đã đăng nhập
    else if (!S.actor) S.actor = S.meta.members.find((m) => /Lê Hiếu/.test(m)) || '';
  }

  async function loadSheetState() {
    const j = await api('/api/orders/content-sheet/status');
    const items = j.snapshot?.items || [];
    const sig = `${j.snapshot?.syncedAt || ''}:${j.pendingWriteBacks || 0}:${items.map((x) => x.contentId + x.orderId + x.lunaStatus + (x.lunaFinalLink || '')).join('|')}`;
    const changed = sig !== S.sig.sheet;
    S.sheetState = j;
    S.sig.sheet = sig;
    return changed;
  }

  async function loadRows(table) {
    if (table === 'sheet') return loadSheetState();
    const j = await api(`/api/orders/${table}`);
    const tm = S.meta.tables[table];
    const sig = `${j.rows.length}:${j.rows.map((r) => r._id + r._status + (r.Deadline || '') + (r[tm.assigneeCol] || '') + (r._done ?? '')).join('|')}`;
    const changed = sig !== S.sig[table];
    S.rows[table] = j.rows;
    S.sig[table] = sig;
    return changed;
  }
  const loadAll = () => Promise.all(['design', 'media', 'sheet'].map(loadRows));

  function notifyReports() {
    clearTimeout(S.reportTimer);
    S.reportTimer = setTimeout(async () => {
      try {
        const data = await (await fetch('/api/reports/lark')).json();
        window.dispatchEvent(new CustomEvent('luna:reports-updated', { detail: data }));
      } catch { /* ignore */ }
    }, 500);
  }

  // ───────── columns & đồng bộ màu sắc / tên Người order giống Google Sheet Content ─────────
  const GRP_LABELS = {
    'cg-plan': 'PLAN — Theo dõi',
    'cg-coord': 'PLAN — Kế hoạch & phối hợp',
    'cg-prod': 'DO — Sản xuất',
    'cg-md': 'DO — Bàn giao M&D',
  };

  function picBadge(rawName) {
    const n = String(rawName || '').trim();
    if (!n) return '<span class="oh-none">—</span>';
    const k = plain(n);
    const cls = k.includes('ngoc') ? 'p-ngoc'
      : k.includes('dung') ? 'p-dung'
      : k.includes('trang') ? 'p-trang'
      : k.includes('minh') ? 'p-minh'
      : k.includes('doan') ? 'p-doan'
      : 'p-other';
    return `<span class="oh-pic ${cls}" title="Người order (PIC): ${esc(n)}">${esc(n)}</span>`;
  }

  function fmtBadge(rawFmt) {
    const f = String(rawFmt || '').trim();
    if (!f) return '<span class="oh-mut">—</span>';
    const k = plain(f);
    const cls = k.includes('video') ? 'f-video'
      : k.includes('motion') ? 'f-motion'
      : /(anh|hinh|cuon|poster|banner)/.test(k) ? 'f-img'
      : 'f-other';
    return `<span class="oh-fmt ${cls}">${esc(f)}</span>`;
  }

  function buildGroupHeaderRow(cols) {
    const spans = [];
    for (const c of cols) {
      const cg = c.cg || 'cg-plan';
      const prev = spans[spans.length - 1];
      // Không gộp cột sticky (Mã/Tiêu đề) với cột cuộn bên phải để thanh trượt ngang luôn mượt
      const stickyKey = c.stk ? 'stk' : 'scroll';
      if (prev && prev.cg === cg && prev.stickyKey === stickyKey) prev.span++;
      else spans.push({ cg, stickyKey, span: 1, stkFirst: c.stk === 1 });
    }
    return `<tr class="oh-grp-row">${spans.map((g) => `<th colspan="${g.span}" class="${g.cg} ${g.stickyKey === 'stk' ? 'stk stk-1' : ''}">${esc(GRP_LABELS[g.cg] || '')}</th>`).join('')}</tr>`;
  }

  function splitRefTokens(raw) {
    if (!raw) return [];
    return String(raw)
      .split(/[\r\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function classifyRefToken(tok) {
    if (!tok) return null;
    if (tok.startsWith('/api/orders/ref-img/')) {
      return { kind: 'img', src: tok, href: tok, label: 'Ảnh Ref' };
    }
    if (/^https?:\/\//i.test(tok)) {
      if (/\.(png|jpe?g|webp|gif|avif|svg)(\?.*)?$/i.test(tok)) {
        return { kind: 'img', src: tok, href: tok, label: 'Ảnh Ref' };
      }
      const dm = tok.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
      if (dm) {
        return { kind: 'drive-img', src: `https://drive.google.com/thumbnail?id=${dm[1]}&sz=w320`, href: tok, label: '📁 Drive' };
      }
      if (/pinterest\.|pin\.it/i.test(tok)) return { kind: 'link', cls: 'pin', href: tok, label: '📌 Pinterest' };
      if (/canva\./i.test(tok)) return { kind: 'link', cls: 'canva', href: tok, label: '🎨 Canva' };
      if (/chatgpt\.com|openai\.com/i.test(tok)) return { kind: 'link', cls: 'gpt', href: tok, label: '🤖 ChatGPT' };
      if (/tiktok\.com/i.test(tok)) return { kind: 'link', cls: '', href: tok, label: '🎬 TikTok' };
      if (/facebook\.com|fb\.watch/i.test(tok)) return { kind: 'link', cls: '', href: tok, label: '📘 FB Ref' };
      if (/docs\.google\.com\/spreadsheets/i.test(tok)) return { kind: 'link', cls: '', href: tok, label: '📗 Sheet Ref' };
      if (/drive\.google\.com/i.test(tok)) return { kind: 'link', cls: '', href: tok, label: '📁 Drive Ref' };
      if (/magnific\.|freepik\./i.test(tok)) return { kind: 'link', cls: '', href: tok, label: '🖼 Mẫu PSD' };
      return { kind: 'link', cls: '', href: tok, label: '🔗 Link Ref' };
    }
    if (/\.(png|jpe?g|webp|gif)$/i.test(tok)) {
      return { kind: 'larkfile', label: tok };
    }
    return { kind: 'text', label: tok };
  }

  function collectRowRefs(refLinkVal, refImgVal) {
    const seen = new Set();
    const items = [];
    for (const tok of [...splitRefTokens(refImgVal), ...splitRefTokens(refLinkVal)]) {
      if (seen.has(tok)) continue;
      seen.add(tok);
      const info = classifyRefToken(tok);
      if (info) items.push({ raw: tok, ...info });
    }
    return items;
  }

  function refCellHtml(refLinkVal, refImgVal) {
    const items = collectRowRefs(refLinkVal, refImgVal);
    if (!items.length) return '<span class="oh-mut">—</span>';
    const imgs = items.filter((x) => x.kind === 'img' || x.kind === 'drive-img');
    const links = items.filter((x) => x.kind === 'link');
    const larkFiles = items.filter((x) => x.kind === 'larkfile');
    const parts = [];

    for (const im of imgs.slice(0, 3)) {
      parts.push(
        `<img class="oh-refthumb" src="${esc(im.src)}" data-zoom="${esc(im.src)}" data-href="${esc(im.href)}" alt="Ảnh Ref" title="Bấm xem lớn ảnh Ref" loading="lazy" onerror="this.outerHTML='<a class=\\'oh-refpill\\' href=\\'${esc(im.href)}\\' target=\\'_blank\\' rel=\\'noopener\\'>${esc(im.label)} ↗</a>'" />`
      );
    }
    if (imgs.length > 3) parts.push(`<span class="oh-refmore">+${imgs.length - 3}</span>`);

    const maxLinks = imgs.length ? 1 : 2;
    for (const lk of links.slice(0, maxLinks)) {
      parts.push(`<a class="oh-refpill ${lk.cls || ''}" href="${esc(lk.href)}" target="_blank" rel="noopener" title="${esc(lk.href)}">${esc(lk.label)} ↗</a>`);
    }
    if (links.length > maxLinks) parts.push(`<span class="oh-refmore">+${links.length - maxLinks}</span>`);

    if (!imgs.length && !links.length && larkFiles.length) {
      parts.push(`<span class="oh-refpill larkfile" title="Tệp đính kèm cũ trên Lark (${esc(larkFiles.map((x) => x.label).join(', '))}) — mở order và bấm Ctrl+V để dán ảnh trực tiếp">📎 ${larkFiles.length} ảnh Lark</span>`);
    }
    if (!parts.length) {
      return `<span class="oh-ell oh-mut" title="${esc(items.map((x) => x.label).join(', '))}">${esc(items[0].label)}</span>`;
    }
    return `<div class="oh-refcell">${parts.join('')}</div>`;
  }

  function briefTextCell(textVal, linkVal) {
    const cleanTxt = String(textVal || '').replace(/\s+/g, ' ').trim();
    const hasLink = /^https?:/i.test(String(linkVal || '').trim());
    if (cleanTxt && hasLink) {
      return `<span class="oh-ell" title="${esc(textVal)}"><a class="oh-alink" href="${esc(linkVal)}" target="_blank" rel="noopener" style="margin-right:6px">📄 Link ↗</a>${esc(cleanTxt)}</span>`;
    }
    if (cleanTxt) return `<span class="oh-ell" title="${esc(textVal)}">${esc(cleanTxt)}</span>`;
    if (hasLink) return `<a class="oh-alink" href="${esc(linkVal)}" target="_blank" rel="noopener">📄 Mở Brief / KB ↗</a>`;
    return '<span class="oh-mut">Chưa điền text</span>';
  }

  function colDefs() {
    const ac = assigneeCol();
    const stt = { k: 'stt', label: 'STT', w: 46, min: 38, stk: 1, cg: 'cg-plan', cell: (_r, _d, idx) => `<span class="oh-stt">${idx + 1}</span>` };
    const id = { k: 'id', label: 'Mã', w: 72, min: 56, stk: 2, cg: 'cg-plan', cell: (r) => `<span class="oh-id">${esc(r._id)}</span>` };
    const title = { k: 'title', label: 'Tiêu đề', w: 215, min: 120, stk: 3, cg: 'cg-plan', cell: (r) => `<span class="oh-ell t" title="${esc(r['Tiêu đề'])}">${esc(r['Tiêu đề'])}</span>` };
    const ordDateCol = { k: 'orderdate', label: 'Ngày order', w: 94, cg: 'cg-plan', cell: (r) => `<span class="oh-ell oh-mut" title="${esc(r['Ngày order'] || '')}">${esc(r['Ngày order'] || '—')}</span>` };
    const reqPic = { k: 'requester', label: 'PIC Order', w: 90, cg: 'cg-plan', cell: (r) => picBadge(r['Người order']) };
    const fmtCol = { k: 'type', label: 'Format', w: 86, cg: 'cg-coord', cell: (r) => fmtBadge(r['Loại nội dung']) };
    const txt = (k, label, col, w, cg, hide) => ({ k, label, w, cg, hide, cell: (r) => `<span class="oh-ell oh-mut" title="${esc(r[col])}">${esc(r[col] || '—')}</span>` });
    const person = (k, label, col, w, cg, hide) => ({ k, label, w, cg, hide, cell: (r) => (r[col] ? `<span class="oh-ell" title="${esc(r[col])}">${esc(r[col])}</span>` : '<span class="oh-none">—</span>') });
    const designBrief = {
      k: 'brief',
      label: 'Text nội dung / Brief',
      w: 225,
      cg: 'cg-prod',
      cell: (r) => briefTextCell(r['Text nội dung'] || r['Text title'] || '', ''),
    };
    const mediaBrief = {
      k: 'brief',
      label: 'Text nội dung / Kịch bản',
      w: 235,
      cg: 'cg-prod',
      cell: (r) => briefTextCell(r['Text nội dung'] || '', r['KB order (Gửi link)'] || ''),
    };
    const refCol = {
      k: 'ref',
      label: 'Ảnh / Link Ref',
      w: 175,
      cg: 'cg-prod',
      cell: (r) => refCellHtml(r.Reference || r['KB order (Gửi link)'] || '', r['Ref hình ảnh'] || ''),
    };
    const deadline = { k: 'deadline', label: 'Hạn M&D', w: 140, cg: 'cg-md', cell: (r, d) => `<span class="oh-badge ${d.state}">${esc(d.label)}</span>` };
    const assign = { k: 'assignee', label: 'Người làm', w: 150, cg: 'cg-md', cell: (r) => `<select class="oh-assign" data-act="qassign" data-id="${esc(r._id)}">${memberOptions(r[ac], true, '⚠ Chưa phân công')}</select>` };
    const status = { k: 'status', label: 'Trạng thái', w: 122, cg: 'cg-md', cell: (r) => `<select class="oh-st s${stIdx(r._status)}" data-act="qstatus" data-id="${esc(r._id)}">${STATUSES.map((s) => `<option ${s === r._status ? 'selected' : ''}>${s}</option>`).join('')}</select>` };
    const accept = { k: 'accept', label: 'Link Final', w: 96, cg: 'cg-md', cell: (r) => (/^https?:/.test(r['Link nghiệm thu'] || '') ? `<a class="oh-alink" href="${esc(r['Link nghiệm thu'])}" target="_blank" rel="noopener">✅ Final ↗</a>` : '<span class="oh-mut">—</span>') };
    if (S.table === 'design') {
      return [
        stt, id, title, ordDateCol, reqPic,
        fmtCol, txt('platform', 'Nền tảng', 'Nền tảng', 86, 'cg-coord'), txt('source', 'Mã Content', 'Task nguồn', 96, 'cg-coord'), txt('size', 'Kích thước', 'Kích thước', 92, 'cg-coord', true),
        designBrief, refCol,
        assign, deadline, status, accept,
      ];
    }
    if (S.table === 'media') {
      return [
        stt, id, title, ordDateCol, reqPic,
        fmtCol, txt('source', 'Mã Content', 'Task nguồn', 96, 'cg-coord'),
        mediaBrief, refCol, person('shooter', 'Người quay', 'Người quay', 150, 'cg-prod', true), txt('shootst', 'Trạng thái quay', 'Trạng thái quay', 115, 'cg-prod', true),
        assign, deadline, status, accept,
      ];
    }
    return [
      stt, id, title, ordDateCol, person('requester', 'Content PIC', 'Người order', 190), txt('type', 'Loại', 'Loại nội dung', 90), txt('channel', 'Kênh đăng tải', 'Kênh đăng tải', 170), txt('pillar', 'Pillar', 'Pillar', 90), txt('airplan', 'Ngày air dự kiến', 'P. Ngày air', 120),
      { k: 'links', label: 'Đã đẩy sang', w: 330, cell: (r) => (r._links || []).map((l) => `<span class="oh-link ${l.missing ? 'miss' : 's' + stIdx(l.status)}" ${l.missing ? '' : `data-act="golink" data-t="${l.table}" data-id="${esc(l.id)}"`} title="${esc(`${l.title} — ${l.status}${l.assignee ? ' — ' + l.assignee : ''}`)}">${ICON[l.table]} ${esc(l.id)} · ${esc(l.status)}</span>`).join('') || '<span class="oh-none">Chưa có order</span>' },
      { k: 'deadline', label: 'Hạn gần nhất', w: 175, cell: (r, d) => `<span class="oh-badge ${d.state}">${esc(d.label)}</span>` },
      { k: 'progress', label: 'Tiến độ', w: 130, cell: (r) => `<div class="oh-prog"><span>${r._done}/${r._total}</span><i><b style="width:${r._total ? Math.round((r._done / r._total) * 100) : 0}%"></b></i></div>` },
      txt('platform', 'Nền tảng', 'Nền tảng', 110, true),
      txt('approved', 'Duyệt đăng', 'Duyệt đăng', 90, true),
      txt('airdone', 'Ngày air thực tế', 'R. Ngày air', 120, true),
      txt('caption', 'Caption', 'Caption', 220, true),
      txt('demo', 'Link demo', 'Link demo', 160, true),
      txt('created', 'Ngày order', 'Ngày order', 110, true),
    ];
  }
  const tp = () => (prefs[S.table] = prefs[S.table] || { w: {}, hide: null });
  const colW = (c) => Math.max(c.min || 56, tp().w[c.k] || c.w);
  function visibleCols() {
    const defs = colDefs();
    const hide = tp().hide || defs.filter((c) => c.hide).map((c) => c.k);
    return defs.filter((c) => c.stk || !hide.includes(c.k));
  }

  // ───────── filtering ─────────
  function basePoolRows(tableKey = S.table) {
    const list = S.rows[tableKey] || [];
    if (tableKey === 'content') return list;
    const mode = S.f.ready || 'ready';
    if (mode === 'all') return list;
    if (mode === 'incomplete') return list.filter((r) => r._ready === false);
    return list.filter((r) => r._ready !== false);
  }

  function visibleRows() {
    const f = S.f;
    const q = plain(f.q).trim();
    const ac = assigneeCol();
    const rq = T().requesterCol;
    let rows = basePoolRows(S.table).filter((r) => {
      if (f.status && r._status !== f.status) return false;
      if (!isContent()) {
        if (f.assignee === '__none') { if (r[ac] || r._status === 'Xong') return false; }
        else if (f.assignee && r[ac] !== f.assignee) return false;
        if (f.mine && S.actor && r[ac] !== S.actor) return false;
      }
      if (f.requester && r[rq] !== f.requester) return false;
      if (f.due) {
        const d = dl(r);
        if (f.due === 'overdue' && d.state !== 'overdue') return false;
        if (f.due === 'today' && d.state !== 'today') return false;
        if (f.due === 'week' && !(d.diff != null && d.diff >= 0 && d.diff <= 7 && d.state !== 'done')) return false;
        if (f.due === 'none' && d.state !== 'none') return false;
      }
      if (q) {
        const hay = plain([r._id, r['Tiêu đề'], ac && r[ac], r[rq], r['Task nguồn'], r['Loại nội dung'], r['Design IDs'], r['Media IDs']].join(' '));
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const num = (r) => Number(String(r._id).replace(/\D/g, '')) || 0;
    rows = rows.map((r) => ({ r, d: dl(r) }));
    rows.sort((a, b) => {
      const ad = a.r._status === 'Xong';
      const bd = b.r._status === 'Xong';
      if (ad !== bd) return ad ? 1 : -1;
      if (!ad && a.d.ts !== b.d.ts) return a.d.ts === Infinity ? 1 : b.d.ts === Infinity ? -1 : a.d.ts - b.d.ts;
      return num(b.r) - num(a.r);
    });
    return rows;
  }

  function openLightbox(imgSrc, origHref) {
    let lb = $('#ohLightbox');
    if (!lb) return;
    lb.innerHTML = `<img src="${esc(imgSrc)}" alt="Ảnh Ref" />
      <div class="oh-lightbox-bar">
        ${origHref ? `<a class="oh-btn small primary" href="${esc(origHref)}" target="_blank" rel="noopener">↗ Mở ảnh / link gốc</a>` : ''}
        <button class="oh-btn small" data-lb="close">✕ Đóng (Esc)</button>
      </div>`;
    lb.classList.add('on');
  }

  function closeLightbox() {
    $('#ohLightbox')?.classList.remove('on');
  }

  async function compressAndUploadImageFile(file) {
    if (!file || !file.type.startsWith('image/')) throw new Error('Chỉ hỗ trợ tệp hình ảnh (PNG, JPG, WebP, GIF).');
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Không đọc được tệp ảnh.'));
      reader.onload = () => {
        const rawUrl = String(reader.result || '');
        if (file.type === 'image/gif' && rawUrl.length < 1800000) return resolve(rawUrl);
        const img = new Image();
        img.onerror = () => resolve(rawUrl);
        img.onload = () => {
          const maxDim = 1280;
          let { width: w, height: h } = img;
          if (w > maxDim || h > maxDim) {
            if (w >= h) { h = Math.round((h * maxDim) / w); w = maxDim; }
            else { w = Math.round((w * maxDim) / h); h = maxDim; }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          let out = canvas.toDataURL('image/webp', 0.84);
          if (!out.startsWith('data:image/webp')) out = canvas.toDataURL('image/jpeg', 0.84);
          resolve(out);
        };
        img.src = rawUrl;
      };
      reader.readAsDataURL(file);
    });
    return api('/api/orders/ref-img', { dataUrl, name: file.name || 'pasted-ref.webp' });
  }

  function renderRefImgItemsHtml(rawVal) {
    const tokens = splitRefTokens(rawVal);
    if (!tokens.length) return '<div class="oh-mut" style="font-size:.73em">Chưa có ảnh Ref — bấm Ctrl+V để dán ảnh chụp màn hình hoặc bấm “📁 Chọn ảnh”</div>';
    return tokens
      .map((tok, idx) => {
        const info = classifyRefToken(tok);
        if (info && (info.kind === 'img' || info.kind === 'drive-img')) {
          return `<div class="oh-refitem" title="${esc(tok)}">
            <img src="${esc(info.src)}" data-zoom="${esc(info.src)}" data-href="${esc(info.href)}" alt="Ref" />
            <button type="button" data-refrm="${idx}" title="Xóa ảnh này">✕</button>
          </div>`;
        }
        if (info && info.kind === 'link') {
          return `<div class="oh-refitem" title="${esc(tok)}">
            <a class="oh-reflinkcard" href="${esc(info.href)}" target="_blank" rel="noopener">${esc(info.label)}<br/>↗ Mở</a>
            <button type="button" data-refrm="${idx}" title="Xóa link này">✕</button>
          </div>`;
        }
        return `<div class="oh-refitem" title="${esc(tok)}">
          <span class="oh-reflinkcard" style="color:#64748b">📎<br/>${esc(tok.slice(0, 18))}</span>
          <button type="button" data-refrm="${idx}" title="Xóa mục này">✕</button>
        </div>`;
      })
      .join('');
  }

  function updateRefImgFieldValue(zoneEl, nextTokens) {
    if (!zoneEl) return;
    const hidden = $('input[data-k]', zoneEl);
    const grid = $('.oh-refzone-grid', zoneEl);
    if (!hidden || !grid) return;
    hidden.value = nextTokens.join(', ');
    grid.innerHTML = renderRefImgItemsHtml(hidden.value);
  }

  async function handleRefFilesUpload(zoneEl, fileList) {
    const files = Array.from(fileList || []).filter((f) => f.type && f.type.startsWith('image/'));
    if (!files.length || !zoneEl) return;
    const hidden = $('input[data-k]', zoneEl);
    const cur = splitRefTokens(hidden?.value || '');
    toast(`⏳ Đang tải ${files.length} ảnh Ref...`);
    let added = 0;
    for (const f of files) {
      try {
        const res = await compressAndUploadImageFile(f);
        if (res?.url) {
          cur.push(res.url);
          added++;
        }
      } catch (err) {
        toast(err.message, true);
      }
    }
    if (added) {
      updateRefImgFieldValue(zoneEl, cur);
      toast(`✅ Đã đính kèm ${added} ảnh Ref (nhớ bấm Lưu thay đổi)!`);
    }
  }

  // ───────── mount / unmount (nhúng trong Phòng Marketing) ─────────
  function ensureGlobals() {
    if (S.globals) return;
    S.globals = true;
    const scrim = document.createElement('div');
    scrim.className = 'oh-scrim'; scrim.id = 'ohScrim';
    const drawer = document.createElement('aside');
    drawer.className = 'oh-drawer'; drawer.id = 'ohDrawer';
    const modal = document.createElement('div');
    modal.className = 'oh-modal'; modal.id = 'ohModal';
    const lightbox = document.createElement('div');
    lightbox.className = 'oh-lightbox'; lightbox.id = 'ohLightbox';
    document.body.append(scrim, drawer, modal, lightbox);
    scrim.addEventListener('click', () => { closeDrawer(); closeModal(); });
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox || e.target.closest('[data-lb="close"]')) closeLightbox();
    });
    drawer.addEventListener('click', onDrawerClick);
    drawer.addEventListener('paste', (e) => {
      if (!S.drawer) return;
      const items = Array.from(e.clipboardData?.items || []);
      const imgFiles = items.filter((it) => it.type && it.type.startsWith('image/')).map((it) => it.getAsFile()).filter(Boolean);
      if (!imgFiles.length) return;
      const zone = $('.oh-refzone', drawer);
      if (!zone) return;
      e.preventDefault();
      handleRefFilesUpload(zone, imgFiles);
    });
    drawer.addEventListener('dragover', (e) => {
      const zone = e.target.closest?.('.oh-refzone');
      if (zone) { e.preventDefault(); zone.classList.add('drag'); }
    });
    drawer.addEventListener('dragleave', (e) => e.target.closest?.('.oh-refzone')?.classList.remove('drag'));
    drawer.addEventListener('drop', (e) => {
      const zone = e.target.closest?.('.oh-refzone');
      if (!zone) return;
      e.preventDefault();
      zone.classList.remove('drag');
      if (e.dataTransfer?.files?.length) handleRefFilesUpload(zone, e.dataTransfer.files);
    });
    drawer.addEventListener('change', (e) => {
      const tg = e.target.closest?.('input[data-tk]');
      if (tg) tg.closest('.oh-group').classList.toggle('off', !tg.checked);
      if (e.target.matches?.('input[data-reffile]')) {
        const zone = e.target.closest('.oh-refzone');
        handleRefFilesUpload(zone, e.target.files);
        e.target.value = '';
      }
    });
    modal.addEventListener('click', onModalClick);
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !alive()) return;
      if ($('#ohLightbox')?.classList.contains('on')) closeLightbox();
      else if ($('#ohModal').classList.contains('on')) closeModal();
      else if (S.drawer) closeDrawer();
    });
  }

  function mount(container, team) {
    if (!container) return;
    const mappedTeam = team === 'content' ? 'sheet' : team;
    if (['design', 'media', 'sheet'].includes(mappedTeam)) { S.table = mappedTeam; localStorage.setItem(LS.table, mappedTeam); }
    ensureGlobals();
    closeDrawer();
    const root = document.createElement('div');
    root.className = 'oh-root';
    root.innerHTML = '<header class="oh-top" id="ohTop"></header><div class="oh-stats" id="ohStats"></div><div class="oh-bar" id="ohBar"></div><main class="oh-main" id="ohMain"></main>';
    container.innerHTML = '';
    container.appendChild(root);
    S.root = root;
    S.open = true;
    S.colMenu = false;
    root.addEventListener('click', onRootClick);
    root.addEventListener('change', onRootChange);
    root.addEventListener('input', onRootInput);
    root.addEventListener('pointerdown', onPointerDown);
    root.addEventListener('dblclick', onDblClick);
    root.addEventListener('dragstart', onDragStart);
    root.addEventListener('dragend', (e) => e.target.closest?.('.oh-card')?.classList.remove('dragging'));
    root.addEventListener('dragover', (e) => { const c = e.target.closest?.('.oh-col'); if (c) { e.preventDefault(); c.classList.add('over'); } });
    root.addEventListener('dragleave', (e) => e.target.closest?.('.oh-col')?.classList.remove('over'));
    root.addEventListener('drop', onDrop);

    if (S.meta) renderAll(); else $('#ohMain').innerHTML = '<div class="oh-empty">Đang tải Order Hub…</div>';
    (async () => {
      try {
        await loadMeta();
        await loadAll();
        if (S.root === root) renderAll();
      } catch (err) { toast(err.message, true); }
    })();

    clearInterval(S.pollTimer);
    S.pollTimer = setInterval(async () => {
      if (!alive()) { clearInterval(S.pollTimer); S.open = false; return; }
      if (document.hidden || S.drawer || $('#ohModal').classList.contains('on')) return;
      try {
        const res = await Promise.all([loadRows(S.table), S.table !== 'sheet' ? loadRows('sheet') : Promise.resolve(false)]);
        if ((res[0] || res[1]) && alive()) renderAll();
      } catch { /* ignore */ }
    }, 15000);
  }

  function unmount() {
    clearInterval(S.pollTimer);
    S.open = false;
    S.root = null;
    if (S.globals) { closeDrawer(); closeModal(); }
  }

  // ───────── render ─────────
  function memberOptions(selected, withEmpty, emptyLabel) {
    const list = [...S.meta.members];
    if (selected && !list.includes(selected)) list.push(selected);
    return `${withEmpty ? `<option value="">${esc(emptyLabel || '— Chưa chọn —')}</option>` : ''}${list.map((m) => `<option value="${esc(m)}" ${m === selected ? 'selected' : ''}>${esc(m)}</option>`).join('')}`;
  }

  function renderTop() {
    const c = S.meta.counts;
    const n = (k) => (S.rows[k]?.length ? S.rows[k].filter((r) => r._ready !== false).length : c[k] || 0);
    const sheetCount = S.sheetState?.snapshot?.items?.length || 0;
    const sheetUrl = S.sheetState?.config?.sheetUrl || 'https://docs.google.com/spreadsheets/d/1e0jQ704MJihQhJA6yRD-aelAyJdu-RVGNeflO9OdXo8/edit?gid=20270101#gid=20270101&range=Q:W';
    $('#ohTop').innerHTML = `
      <div class="oh-brand"><div class="oh-brand-orb">📝</div><div><strong>Order nội bộ</strong><span>Sheet Content ⇄ Thiết kế · Media</span></div></div>
      <nav class="oh-tabs">
        <button class="oh-tab ${S.table === 'design' ? 'active' : ''}" data-act="tab" data-v="design">🎨 Thiết kế<em>${n('design')}</em></button>
        <button class="oh-tab ${S.table === 'media' ? 'active' : ''}" data-act="tab" data-v="media">🎬 Media<em>${n('media')}</em></button>
        <button class="oh-tab ${S.table === 'sheet' ? 'active' : ''}" data-act="tab" data-v="sheet" title="Đồng bộ 2 chiều định kỳ với file Google Sheet của team Content">📗 Sheet Content<em>${sheetCount}</em></button>
      </nav>
      <input class="oh-search" id="ohSearch" placeholder="🔍 Tìm mã, tiêu đề, người làm..." value="${esc(S.f.q)}" />
      <span class="oh-spacer"></span>
      <span class="oh-zoom" title="Chỉnh cỡ chữ"><button data-act="zoom" data-v="-1">A−</button><button data-act="zoom" data-v="1">A+</button></span>
      <label class="oh-me">Tôi là <select id="ohActor" ${locked() ? 'disabled' : ''}>${memberOptions(S.actor, true, '(chọn tên)')}</select></label>
      <button class="oh-btn" data-act="syncsheet" ${S.sheetSyncing ? 'disabled' : ''} title="Đồng bộ ngay dữ liệu mới từ Google Sheet Content & trả Link nghiệm thu về Cột Q–V">${S.sheetSyncing ? '⏳ Đang đồng bộ...' : '🔄 Đồng bộ Sheet'}</button>
      ${isSheet() ? `<a class="oh-btn primary" href="${esc(sheetUrl)}" target="_blank" rel="noopener">↗ Mở Sheet Content</a>` : `<button class="oh-btn primary" data-act="create">＋ Tạo order</button>`}
      ${isStaff() ? '' : '<button class="oh-btn" data-act="settings" title="Cầu nối Google Sheet Content, Tài khoản, Sao lưu CSV">⚙</button>'}`;
  }

  function renderStats() {
    const rows = basePoolRows(S.table);
    const ac = assigneeCol();
    const f = S.f;
    const cnt = (st) => rows.filter((r) => r._status === st).length;
    const overdue = rows.filter((r) => dl(r).state === 'overdue').length;
    const chip = (cls, num, lbl, act, on) => `<button class="oh-chip ${cls} ${on ? 'active' : ''}" data-act="chip" data-v="${esc(act)}"><strong>${num}</strong><span>${esc(lbl)}</span></button>`;
    let html = chip('', rows.length, isContent() ? 'Phiếu Content' : 'Tất cả order', 'all', !f.status && !f.due && !f.assignee);
    stList().forEach((st, i) => {
      html += chip(st === 'Xong' ? 'ok' : i ? 'hot' : '', cnt(st), st === 'Xong' ? 'Hoàn thành' : st, `s:${st}`, f.status === st);
    });
    html += chip('warn', overdue, 'Quá hạn', 'overdue', f.due === 'overdue');
    if (!isContent()) html += chip('warn', rows.filter((r) => !r[ac] && r._status !== 'Xong').length, 'Chưa phân công', 'unassigned', f.assignee === '__none');
    $('#ohStats').innerHTML = html;
  }

  function colMenuHtml() {
    const defs = colDefs();
    const hide = tp().hide || defs.filter((c) => c.hide).map((c) => c.k);
    return `<div class="oh-colmenu"><h5>Hiện / ẩn cột</h5>${defs.map((c) => `<label class="${c.stk ? 'dis' : ''}"><input type="checkbox" data-col="${c.k}" ${c.stk || !hide.includes(c.k) ? 'checked' : ''} ${c.stk ? 'disabled' : ''}/>${esc(c.label)}</label>`).join('')}<hr/><button class="oh-btn small" data-act="resetcols">↺ Đặt lại độ rộng &amp; cột</button></div>`;
  }

  function renderBar(shown) {
    const rq = T().requesterCol;
    const ac = assigneeCol();
    const people = (col) => [...new Set(S.rows[S.table].map((r) => r[col]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
    const opts = (list, cur) => list.map((p) => `<option value="${esc(p)}" ${p === cur ? 'selected' : ''}>${esc(p)}</option>`).join('');
    const f = S.f;
    const pool = basePoolRows(S.table);
    const hiddenIncompleteCnt = isContent() ? 0 : (S.rows[S.table] || []).filter((r) => r._ready === false).length;
    const tableView = isContent() || S.view === 'table';
    $('#ohBar').innerHTML = `
      ${isContent() ? '' : `<div class="oh-seg"><button class="${S.view === 'table' ? 'active' : ''}" data-act="view" data-v="table">☰ Bảng</button><button class="${S.view === 'board' ? 'active' : ''}" data-act="view" data-v="board">▦ Kanban</button></div>`}
      ${isContent() ? '' : `<select class="oh-sel" data-f="ready" title="Chỉ các task đã điền đủ Tiêu đề + Nội dung/Link Brief mới hiện sang bảng giao việc Thiết kế & Media">
        <option value="ready" ${(f.ready || 'ready') === 'ready' ? 'selected' : ''}>✅ Nội dung: Đủ ND giao việc (${(S.rows[S.table] || []).filter((r) => r._ready !== false).length})</option>
        ${hiddenIncompleteCnt ? `<option value="incomplete" ${f.ready === 'incomplete' ? 'selected' : ''}>⏸ Chưa đủ ND đang ẩn (${hiddenIncompleteCnt})</option><option value="all" ${f.ready === 'all' ? 'selected' : ''}>Tất cả (${S.rows[S.table].length})</option>` : ''}
      </select>`}
      ${isContent() ? '' : `<select class="oh-sel" data-f="assignee"><option value="">Người làm: tất cả</option><option value="__none" ${f.assignee === '__none' ? 'selected' : ''}>⚠ Chưa phân công</option>${opts(people(ac), f.assignee)}</select>`}
      <select class="oh-sel" data-f="requester"><option value="">Người order: tất cả</option>${opts(people(rq), f.requester)}</select>
      <select class="oh-sel" data-f="due">
        <option value="">Hạn: tất cả</option>
        <option value="overdue" ${f.due === 'overdue' ? 'selected' : ''}>Quá hạn</option>
        <option value="today" ${f.due === 'today' ? 'selected' : ''}>Hôm nay</option>
        <option value="week" ${f.due === 'week' ? 'selected' : ''}>Trong 7 ngày</option>
        <option value="none" ${f.due === 'none' ? 'selected' : ''}>Chưa gắn hạn</option>
      </select>
      ${isContent() ? '' : `<button class="oh-btn small ${f.mine ? 'primary' : ''}" data-act="mine" title="Chỉ hiện việc giao cho tên ở ô 'Tôi là'">🙋 Việc của tôi</button>`}
      <button class="oh-btn small" data-act="clear">Xóa lọc</button>
      ${tableView ? `<span class="oh-menuwrap"><button class="oh-btn small ${S.colMenu ? 'on' : ''}" data-act="colmenu" title="Chọn cột hiển thị — kéo mép tiêu đề cột để co giãn">▦ Cột</button>${S.colMenu ? colMenuHtml() : ''}</span>` : ''}
      <span class="oh-count">${shown} / ${pool.length}</span>`;
  }

  function renderTable(rows) {
    const cols = visibleCols();
    const sttw = colW(cols[0]);
    const idw = colW(cols[1]);
    const total = cols.reduce((s, c) => s + colW(c), 0);
    const page = rows.slice(0, S.limit);
    const sc = (c) => [c.cg || 'cg-plan', c.stk ? `stk stk-${c.stk}` : ''].filter(Boolean).join(' ');
    return `<div class="oh-tablewrap"><table class="oh-table" style="width:${total}px;--oh-sttw:${sttw}px;--oh-idw:${idw}px">
      <colgroup>${cols.map((c) => `<col data-k="${c.k}" style="width:${colW(c)}px">`).join('')}</colgroup>
      <thead>${buildGroupHeaderRow(cols)}<tr class="oh-col-row">${cols.map((c) => `<th class="${sc(c)}"><span class="oh-thl">${esc(c.label)}</span><i class="oh-rz" data-rz="${c.k}" title="Kéo để co giãn · bấm đúp để đặt lại"></i></th>`).join('')}</tr></thead>
      <tbody>${page.map(({ r, d }, idx) => `<tr class="oh-row" data-act="open" data-id="${esc(r._id)}">${cols.map((c) => `<td class="${c.stk ? `stk stk-${c.stk}` : ''}">${c.cell(r, d, idx)}</td>`).join('')}</tr>`).join('')}</tbody></table>
      ${rows.length > S.limit ? `<div class="oh-more"><button class="oh-btn" data-act="more">Xem thêm ${Math.min(100, rows.length - S.limit)} (còn ${rows.length - S.limit})</button></div>` : ''}</div>`;
  }

  function renderSheetView() {
    const st = S.sheetState || {};
    const cfg = st.config || {};
    const snap = st.snapshot || {};
    const allItems = Array.isArray(snap.items) ? snap.items : [];
    const q = plain(S.f.q).trim();
    const chip = (cls, num, lbl, act, on) => `<button class="oh-chip ${cls} ${on ? 'active' : ''}" data-act="chip" data-v="${esc(act)}"><strong>${num}</strong><span>${esc(lbl)}</span></button>`;

    const dsCount = allItems.filter((x) => x.team === 'design').length;
    const mdCount = allItems.filter((x) => x.team === 'media').length;
    const readyMdCount = allItems.filter((x) => x.readyForMd !== false && Boolean(x.orderId)).length;
    const waitingMdCount = allItems.length - readyMdCount;
    const doneCount = allItems.filter((x) => x.lunaStatus === 'Xong').length;
    const returnedCount = allItems.filter((x) => Boolean(x.lunaFinalLink || x.sheetFinalV)).length;

    $('#ohStats').innerHTML =
      chip('', allItems.length, 'Tổng Task Content', 'all', !S.f.status && !S.sheetTeamFilter) +
      chip('ok', readyMdCount, '✅ Đủ ND (Đã đẩy M&D)', 's:ready', S.f.status === 'ready') +
      chip('warn', waitingMdCount, '⏸ Chưa đủ ND (Giữ ở Sheet)', 's:incomplete', S.f.status === 'incomplete') +
      chip('hot', dsCount, '🎨 Thiết kế', 'team:design', S.sheetTeamFilter === 'design') +
      chip('hot', mdCount, '🎬 Media', 'team:media', S.sheetTeamFilter === 'media') +
      chip('ok', doneCount, 'Đã Xong', 's:Xong', S.f.status === 'Xong') +
      chip('ok', returnedCount, 'Đã có Link Final', 's:final', S.f.status === 'final');

    const filtered = allItems.filter((it) => {
      const isReadyItem = it.readyForMd !== false && Boolean(it.orderId);
      if (S.sheetTeamFilter && it.team !== S.sheetTeamFilter) return false;
      if (S.f.status === 'ready' && !isReadyItem) return false;
      if (S.f.status === 'incomplete' && isReadyItem) return false;
      if (S.f.status === 'Xong' && it.lunaStatus !== 'Xong') return false;
      if (S.f.status === 'doing' && it.lunaStatus !== 'Đang tiến hành' && it.lunaStatus !== 'Chờ duyệt') return false;
      if (S.f.status === 'final' && !it.lunaFinalLink && !it.sheetFinalV) return false;
      if (q) {
        const hay = plain([it.contentId, it.channel, it.title, it.pic, it.orderId, it.assignee, it.pillar, it.format, it.missingReason].join(' '));
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const bridgeBadge = cfg.hasWebhook
      ? `<span class="oh-badge done">🟢 Đã nối Cầu nối 2 chiều · Tự trả Link Final về Cột V</span>`
      : `<span class="oh-badge soon" ${isStaff() ? '' : 'data-act="settings" style="cursor:pointer"'} title="Bấm ⚙ để dán URL Apps Script (30 giây) giúp Luna tự ghi Mã Order & Link Final về Cột Q–V">🟠 Đọc tự động mỗi ${cfg.intervalMinutes || 2}p · ${st.pendingWriteBacks || 0} mục chờ ghi về Cột Q–V${isStaff() ? '' : ' (Bấm ⚙ cài 30s)'}</span>`;

    $('#ohBar').innerHTML = `
      <span class="oh-mut" style="font-weight:700">📗 ${esc(snap.sheetTitle || '[01.27] Tracking chi tiết')} · Đồng bộ lúc: <b>${esc(snap.syncedAt || 'Đang tải...')}</b></span>
      ${bridgeBadge}
      ${S.f.q || S.f.status || S.sheetTeamFilter ? '<button class="oh-btn small" data-act="clear">Xóa lọc</button>' : ''}
      <span class="oh-count">${filtered.length} / ${allItems.length}</span>`;

    const main = $('#ohMain');
    if (!filtered.length) {
      main.innerHTML = '<div class="oh-empty">Chưa có dòng Cần Order M&amp;D nào khớp bộ lọc. Bấm “🔄 Đồng bộ Sheet” ở góc trên để kéo dữ liệu mới nhất.</div>';
      return;
    }

    main.innerHTML = `<div class="oh-tablewrap"><table class="oh-table" style="width:1576px;--oh-sttw:46px;--oh-idw:96px">
      <colgroup>
        <col style="width:46px"><col style="width:96px"><col style="width:200px"><col style="width:90px"><col style="width:84px"><col style="width:122px"><col style="width:80px"><col style="width:220px"><col style="width:165px"><col style="width:146px"><col style="width:122px"><col style="width:88px"><col style="width:117px">
      </colgroup>
      <thead>
        <tr class="oh-grp-row">
          <th colspan="3" class="cg-plan stk stk-1">PLAN — Theo dõi</th>
          <th colspan="2" class="cg-plan">Ngày &amp; PIC</th>
          <th colspan="2" class="cg-coord">PLAN — Kế hoạch &amp; phối hợp</th>
          <th colspan="2" class="cg-prod">DO — Sản xuất (Text · Ảnh/Link Ref)</th>
          <th colspan="4" class="cg-md">DO — Bàn giao M&amp;D (Q–W)</th>
        </tr>
        <tr class="oh-col-row">
          <th class="cg-plan stk stk-1"><span class="oh-thl">STT</span></th>
          <th class="cg-plan stk stk-2"><span class="oh-thl">CONTENT_ID</span></th>
          <th class="cg-plan stk stk-3"><span class="oh-thl">Title / Hook nội dung</span></th>
          <th class="cg-plan"><span class="oh-thl">Ngày order</span></th>
          <th class="cg-plan"><span class="oh-thl">PIC phụ trách</span></th>
          <th class="cg-coord"><span class="oh-thl">Kênh · Ngày air</span></th>
          <th class="cg-coord"><span class="oh-thl">Format</span></th>
          <th class="cg-prod"><span class="oh-thl">Text nội dung / Link Brief</span></th>
          <th class="cg-prod"><span class="oh-thl">Ảnh / Link Ref</span></th>
          <th class="cg-md"><span class="oh-thl">Ticket M&amp;D (Luna)</span></th>
          <th class="cg-md"><span class="oh-thl">Người làm (M&amp;D)</span></th>
          <th class="cg-md"><span class="oh-thl">Deadline M&amp;D</span></th>
          <th class="cg-md"><span class="oh-thl">Link Final Cột V</span></th>
        </tr>
      </thead>
      <tbody>${filtered.map((it, idx) => {
        const isPushed = it.readyForMd !== false && Boolean(it.orderId);
        const finalUrl = it.lunaFinalLink || it.sheetFinalV || '';
        const finalCell = /^https?:/i.test(finalUrl)
          ? `<a class="oh-alink" href="${esc(finalUrl)}" target="_blank" rel="noopener">${it.writeBackPending ? '⏳ Chờ ghi Cột V ↗' : '✅ Đã trả Final ↗'}</a>`
          : `<span class="oh-mut">${esc(isPushed ? (it.sheetStatusU || 'Chờ bàn giao') : 'Chưa đẩy M&D')}</span>`;
        const ticketCell = isPushed
          ? `<span class="oh-link s${stIdx(it.lunaStatus)}" data-act="golink" data-t="${it.team}" data-id="${esc(it.orderId)}">${ICON[it.team]} ${esc(it.orderId)} · ${esc(it.lunaStatus)}</span>`
          : `<span class="oh-badge soon" title="Task này chưa hiện bên ${it.team === 'design' ? 'Thiết kế' : 'Media'} vì ${esc(it.missingReason || 'chưa đủ nội dung')}. Khi Content điền đủ trên Sheet, Luna sẽ tự đẩy sang ngay!">⏸ ${esc(it.missingReason || 'Chờ đủ ND')}</span>`;
        const rowAct = isPushed
          ? `data-act="golink" data-t="${it.team}" data-id="${esc(it.orderId)}"`
          : `data-act="holdinfo" data-cid="${esc(it.contentId)}" data-pic="${esc(it.pic || '')}" data-why="${esc(it.missingReason || 'Thiếu nội dung')}"`;
        return `<tr class="oh-row" ${rowAct}>
          <td class="stk stk-1"><span class="oh-stt">${idx + 1}</span></td>
          <td class="stk stk-2"><span class="oh-id">${esc(it.contentId)}</span></td>
          <td class="stk stk-3"><span class="oh-ell t ${it.hasRealTitle ? '' : 'oh-mut'}" title="${esc(it.title)}">${esc(it.title)}</span></td>
          <td><span class="oh-ell oh-mut">${esc(it.orderDate || '—')}</span></td>
          <td>${picBadge(it.pic)}</td>
          <td><span class="oh-ell oh-mut" title="${esc(`${it.channel} · Air ${it.airDate}`)}">${esc(it.channel)} · ${esc(it.airDate)}</span></td>
          <td>${fmtBadge(it.format)}</td>
          <td>${briefTextCell(it.textContent || '', it.briefUrl || '')}</td>
          <td>${refCellHtml(it.refLink || it.briefUrl || '', it.refImages || '')}</td>
          <td>${ticketCell}</td>
          <td>${isPushed ? (it.assignee ? `<span class="oh-ell">${esc(it.assignee)}</span>` : '<span class="oh-none">Chưa phân công</span>') : '<span class="oh-mut">—</span>'}</td>
          <td><span class="oh-ell">${esc(it.deadline || '—')}</span></td>
          <td>${finalCell}</td>
        </tr>`;
      }).join('')}</tbody>
    </table></div>`;
  }

  function renderMain() {
    if (!alive()) return;
    if (isSheet()) { renderSheetView(); return; }
    const rows = visibleRows();
    renderStats();
    renderBar(rows.length);
    const main = $('#ohMain');
    if (!rows.length) {
      main.innerHTML = `<div class="oh-empty">Không có ${isContent() ? 'phiếu Content' : 'order'} nào khớp bộ lọc. Bấm “＋” ở góc trên để thêm mới.</div>`;
      return;
    }
    if (isContent() || S.view === 'table') { main.innerHTML = renderTable(rows); return; }
    const ac = assigneeCol();
    main.innerHTML = `<div class="oh-board">${STATUSES.map((st, i) => {
      const all = rows.filter((x) => x.r._status === st);
      const cap = st === 'Xong' && S.f.status !== 'Xong' ? 25 : 200;
      return `<div class="oh-col" data-status="${st}">
        <div class="oh-col-h"><span>${['⏳', '🛠', '👀', '✅'][i]} ${st}</span><em>${all.length}</em></div>
        ${all.slice(0, cap).map(({ r, d }) => `
          <div class="oh-card" draggable="true" data-act="open" data-id="${esc(r._id)}">
            <div class="oh-id">${esc(r._id)}${r['Task nguồn'] ? ` · <span class="oh-mut">${esc(r['Task nguồn'])}</span>` : ''}</div>
            <div class="oh-title">${esc(r['Tiêu đề'])}</div>
            ${r.Reference || r['Ref hình ảnh'] ? `<div style="margin-top:6px">${refCellHtml(r.Reference || '', r['Ref hình ảnh'] || '')}</div>` : ''}
            <div class="oh-card-f"><span class="oh-badge ${d.state}">${esc(d.label)}</span>
              <span class="oh-avatar ${r[ac] ? '' : 'none'}" title="${esc(r[ac] || 'Chưa phân công')}">${r[ac] ? esc(initials(r[ac])) : '!'}</span></div>
          </div>`).join('')}
        ${all.length > cap ? `<div class="oh-sub" style="text-align:center">… và ${all.length - cap} order cũ hơn (lọc “Hoàn thành” để xem)</div>` : ''}
      </div>`;
    }).join('')}</div>`;
  }

  function renderAll() { if (!alive()) return; renderTop(); renderMain(); }

  // ───────── column resize (kéo mép tiêu đề) ─────────
  function onPointerDown(e) {
    const h = e.target.closest('.oh-rz');
    if (!h) return;
    e.preventDefault();
    e.stopPropagation();
    const k = h.dataset.rz;
    const def = colDefs().find((c) => c.k === k);
    const colEl = $(`col[data-k="${k}"]`, S.root);
    const table = $('.oh-table', S.root);
    const startX = e.clientX;
    const startW = colEl.getBoundingClientRect().width;
    h.setPointerCapture(e.pointerId);
    h.classList.add('drag');
    const move = (ev) => {
      const w = Math.max(def.min || 56, Math.round(startW + ev.clientX - startX));
      colEl.style.width = `${w}px`;
      tp().w[k] = w;
      table.style.width = `${$$('col', table).reduce((s, c) => s + parseFloat(c.style.width), 0)}px`;
      if (k === 'stt') table.style.setProperty('--oh-sttw', `${w}px`);
      if (k === 'id') table.style.setProperty('--oh-idw', `${w}px`);
    };
    const up = () => {
      h.removeEventListener('pointermove', move);
      h.removeEventListener('pointerup', up);
      h.classList.remove('drag');
      savePrefs();
    };
    h.addEventListener('pointermove', move);
    h.addEventListener('pointerup', up);
  }

  function onDblClick(e) {
    const h = e.target.closest('.oh-rz');
    if (!h) return;
    delete tp().w[h.dataset.rz];
    savePrefs();
    renderMain();
  }

  // ───────── actions ─────────
  function isFromContentSheet(row) {
    const src = String(row?.['Task nguồn'] || '').trim().toUpperCase();
    return Boolean(src && !/^CT\d+$/i.test(src) && /^[A-Z]{2,6}-\d{4}-\d{1,4}$/.test(src));
  }

  function maybeAskFinalLink(row, fields) {
    if (!row || isSheet() || isContent()) return true;
    const nextStatus = fields[statusCol()];
    if (nextStatus !== 'Xong') return true;
    const curFinal = String(fields['Link nghiệm thu'] ?? row['Link nghiệm thu'] ?? '').trim();
    if (curFinal || !isFromContentSheet(row)) return true;
    const link = prompt(
      `Order ${row._id} thuộc bài "${row['Task nguồn']}" trên Google Sheet Content.\n\nDán Link nghiệm thu (Google Drive) để Luna tự động trả Link Final về thẳng Cột V của Sheet Content cho team Content nhé:`,
      ''
    );
    if (link === null) return false; // hủy chuyển trạng thái nếu bấm Cancel
    if (link.trim()) fields['Link nghiệm thu'] = link.trim();
    return true;
  }

  async function runSheetSyncNow() {
    if (S.sheetSyncing) return;
    S.sheetSyncing = true;
    renderTop();
    try {
      const res = await api('/api/orders/content-sheet/sync', {});
      await loadAll();
      renderAll();
      notifyReports();
      toast(`✅ ${res.summary || 'Đã đồng bộ Google Sheet Content!'}`);
    } catch (err) {
      toast(err.message, true);
    } finally {
      S.sheetSyncing = false;
      if (alive()) renderTop();
    }
  }

  async function quickUpdate(id, fields, okMsg) {
    const row = S.rows[S.table]?.find((r) => r._id === id);
    if (!maybeAskFinalLink(row, fields)) { renderAll(); return; }
    try {
      const j = await api(`/api/orders/${S.table}/${encodeURIComponent(id)}/update`, { fields, actor: S.actor });
      const i = S.rows[S.table].findIndex((r) => r._id === id);
      if (i >= 0) S.rows[S.table][i] = j.row;
      S.sig[S.table] = '';
      loadSheetState().then(() => { if (isSheet()) renderAll(); }).catch(() => {});
      if (S.drawer && S.drawer.id === id) { S.drawer.row = j.row; S.drawer.log = j.log || S.drawer.log; renderDrawer(); }
      renderAll();
      notifyReports();
      const autoNote = isFromContentSheet(j.row) && j.row._status === 'Xong' && j.row['Link nghiệm thu']
        ? ` · Đã đẩy Link Final về Sheet (${j.row['Task nguồn']})`
        : '';
      toast((okMsg || `Đã cập nhật ${id}`) + autoNote);
    } catch (err) {
      toast(err.message, true);
      renderAll();
    }
  }

  function setFilter(patch) { Object.assign(S.f, patch); S.limit = 100; renderMain(); }

  async function switchTable(t) {
    S.table = t;
    localStorage.setItem(LS.table, t);
    S.f = { q: S.f.q, status: '', assignee: '', requester: '', due: '', ready: 'ready', mine: false };
    S.sheetTeamFilter = '';
    S.limit = 100;
    S.colMenu = false;
    renderAll();
    try { await loadRows(t); renderAll(); } catch (err) { toast(err.message, true); }
  }

  async function goOrder(table, id) {
    closeDrawer();
    if (S.table !== table) await switchTable(table);
    openDrawer(id);
  }

  function onRootClick(e) {
    if (S.colMenu && !e.target.closest('.oh-colmenu') && !e.target.closest('[data-act="colmenu"]')) { S.colMenu = false; renderBar(visibleRows().length); }
    const zoomImg = e.target.closest('[data-zoom]');
    if (zoomImg) { e.stopPropagation(); openLightbox(zoomImg.dataset.zoom, zoomImg.dataset.href); return; }
    if (e.target.closest('a')) return;
    const el = e.target.closest('[data-act]');
    if (!el) return;
    if (e.target.closest('select') && el.dataset.act === 'open') return;
    const act = el.dataset.act;
    const v = el.dataset.v;
    if (act === 'tab') switchTable(v);
    else if (act === 'view') { S.view = v; localStorage.setItem(LS.view, v); renderMain(); }
    else if (act === 'colmenu') { S.colMenu = !S.colMenu; renderBar(visibleRows().length); }
    else if (act === 'resetcols') { prefs[S.table] = { w: {}, hide: null }; savePrefs(); renderMain(); }
    else if (act === 'zoom') {
      const i = SCALES.reduce((b, s, k) => (Math.abs(s - S.scale) < Math.abs(SCALES[b] - S.scale) ? k : b), 0);
      S.scale = SCALES[Math.min(SCALES.length - 1, Math.max(0, i + Number(v)))];
      localStorage.setItem(LS.scale, String(S.scale));
      applyScale();
    } else if (act === 'chip') {
      if (v === 'all') { S.sheetTeamFilter = ''; setFilter({ status: '', due: '', assignee: '' }); }
      else if (v.startsWith('team:')) { const tm = v.slice(5); S.sheetTeamFilter = S.sheetTeamFilter === tm ? '' : tm; renderMain(); }
      else if (v === 'overdue') setFilter({ status: '', due: S.f.due === 'overdue' ? '' : 'overdue', assignee: '' });
      else if (v === 'unassigned') setFilter({ status: '', due: '', assignee: S.f.assignee === '__none' ? '' : '__none' });
      else if (v.startsWith('s:')) setFilter({ status: S.f.status === v.slice(2) ? '' : v.slice(2), due: '', assignee: '' });
    } else if (act === 'mine') {
      if (!S.actor) return toast('Chọn tên của anh ở ô “Tôi là” trước nhé.', true);
      setFilter({ mine: !S.f.mine });
    } else if (act === 'clear') { S.sheetTeamFilter = ''; S.f = { q: '', status: '', assignee: '', requester: '', due: '', ready: 'ready', mine: false }; renderAll(); }
    else if (act === 'holdinfo') toast(`⏸ Bài ${el.dataset.cid} (PIC: ${el.dataset.pic || '—'}): ${el.dataset.why} — tạm ẩn khỏi Thiết kế / Media cho tới khi Content điền đủ nội dung trên Sheet.`);
    else if (act === 'syncsheet') runSheetSyncNow();
    else if (act === 'more') { S.limit += 100; renderMain(); }
    else if (act === 'open') openDrawer(el.dataset.id);
    else if (act === 'golink') { e.stopPropagation(); goOrder(el.dataset.t, el.dataset.id); }
    else if (act === 'create') openDrawer(null);
    else if (act === 'settings') openSettings();
  }

  function onRootChange(e) {
    const t = e.target;
    if (t.id === 'ohActor') {
      S.actor = t.value;
      localStorage.setItem(LS.actor, S.actor);
      toast(S.actor ? `Đang thao tác với tên: ${S.actor}` : 'Đã bỏ chọn tên');
      return;
    }
    if (t.dataset.col) {
      const defs = colDefs();
      const hide = new Set(tp().hide || defs.filter((c) => c.hide).map((c) => c.k));
      if (t.checked) hide.delete(t.dataset.col); else hide.add(t.dataset.col);
      tp().hide = [...hide];
      savePrefs();
      renderMain();
      return;
    }
    if (t.dataset.f) { setFilter({ [t.dataset.f]: t.value }); return; }
    if (t.dataset.act === 'qstatus') quickUpdate(t.dataset.id, { [statusCol()]: t.value }, `${t.dataset.id} → ${t.value}`);
    else if (t.dataset.act === 'qassign') quickUpdate(t.dataset.id, { [assigneeCol()]: t.value }, t.value ? `Đã giao ${t.dataset.id} cho ${t.value}` : `Đã bỏ phân công ${t.dataset.id}`);
  }

  let searchTimer = null;
  function onRootInput(e) {
    if (e.target.id !== 'ohSearch') return;
    clearTimeout(searchTimer);
    const val = e.target.value;
    searchTimer = setTimeout(() => { S.f.q = val; S.limit = 100; renderMain(); }, 180);
  }

  function onDragStart(e) {
    const card = e.target.closest?.('.oh-card');
    if (!card) return;
    card.classList.add('dragging');
    e.dataTransfer.setData('text/plain', card.dataset.id);
    e.dataTransfer.effectAllowed = 'move';
  }

  function onDrop(e) {
    const col = e.target.closest?.('.oh-col');
    if (!col) return;
    e.preventDefault();
    $$('.oh-col', S.root).forEach((c) => c.classList.remove('over'));
    const id = e.dataTransfer.getData('text/plain');
    const row = S.rows[S.table].find((r) => r._id === id);
    const st = col.dataset.status;
    if (!row || row._status === st) return;
    const fields = { [statusCol()]: st };
    if (st === 'Đang tiến hành' && !row[assigneeCol()] && S.actor) fields[assigneeCol()] = S.actor;
    quickUpdate(id, fields, `${id} → ${st}`);
  }

  // ───────── drawer ─────────
  function fieldHtml(fd, row) {
    const val = row[fd.k] || '';
    const label = fd.label || fd.k;
    const cls = `oh-f ${fd.full ? 'full' : ''}`;
    const id = `ohf_${fd.k.replace(/\W+/g, '_')}`;
    if (fd.t === 'chips') {
      const list = fd.opts || (S.meta[fd.src] || []).filter((x) => !(fd.noVideo && x === 'Video'));
      const cur = val.split(',').map((x) => x.trim()).filter(Boolean);
      const all = [...list, ...cur.filter((c) => !list.includes(c))];
      return `<div class="${cls}"><label>${esc(label)}</label><div class="oh-chips" data-k="${esc(fd.k)}">${all.map((o) => `<label><input type="checkbox" value="${esc(o)}" ${cur.includes(o) ? 'checked' : ''}/>${esc(o)}</label>`).join('')}</div></div>`;
    }
    if (fd.t === 'select') {
      const o = fd.opts.includes(val) || !val ? fd.opts : [...fd.opts, val];
      return `<div class="${cls}"><label>${esc(label)}</label><select id="${id}" data-k="${esc(fd.k)}">${o.map((s) => `<option value="${esc(s)}" ${s === val ? 'selected' : ''}>${esc(s || '—')}</option>`).join('')}</select></div>`;
    }
    if (fd.t === 'status') {
      const cur = val || STATUSES[0];
      return `<div class="${cls}"><label>${esc(label)}</label><select id="${id}" data-k="${esc(fd.k)}">${STATUSES.map((s) => `<option ${s === cur ? 'selected' : ''}>${s}</option>`).join('')}</select></div>`;
    }
    if (fd.t === 'person') return `<div class="${cls}"><label>${esc(label)}</label><input id="${id}" data-k="${esc(fd.k)}" list="ohMembers" value="${esc(val)}" placeholder="Chọn hoặc gõ tên" /></div>`;
    if (fd.t === 'date') {
      const iso = toISODate(val);
      if (val && !iso) return `<div class="${cls}"><label>${esc(label)}</label><input id="${id}" data-k="${esc(fd.k)}" value="${esc(val)}" /></div>`;
      return `<div class="${cls}"><label>${esc(label)}</label><input type="date" id="${id}" data-k="${esc(fd.k)}" data-date="1" value="${iso}" /></div>`;
    }
    if (fd.t === 'reflink') {
      const pills = splitRefTokens(val)
        .map((tok) => classifyRefToken(tok))
        .filter((x) => x && (x.kind === 'link' || x.kind === 'drive-img' || x.kind === 'img'))
        .map((x) => `<a class="oh-refpill ${x.cls || ''}" href="${esc(x.href)}" target="_blank" rel="noopener">${esc(x.label)} ↗</a>`)
        .join(' ');
      return `<div class="${cls}"><label>${esc(label)}</label><input id="${id}" data-k="${esc(fd.k)}" value="${esc(val)}" placeholder="Dán 1 hoặc nhiều link mẫu (cách nhau bằng dấu phẩy): Pinterest, Canva, Drive, TikTok..." />${pills ? `<div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:3px">${pills}</div>` : ''}</div>`;
    }
    if (fd.t === 'refimg') {
      return `<div class="${cls}"><label>${esc(label)}</label>
        <div class="oh-refzone">
          <input type="hidden" id="${id}" data-k="${esc(fd.k)}" value="${esc(val)}" />
          <div class="oh-refzone-top">
            <span class="oh-refzone-hint">📋 Bấm <b>Ctrl + V</b> để dán ảnh chụp màn hình hoặc kéo thả ảnh vào đây</span>
            <label class="oh-btn small" style="cursor:pointer;margin:0">📁 Chọn ảnh<input type="file" accept="image/*" multiple data-reffile="1" style="display:none" /></label>
          </div>
          <div class="oh-refzone-url">
            <input type="text" data-refurl-in="1" placeholder="Hoặc dán link ảnh / Drive / ChatGPT rồi bấm ＋ Thêm..." style="flex:1" />
            <button type="button" class="oh-btn small" data-d="addrefurl">＋ Thêm link</button>
          </div>
          <div class="oh-refzone-grid">${renderRefImgItemsHtml(val)}</div>
        </div>
      </div>`;
    }
    if (fd.t === 'area') return `<div class="${cls}"><label>${esc(label)}</label><textarea id="${id}" data-k="${esc(fd.k)}">${esc(val)}</textarea></div>`;
    return `<div class="${cls}"><label>${esc(label)}</label><input id="${id}" data-k="${esc(fd.k)}" value="${esc(val)}" placeholder="${esc(fd.ph || '')}" /></div>`;
  }

  function groupsHtml(row, isCreate) {
    const groups = [];
    let cur = null;
    for (const fd of FIELDS[S.table]) {
      if (fd.g) { cur = { ...fd, fields: [] }; groups.push(cur); } else cur.fields.push(fd);
    }
    return groups.map((g) => {
      const on = g.toggle ? (isCreate ? Boolean(g.defaultOn) : row[g.toggle] === 'Có') : true;
      return `<section class="oh-group ${on ? '' : 'off'}" ${g.toggle ? `data-toggle="${esc(g.toggle)}"` : ''}>
        <h4><span>${esc(g.g)}</span>${g.toggle ? `<label><input type="checkbox" data-tk="${esc(g.toggle)}" ${on ? 'checked' : ''}/> Bật</label>` : ''}</h4>
        <div class="oh-grid">${g.fields.map((fd) => fieldHtml(fd, row)).join('')}</div></section>`;
    }).join('');
  }

  function flowButtons(row) {
    const st = row._status;
    const ac = assigneeCol();
    const b = (cls, to, txt) => `<button class="oh-btn small ${cls}" data-d="flow" data-to="${to}">${txt}</button>`;
    if (st === STATUSES[0]) return b('primary', 'Đang tiến hành', `▶ Bắt đầu làm${!row[ac] && S.actor ? ' (nhận việc)' : ''}`);
    if (st === STATUSES[1]) return b('primary', 'Chờ duyệt', '📤 Gửi duyệt');
    if (st === STATUSES[2]) return b('ok', 'Xong', '✅ Duyệt xong') + b('', 'Đang tiến hành', '↩ Trả lại làm tiếp');
    return b('', 'Đang tiến hành', '↩ Mở lại');
  }

  function linksBlock(row) {
    const links = row._links || [];
    return `<div class="oh-sec">Order đã đẩy đi (${row._done}/${row._total} xong)</div>
      <div class="oh-log">${links.map((l) => `<div class="oh-linkrow"><span class="oh-link ${l.missing ? 'miss' : 's' + stIdx(l.status)}">${ICON[l.table]} ${esc(l.id)}</span><span class="t" title="${esc(l.title)}">${esc(l.title)}</span><span class="oh-mut">${esc(l.status)}${l.assignee ? ' · ' + esc(initials(l.assignee)) : ''}${l.deadline ? ' · ' + esc(l.deadline) : ''}</span>${l.missing ? '' : `<button class="oh-btn small" data-d="golink" data-t="${l.table}" data-id="${esc(l.id)}">Mở</button>`}</div>`).join('') || '<div>Chưa có order liên kết.</div>'}</div>
      <div style="display:flex;gap:7px;margin-top:8px"><button class="oh-btn small" data-d="addorder" data-kind="design">＋ Thêm order Thiết kế</button><button class="oh-btn small" data-d="addorder" data-kind="media">＋ Thêm order Media</button></div>`;
  }

  function renderDrawer() {
    const dr = $('#ohDrawer');
    const d = S.drawer;
    if (!d) { dr.classList.remove('on'); if (!$('#ohModal').classList.contains('on')) $('#ohScrim').classList.remove('on'); return; }
    const isCreate = d.mode === 'create';
    const row = d.row;
    const kindLabel = { design: 'Thiết kế', media: 'Media', content: 'Content' }[S.table];
    const logHtml = (d.log || []).map((e) => `<div class="${e.action === 'comment' ? 'c' : ''}"><small>${esc(e.at || '')} · ${esc(e.actor || 'Hệ thống')} · ${esc(({ create: 'tạo', update: 'cập nhật', comment: 'bình luận', delete: 'xóa' })[e.action] || e.action)}</small>${esc(e.detail)}</div>`).join('');
    dr.innerHTML = `
      <datalist id="ohMembers">${S.meta.members.map((m) => `<option value="${esc(m)}"></option>`).join('')}</datalist>
      <div class="oh-dh"><h3>${isCreate ? (isContent() ? '＋ Phiếu Content mới — tự đẩy sang Thiết kế / Media' : `＋ Tạo order ${kindLabel} mới`) : `<span class="oh-id">${esc(row._id)}</span> · ${kindLabel}`}</h3><button class="oh-btn small" data-d="close">✕</button></div>
      <div class="oh-db">
        ${isCreate || isContent() ? '' : `<div class="oh-flow">${flowButtons(row)}</div>`}
        <div class="oh-f full"><label>Tiêu đề *</label><input class="title" data-k="Tiêu đề" value="${esc(row['Tiêu đề'] || '')}" placeholder="${isContent() ? 'Tên bài / chủ đề content' : 'Tên ấn phẩm / video cần làm'}" /></div>
        ${groupsHtml(row, isCreate)}
        ${isCreate ? '' : `${isContent() ? linksBlock(row) : ''}
          <div class="oh-sec">Bình luận &amp; nhật ký</div>
          <div class="oh-comment"><input id="ohCommentInput" placeholder="Viết bình luận / yêu cầu chỉnh sửa..." /><button class="oh-btn small primary" data-d="comment">Gửi</button></div>
          <div class="oh-log">${logHtml || '<div>Chưa có hoạt động nào.</div>'}</div>`}
      </div>
      <div class="oh-df">
        ${isCreate || isStaff() ? '<span></span>' : '<button class="oh-btn small danger" data-d="delete">🗑 Xóa</button>'}
        <div style="display:flex;gap:7px"><button class="oh-btn small" data-d="close">Đóng</button><button class="oh-btn small primary" data-d="save">${isCreate ? (isContent() ? '🚀 Tạo & đẩy order' : '＋ Tạo order') : '💾 Lưu thay đổi'}</button></div>
      </div>`;
    dr.classList.add('on');
    $('#ohScrim').classList.add('on');
  }

  function collect() {
    const dr = $('#ohDrawer');
    // Tự động gộp link ảnh đang gõ dở trong ô "Thêm link" nếu người dùng bấm Lưu ngay mà chưa bấm "＋ Thêm link"
    $$('.oh-refzone', dr).forEach((zone) => {
      const urlIn = $('input[data-refurl-in]', zone);
      const hidden = $('input[data-k]', zone);
      const typed = (urlIn?.value || '').trim();
      if (typed && hidden) {
        const cur = splitRefTokens(hidden.value);
        for (const tok of splitRefTokens(typed)) if (!cur.includes(tok)) cur.push(tok);
        updateRefImgFieldValue(zone, cur);
        urlIn.value = '';
      }
    });
    const orig = S.drawer.row;
    const create = S.drawer.mode === 'create';
    const out = {};
    $$('[data-k]', dr).forEach((el) => {
      const grp = el.closest('.oh-group');
      if (grp && grp.dataset.toggle && grp.classList.contains('off')) return;
      const k = el.dataset.k;
      let v;
      if (el.classList.contains('oh-chips')) v = $$('input:checked', el).map((i) => i.value).join(', ');
      else if (el.dataset.date) v = fromISODate(el.value);
      else v = (el.value || '').trim();
      if (create) { if (v) out[k] = v; } else if (v !== (orig[k] || '')) out[k] = v;
    });
    $$('input[data-tk]', dr).forEach((cb) => {
      const v = cb.checked ? 'Có' : '';
      if (create || v !== (orig[cb.dataset.tk] || '')) out[cb.dataset.tk] = v;
    });
    return out;
  }

  async function openDrawer(id) {
    if (!id) { S.drawer = { mode: 'create', id: null, row: { [T().requesterCol]: S.actor || '' }, log: [] }; renderDrawer(); return; }
    const row = S.rows[S.table].find((r) => r._id === id);
    if (!row) return;
    S.drawer = { mode: 'edit', id, row, log: [] };
    renderDrawer();
    try {
      const j = await api(`/api/orders/${S.table}/${encodeURIComponent(id)}`);
      if (S.drawer && S.drawer.id === id) { S.drawer.row = j.row; S.drawer.log = j.log; renderDrawer(); }
    } catch { /* ignore */ }
  }

  function closeDrawer() { S.drawer = null; if (S.globals) renderDrawer(); }

  async function refreshAfterContent() {
    await loadAll();
    renderAll();
    notifyReports();
  }

  async function onDrawerClick(e) {
    const zoomImg = e.target.closest('[data-zoom]');
    if (zoomImg) { e.stopPropagation(); openLightbox(zoomImg.dataset.zoom, zoomImg.dataset.href); return; }
    const rmBtn = e.target.closest('[data-refrm]');
    if (rmBtn) {
      e.stopPropagation();
      const zone = rmBtn.closest('.oh-refzone');
      const hidden = zone && $('input[data-k]', zone);
      if (hidden) {
        const cur = splitRefTokens(hidden.value);
        cur.splice(Number(rmBtn.dataset.refrm), 1);
        updateRefImgFieldValue(zone, cur);
      }
      return;
    }
    const el = e.target.closest('[data-d]');
    if (!el || !S.drawer) return;
    const a = el.dataset.d;
    const d = S.drawer;
    if (a === 'close') return closeDrawer();
    if (a === 'golink') return goOrder(el.dataset.t, el.dataset.id);
    if (a === 'addrefurl') {
      const zone = el.closest('.oh-refzone');
      const urlIn = zone && $('input[data-refurl-in]', zone);
      const hidden = zone && $('input[data-k]', zone);
      const typed = (urlIn?.value || '').trim();
      if (!typed) return toast('Dán link ảnh hoặc link mẫu vào ô trước nhé.', true);
      const cur = splitRefTokens(hidden?.value || '');
      for (const tok of splitRefTokens(typed)) {
        if (!cur.includes(tok)) cur.push(tok);
      }
      updateRefImgFieldValue(zone, cur);
      urlIn.value = '';
      return;
    }

    if (a === 'save') {
      const fields = collect();
      if (d.mode === 'create') {
        if (!fields['Tiêu đề']) return toast('Cần nhập Tiêu đề.', true);
        try {
          const j = await api(`/api/orders/${S.table}`, { fields, actor: S.actor });
          if (isContent()) {
            const parts = [j.design && `🎨 ${j.design._id}`, j.media && `🎬 ${j.media._id}`].filter(Boolean).join(' + ');
            closeDrawer();
            await refreshAfterContent();
            toast(`Đã tạo ${j.row._id} → tự đẩy sang ${parts}`);
          } else {
            S.rows[S.table].unshift(j.row);
            S.sig[S.table] = '';
            closeDrawer();
            renderAll();
            notifyReports();
            toast(`Đã tạo ${j.row._id}`);
          }
        } catch (err) { toast(err.message, true); }
      } else {
        if (!Object.keys(fields).length) return toast('Chưa có thay đổi nào để lưu.');
        if (isContent()) {
          try {
            const j = await api(`/api/orders/content/${encodeURIComponent(d.id)}/update`, { fields, actor: S.actor });
            S.drawer.row = j.row; S.drawer.log = j.log;
            await refreshAfterContent();
            renderDrawer();
            const msg = [`Đã lưu ${d.id}`];
            if (j.propagated?.length) msg.push(`đồng bộ sang ${j.propagated.join(', ')}`);
            if (j.created?.length) msg.push(`tạo thêm ${j.created.join(', ')}`);
            if (j.skipped?.length) msg.push(`giữ nguyên ${j.skipped.join(', ')} (đã bắt đầu làm)`);
            toast(msg.join(' · '));
          } catch (err) { toast(err.message, true); }
        } else quickUpdate(d.id, fields, `Đã lưu ${d.id}`);
      }
    } else if (a === 'flow') {
      const fields = { [statusCol()]: el.dataset.to };
      if (el.dataset.to === 'Đang tiến hành' && !d.row[assigneeCol()] && S.actor) fields[assigneeCol()] = S.actor;
      quickUpdate(d.id, fields, `${d.id} → ${el.dataset.to}`);
    } else if (a === 'addorder') {
      const kind = el.dataset.kind;
      const title = prompt(`Tên ấn phẩm ${kind === 'design' ? 'thiết kế' : 'media'} bổ sung (để trống = dùng tiêu đề phiếu Content):`, '');
      if (title === null) return;
      try {
        const j = await api(`/api/orders/content/${encodeURIComponent(d.id)}/add-order`, { kind, fields: title.trim() ? { 'Tiêu đề': title.trim() } : {}, actor: S.actor });
        S.drawer.row = j.row; S.drawer.log = j.log;
        await refreshAfterContent();
        renderDrawer();
        toast(`Đã thêm ${j.order._id} vào ${d.id}`);
      } catch (err) { toast(err.message, true); }
    } else if (a === 'comment') {
      const inp = $('#ohCommentInput');
      const text = inp.value.trim();
      if (!text) return;
      try {
        const j = await api(`/api/orders/${S.table}/${encodeURIComponent(d.id)}/comment`, { text, actor: S.actor });
        d.log = j.log;
        renderDrawer();
      } catch (err) { toast(err.message, true); }
    } else if (a === 'delete') {
      let cascade = false;
      if (isContent()) {
        if (!confirm(`Xóa phiếu Content ${d.id} “${d.row['Tiêu đề']}”?`)) return;
        cascade = confirm('Xóa luôn các order Thiết kế / Media liên kết mà CHƯA bắt đầu làm?\n\nOK = xóa kèm · Hủy = giữ lại các order đó');
      } else if (!confirm(`Xóa vĩnh viễn order ${d.id} “${d.row['Tiêu đề']}”?\n(Dữ liệu vẫn còn trong bản sao lưu hằng ngày.)`)) return;
      try {
        await api(`/api/orders/${S.table}/${encodeURIComponent(d.id)}/delete`, { actor: S.actor, cascade });
        closeDrawer();
        await loadAll();
        renderAll();
        notifyReports();
        toast(`Đã xóa ${d.id}`);
      } catch (err) { toast(err.message, true); }
    }
  }

  // ───────── settings modal ─────────
  async function openSettings() {
    await loadMeta();
    await loadSheetState().catch(() => {});
    let act = [];
    try { act = (await api('/api/orders/activity')).items; } catch { /* ignore */ }
    let accounts = [];
    try { accounts = (await api('/api/auth/accounts')).accounts; } catch { /* ignore */ }
    const retired = S.meta.larkRetired;
    const scfg = S.sheetState?.config || {};
    const pendingWb = S.sheetState?.pendingWriteBacks || 0;
    const m = $('#ohModal');
    const pinBox = S.lastPin
      ? `<div class="oh-box green">Tài khoản của <b>${esc(S.lastPin.name)}</b><br/>Đăng nhập: <code style="font-size:1.1em;font-weight:800">${esc(S.lastPin.username)}</code> &nbsp;·&nbsp; PIN: <code style="font-size:1.15em;font-weight:800">${esc(S.lastPin.pin)}</code><br/>Gửi riêng cho họ — Luna sẽ không hiển thị lại PIN.</div>`
      : '';
    S.lastPin = null;
    const sheetBridgeBox = `
      <div class="oh-box ${scfg.hasWebhook ? 'green' : ''}">
        <strong>📗 Đồng bộ 2 chiều Google Sheet Team Content (${scfg.hasWebhook ? 'Đã nối tự trả Link Final' : 'Đang đọc định kỳ mỗi 2 phút'})</strong>
        <p style="margin:5px 0 8px">Luna tự động kéo các dòng <b>Cột R (Cần Order M&amp;D) = Có</b> từ file <b>LOORAN | Content Planning &amp; Reporting</b> về Thiết kế &amp; Media mỗi <b>${scfg.intervalMinutes || 2} phút</b>. Để Luna tự ghi <b>Mã Order (Cột Q, S)</b>, <b>Trạng thái (Cột U)</b> và <b>Link Final nghiệm thu (Cột V)</b> ngược về Sheet 24/7 (hiện có <b>${pendingWb}</b> mục chờ ghi):<br/>
        1️⃣ Bấm <b>Copy mã Apps Script</b> bên dưới → mở file Sheet Content → <i>Tiện ích mở rộng → Apps Script</i> → Dán &amp; Lưu → <i>Triển khai → Tùy chọn triển khai mới → Ứng dụng web (Ai có quyền truy cập: Bất kỳ ai)</i>.<br/>
        2️⃣ Dán link <code>https://script.google.com/macros/s/.../exec</code> vào ô dưới và bấm <b>Lưu &amp; Trả Link ngay</b>.</p>
        <div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:8px">
          <button class="oh-btn small" data-m="copygs">📋 Copy mã Apps Script (30s)</button>
          <a class="oh-btn small" href="${esc(scfg.sheetUrl || 'https://docs.google.com/spreadsheets/d/1e0jQ704MJihQhJA6yRD-aelAyJdu-RVGNeflO9OdXo8/edit?gid=20270101#gid=20270101&range=Q:W')}" target="_blank" rel="noopener">↗ Mở file Google Sheet Content</a>
        </div>
        <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap">
          <input id="ohWebhookUrlInput" value="${esc(scfg.webhookUrl || '')}" placeholder="Dán URL Ứng dụng web Apps Script (https://script.google.com/macros/s/.../exec)" style="flex:1;min-width:240px;padding:7px 11px;border-radius:10px;border:1px solid #cbd5e1;font-size:.82rem" />
          <button class="oh-btn small primary" data-m="savegs">💾 Lưu &amp; Trả Link ngay</button>
        </div>
      </div>`;
    const accountsBox = `
      <div class="oh-box" style="background:#f8fafc;border-color:#e2e8f0">
        <strong>👥 Tài khoản truy cập &amp; Phân quyền Admin</strong>
        <p style="margin:5px 0 8px">Mỗi người có <b>tài khoản + PIN riêng</b>. <b>👑 Admin</b>: toàn quyền sử dụng Luna giống anh Hiếu (mọi phòng ban, báo cáo, cấp tài khoản). <b>👤 Nhân viên</b>: chỉ vào Order nội bộ + xem kênh TikTok. Đổi PIN sẽ đăng xuất các máy cũ của người đó.</p>
        ${pinBox}
        <div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:9px">
          <button class="oh-btn small primary" data-m="newadmin">👑 ＋ Cấp tài khoản Admin mới</button>
          <button class="oh-btn small" data-m="newacct">👤 ＋ Tài khoản Nhân viên mới</button>
        </div>
        <div class="oh-log" style="max-height:260px;overflow:auto">${accounts.map((a) => `<div class="oh-linkrow"><span class="t"><b>${a.role === 'admin' ? '👑 ' : ''}${esc(a.name)}</b>${a.username ? ` &nbsp;<code>${esc(a.username)}</code>` : ''}</span><span class="oh-mut">${a.role === 'admin' ? '<b style="color:#c2410c">Admin</b>' : 'Nhân viên'} · ${a.hasPin ? 'đã kích hoạt' : 'chưa cấp PIN'}</span>${!a.isOwner ? `<button class="oh-btn small" data-m="togglerole" data-n="${esc(a.name)}" data-r="${a.role === 'admin' ? 'staff' : 'admin'}">${a.role === 'admin' ? '⬇ Hạ Nhân viên' : '👑 Lên Admin'}</button>` : ''}<button class="oh-btn small" data-m="setpin" data-n="${esc(a.name)}" data-u="${esc(a.username)}" data-s="${esc(a.suggest)}" data-r="${esc(a.role)}">${a.hasPin ? 'Đổi PIN' : 'Cấp PIN'}</button>${a.hasPin && !a.isOwner ? `<button class="oh-btn small danger" data-m="rmpin" data-n="${esc(a.name)}">Thu hồi</button>` : ''}</div>`).join('') || '<div>Chưa có tài khoản.</div>'}</div>
      </div>`;
    m.innerHTML = `
      <button class="oh-btn small" data-m="close" style="position:absolute;top:14px;right:14px">✕</button>
      <h3>⚙ Quản trị Order nội bộ</h3>
      <p>Order nội bộ là nguồn dữ liệu của Luna. Mọi báo cáo, giọng nói và Dashboard đều đọc từ đây.</p>
      ${sheetBridgeBox}
      <div class="oh-box green">
        <strong>✅ Đã ngắt kết nối Lark — Vận hành 100% theo Sheet Content &amp; Order nội bộ Luna</strong>
        <p style="margin:5px 0 0">Công ty đã đóng Lark${S.meta.retiredAt ? ` (${esc(S.meta.retiredAt)})` : ''}. Toàn bộ order cũ đã hoàn thành trên Lark đã được dọn sạch; Luna hiện tự động kéo order mới từ Google Sheet của team Content và trả trạng thái / Link Final ngược lại.</p>
      </div>
      <div class="oh-box" style="background:#f8fafc;border-color:#e2e8f0">
        <strong>💾 Sao lưu / xuất dữ liệu</strong>
        <p style="margin:5px 0 8px">Tự sao lưu mỗi ngày (60 bản gần nhất) vào <code>data/backups/order_hub</code>. Tải CSV để mở bằng Excel bất cứ lúc nào.</p>
        <a class="oh-btn small" href="/api/orders/export/design" download>⬇ CSV Thiết kế (${S.meta.counts.design})</a>
        <a class="oh-btn small" href="/api/orders/export/media" download>⬇ CSV Media (${S.meta.counts.media})</a>
        <a class="oh-btn small" href="/api/orders/export/content" download>⬇ CSV Content (${S.meta.counts.content || 0})</a>
      </div>
      ${accountsBox}
      <div class="oh-sec">Hoạt động gần đây</div>
      <div class="oh-log">${act.length ? act.slice(0, 25).map((e) => `<div class="${e.action === 'comment' ? 'c' : ''}"><small>${esc(e.at || '')} · ${esc(e.actor || 'Hệ thống')} · ${esc(e.id)}</small>${esc(e.detail)}</div>`).join('') : '<div>Chưa có hoạt động nào.</div>'}</div>
      <div style="text-align:right;margin-top:12px"><button class="oh-btn small" data-m="close">Đóng</button></div>`;
    m.classList.add('on');
    $('#ohScrim').classList.add('on');
  }

  function closeModal() {
    if (!S.globals) return;
    $('#ohModal').classList.remove('on');
    if (!S.drawer) $('#ohScrim').classList.remove('on');
  }

  async function onModalClick(e) {
    const el = e.target.closest('[data-m]');
    if (!el) return;
    if (el.dataset.m === 'close') return closeModal();
    if (el.dataset.m === 'setpin' || el.dataset.m === 'newacct' || el.dataset.m === 'newadmin') {
      const isNewAdmin = el.dataset.m === 'newadmin';
      const targetRole = isNewAdmin ? 'admin' : el.dataset.m === 'newacct' ? 'staff' : (el.dataset.r || '');
      let name = el.dataset.n;
      let username = el.dataset.u || '';
      if (el.dataset.m === 'newacct' || isNewAdmin) {
        name = prompt(
          isNewAdmin
            ? '👑 Họ tên + chức danh người được cấp quyền ADMIN (toàn quyền Luna như anh Hiếu):'
            : 'Họ tên + chức danh nhân viên mới (VD: Nguyễn Văn A - Content Creator):',
          ''
        );
        if (!name || !name.trim()) return;
        name = name.trim();
      }
      if (!username) {
        username = prompt(`Tên tài khoản đăng nhập cho "${name}" (chữ không dấu, số, dấu chấm; 3–30 ký tự):`, el.dataset.s || '');
        if (username === null) return;
        username = username.trim();
      }
      const pin = prompt(`PIN cho tài khoản "${username || 'tự đặt'}" (4–10 chữ số).\nĐể trống = Luna tạo ngẫu nhiên 6 số:`, '');
      if (pin === null) return;
      try {
        const j = await api('/api/auth/set-pin', { name, username, pin: pin.trim(), role: targetRole || undefined });
        S.lastPin = { name: j.name || name, username: j.username, pin: j.pin, role: j.role };
        toast(j.role === 'admin' ? `👑 Đã cấp tài khoản Admin cho ${j.name || name}` : `✅ Đã cấp tài khoản cho ${j.name || name}`);
        openSettings();
      } catch (err) { toast(err.message, true); }
      return;
    }
    if (el.dataset.m === 'togglerole') {
      const nextRole = el.dataset.r === 'admin' ? 'admin' : 'staff';
      const msg = nextRole === 'admin'
        ? `Nâng "${el.dataset.n}" lên quyền ADMIN (dùng toàn bộ Luna như anh Hiếu)?`
        : `Chuyển "${el.dataset.n}" về quyền NHÂN VIÊN (chỉ vào Order nội bộ & xem kênh TikTok)?`;
      if (!confirm(msg)) return;
      try {
        await api('/api/auth/set-role', { name: el.dataset.n, role: nextRole });
        toast(nextRole === 'admin' ? `👑 Đã nâng ${el.dataset.n} lên Admin!` : `Đã chuyển ${el.dataset.n} về Nhân viên.`);
        openSettings();
      } catch (err) { toast(err.message, true); }
      return;
    }
    if (el.dataset.m === 'rmpin') {
      if (!confirm(`Thu hồi quyền truy cập của "${el.dataset.n}"? Họ sẽ bị đăng xuất ngay.`)) return;
      try {
        await api('/api/auth/remove-pin', { name: el.dataset.n });
        toast(`Đã thu hồi ${el.dataset.n}`);
        openSettings();
      } catch (err) { toast(err.message, true); }
      return;
    }
    if (el.dataset.m === 'copygs') {
      try {
        const j = await api('/api/orders/content-sheet/script');
        await navigator.clipboard.writeText(j.script || '');
        toast('✅ Đã copy mã Apps Script! Anh mở Google Sheet Content → Tiện ích mở rộng → Apps Script → Dán vào nhé.');
      } catch (err) { toast(err.message, true); }
      return;
    }
    if (el.dataset.m === 'savegs') {
      const val = ($('#ohWebhookUrlInput')?.value || '').trim();
      try {
        const j = await api('/api/orders/content-sheet/config', { webhookUrl: val });
        await loadAll();
        renderAll();
        toast(j.flush?.sent ? `✅ Đã nối & trả ngay ${j.flush.sent} cập nhật về Google Sheet Content!` : '✅ Đã lưu cấu hình cầu nối Google Sheet Content!');
        openSettings();
      } catch (err) { toast(err.message, true); }
      return;
    }
    if (el.dataset.m === 'retire') {
      const toRetire = el.dataset.v === '1';
      if (toRetire && !confirm('Chuyển hẳn sang Luna?\n\nLuna sẽ KHÔNG đồng bộ từ Lark nữa. Hãy chắc chắn công ty đã dừng dùng Lark và anh đã đồng bộ lần cuối.')) return;
      try {
        await api('/api/orders/retire-lark', { retired: toRetire, actor: S.actor });
        toast(toRetire ? 'Đã chuyển hẳn sang Luna' : 'Đã bật lại đồng bộ Lark');
        openSettings();
      } catch (err) { toast(err.message, true); }
    }
  }

  window.LunaOrderHub = {
    mount,
    unmount,
    // Order nằm trong Phòng Marketing: mọi lệnh "mở order" đều đi vào đó
    open: (team) => window.LunaOpenMarketingOrders?.(team),
    close: () => {},
    isOpen: () => alive(),
  };
})();
