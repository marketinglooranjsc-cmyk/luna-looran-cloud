/**
 * 🌙 LUNA AI × LOORAN CONTENT PLANNING — CẦU NỐI ĐỒNG BỘ 2 CHIỀU (24/7)
 * Cách cài (chỉ làm 1 lần duy nhất trong 30 giây trên file Google Sheet Content):
 *   1. Mở file "LOORAN | Content Planning & Reporting" -> menu Tiện ích mở rộng (Extensions) -> Apps Script
 *   2. Dán toàn bộ đoạn mã này vào cuối file Code.gs (hoặc tạo file mới LunaBridge.gs) -> bấm Lưu (Ctrl+S)
 *   3. Bấm nút "Triển khai" (Deploy) góc phải trên -> "Tùy chọn triển khai mới" (New deployment)
 *   4. Chọn loại: "Ứng dụng web" (Web app)
 *      - Thực thi dưới dạng (Execute as): Tôi (Me)
 *      - Ai có quyền truy cập (Who has access): Bất kỳ ai (Anyone)
 *   5. Bấm "Triển khai" -> Copy đường link "URL ứng dụng web" (https://script.google.com/macros/s/.../exec)
 *      rồi dán vào ô "URL Cầu nối Apps Script" trong Luna (Phòng Marketing -> Order nội bộ -> ⚙).
 */

const LUNA_DEFAULT_SPREADSHEET_ID = '1e0jQ704MJihQhJA6yRD-aelAyJdu-RVGNeflO9OdXo8';
const LUNA_DEFAULT_GID = 20270101; // Tab: [01.27] Tracking chi tiết

function lunaOpenSpreadsheet_(spreadsheetId) {
  try {
    if (spreadsheetId) return SpreadsheetApp.openById(String(spreadsheetId).trim());
  } catch (e) {}
  try {
    const active = SpreadsheetApp.getActiveSpreadsheet();
    if (active) return active;
  } catch (e2) {}
  return SpreadsheetApp.openById(LUNA_DEFAULT_SPREADSHEET_ID);
}

function lunaFindSheetByGid_(ss, gid) {
  const target = Number(gid || LUNA_DEFAULT_GID);
  const sheets = ss.getSheets();
  for (let i = 0; i < sheets.length; i++) {
    if (sheets[i].getSheetId() === target) return sheets[i];
  }
  return ss.getSheetByName('[01.27] Tracking chi tiết') || sheets[0];
}

function lunaJsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function lunaNormHeader_(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function lunaFindColMap_(headerRow) {
  const norm = headerRow.map(lunaNormHeader_);
  const find = function (rx, fb) {
    for (let i = 0; i < norm.length; i++) {
      if (rx.test(norm[i])) return i;
    }
    return fb;
  };
  return {
    progressM: find(/trang thai tien do/, 12),
    linkOrderN: find(/^link order$/, 13),
    linkDraftO: find(/^link draft/, 14),
    orderDateQ: find(/^ngay order$/, 16),
    orderCodeQ: find(/^ma order$/, 17),
    needMDR: find(/can order m&d/, 18),
    ticketS: find(/ticket m&d/, 19),
    deadlineT: find(/deadline nhan m&d/, 20),
    statusU: find(/trang thai nhan m&d/, 21),
    finalLinkV: find(/link final m&d/, 22),
    lateWarnW: find(/canh bao tre m&d/, 23),
    noteAN: find(/^note$/, 40),
  };
}

function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    const ss = lunaOpenSpreadsheet_(params.spreadsheetId);
    const sheet = lunaFindSheetByGid_(ss, params.gid);
    const lastRow = sheet.getLastRow();
    const lastCol = Math.min(sheet.getLastColumn(), 45);
    if (lastRow < 7) return lunaJsonOut_({ ok: true, sheetTitle: sheet.getName(), rows: [] });

    const values = sheet.getRange(1, 1, lastRow, lastCol).getDisplayValues();
    let headerIdx = -1;
    for (let r = 0; r < Math.min(15, values.length); r++) {
      if (String(values[r][0] || '').trim() === 'CONTENT_ID') {
        headerIdx = r;
        break;
      }
    }
    if (headerIdx === -1) return lunaJsonOut_({ ok: false, error: 'Không tìm thấy dòng tiêu đề CONTENT_ID.' });

    const cmap = lunaFindColMap_(values[headerIdx]);
    const dataStartRow = headerIdx + 2; // 1-indexed
    const numRows = lastRow - headerIdx - 1;
    const richStartCol = cmap.linkOrderN + 1;
    const richEndCol = Math.max(cmap.finalLinkV + 1, richStartCol + 1);
    const richWidth = richEndCol - richStartCol + 1;
    const richMN = numRows > 0 ? sheet.getRange(dataStartRow, richStartCol, numRows, richWidth).getRichTextValues() : [];

    const rows = [];
    for (let i = 0; i < numRows; i++) {
      const v = values[headerIdx + 1 + i];
      const cid = String(v[0] || '').trim();
      if (!cid) continue;
      const rt = richMN[i] || [];
      const getUrl = (colZeroIdx, fallback) => {
        try {
          const cellRt = rt[colZeroIdx - cmap.linkOrderN];
          if (cellRt) {
            const direct = cellRt.getLinkUrl();
            if (direct) return direct;
            const runs = cellRt.getRuns();
            for (let k = 0; k < runs.length; k++) {
              const u = runs[k].getLinkUrl();
              if (u) return u;
            }
          }
        } catch (err) {}
        return String(fallback || '').trim();
      };

      rows.push({
        sheetRow: dataStartRow + i,
        contentId: cid,
        channel: v[1] || '',
        airDate: v[2] || '',
        pillar: v[3] || '',
        pic: v[4] || '',
        title: v[5] || '',
        weekAir: v[6] || '',
        occasion: v[7] || '',
        platform: v[8] || '',
        format: v[9] || '',
        kpiType: v[10] || '',
        sourceId: v[11] || '',
        progressM: v[cmap.progressM] || '',
        linkOrderN: getUrl(cmap.linkOrderN, v[cmap.linkOrderN]),
        linkOrderText: v[cmap.linkOrderN] || '',
        linkDraftO: getUrl(cmap.linkDraftO, v[cmap.linkDraftO]),
        orderDateQ: v[cmap.orderDateQ] || '',
        orderCodeQ: v[cmap.orderCodeQ] || '',
        needMDR: v[cmap.needMDR] || '',
        ticketS: getUrl(cmap.ticketS, v[cmap.ticketS]),
        ticketSText: v[cmap.ticketS] || '',
        deadlineT: v[cmap.deadlineT] || '',
        statusU: v[cmap.statusU] || '',
        finalLinkV: getUrl(cmap.finalLinkV, v[cmap.finalLinkV]),
        lateWarnW: v[cmap.lateWarnW] || '',
        noteAN: v[cmap.noteAN] || '',
      });
    }

    return lunaJsonOut_({
      ok: true,
      spreadsheetId: ss.getId(),
      sheetId: sheet.getSheetId(),
      sheetTitle: sheet.getName(),
      rows: rows,
    });
  } catch (err) {
    return lunaJsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doPost(e) {
  const lock = LockService.getDocumentLock();
  try {
    lock.waitLock(15000);
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const ss = lunaOpenSpreadsheet_(body.spreadsheetId);
    const sheet = lunaFindSheetByGid_(ss, body.gid);
    const lastRow = sheet.getLastRow();
    if (lastRow < 8) return lunaJsonOut_({ ok: false, error: 'Sheet chưa có dữ liệu.' });

    const lastCol = Math.min(sheet.getLastColumn(), 45);
    const topRows = sheet.getRange(1, 1, Math.min(15, lastRow), lastCol).getDisplayValues();
    let headerIdx = 6;
    for (let r = 0; r < topRows.length; r++) {
      if (String(topRows[r][0] || '').trim() === 'CONTENT_ID') {
        headerIdx = r;
        break;
      }
    }
    const cmap = lunaFindColMap_(topRows[headerIdx]);
    const colOrderCode1 = cmap.orderCodeQ + 1;
    const colTicket1 = cmap.ticketS + 1;
    const colStatusU1 = cmap.statusU + 1;
    const colFinalLink1 = cmap.finalLinkV + 1;
    const colProgressM1 = cmap.progressM + 1;

    const colA = sheet.getRange(1, 1, lastRow, 1).getDisplayValues();
    const colOrderCodeAll = sheet.getRange(1, colOrderCode1, lastRow, 1).getDisplayValues();
    const colTitleAll = sheet.getRange(1, 6, lastRow, 1).getDisplayValues();
    const rowByCid = {};
    const rowByOrderCode = {};
    for (let r = 0; r < colA.length; r++) {
      const id = String(colA[r][0] || '').trim().toUpperCase();
      if (id && id !== 'CONTENT_ID') rowByCid[id] = r + 1;
      const oc = String(colOrderCodeAll[r][0] || '').trim().toUpperCase();
      if (/^(DS|MD)\d+$/.test(oc) && !rowByOrderCode[oc]) rowByOrderCode[oc] = r + 1;
    }

    const safeSet = function (sh, r, c, val) {
      try {
        sh.getRange(r, c).setValue(val);
        return true;
      } catch (err) {
        return false;
      }
    };

    // Hỗ trợ ghi ngược cả tab "[12.26] Bàn giao Lark" cho các mã CT###
    const sheet1226 = ss.getSheetByName('[12.26] Bàn giao Lark');
    const rowByCt1226 = {};
    let c12Stat1 = 3, c12Demo1 = 14, c12Pic1 = 18, c12EditSt1 = 19;
    if (sheet1226 && sheet1226.getLastRow() >= 6) {
      const lr12 = sheet1226.getLastRow();
      const lc12 = Math.min(sheet1226.getLastColumn(), 26);
      const top12 = sheet1226.getRange(1, 1, Math.min(10, lr12), lc12).getDisplayValues();
      let h12Idx = 4;
      for (let r = 0; r < top12.length; r++) {
        if (String(top12[r][0] || '').trim() === 'Lark Content ID') { h12Idx = r; break; }
      }
      const norm12 = top12[h12Idx].map(lunaNormHeader_);
      for (let c = 0; c < norm12.length; c++) {
        if (norm12[c].indexOf('trang thai (quy trinh)') >= 0) c12Stat1 = c + 1;
        else if (norm12[c] === 'link demo') c12Demo1 = c + 1;
        else if (norm12[c] === 'edit pic') c12Pic1 = c + 1;
        else if (norm12[c] === 'tien do edit') c12EditSt1 = c + 1;
      }
      const colA12 = sheet1226.getRange(1, 1, lr12, 1).getDisplayValues();
      for (let r = 0; r < colA12.length; r++) {
        const ct = String(colA12[r][0] || '').trim().toUpperCase();
        if (/^CT\d+$/.test(ct)) rowByCt1226[ct] = r + 1;
      }
    }

    const updates = Array.isArray(body.updates) ? body.updates : [];
    const applied = [];

    for (let i = 0; i < updates.length; i++) {
      const u = updates[i] || {};
      const cid = String(u.contentId || '').trim().toUpperCase();
      if (!cid) continue;

      // Nhánh 1: Mã CT### thuộc tab "[12.26] Bàn giao Lark"
      if (/^CT\d+$/.test(cid) && sheet1226 && rowByCt1226[cid]) {
        const r12 = rowByCt1226[cid];
        if (u.finalLink) safeSet(sheet1226, r12, c12Demo1, u.finalLink);
        if (u.assignee) {
          const curPic = String(sheet1226.getRange(r12, c12Pic1).getDisplayValue() || '').trim();
          if (!curPic) safeSet(sheet1226, r12, c12Pic1, u.assignee);
        }
        if (u.lunaStatus) safeSet(sheet1226, r12, c12EditSt1, u.lunaStatus);
        if (u.lunaStatus === 'Xong' && u.finalLink) {
          safeSet(sheet1226, r12, c12Stat1, 'Xong');
        }
        applied.push({ contentId: cid, row: r12, orderId: u.orderId || '', statusU: u.lunaStatus || u.statusU || '', hasFinal: Boolean(u.finalLink) });
        continue;
      }

      // Nhánh 2: Tab "[01.27] Tracking chi tiết"
      // QUAN TRỌNG: Không bao giờ ghi mù theo số dòng ROW-<n> (khi Content chèn/xóa dòng sẽ bị lệch sang bài khác như FB-1226-29!)
      let rowNum = rowByCid[cid];
      if (!rowNum && /^ROW-(\d+)$/.test(cid)) {
        const oidUpper = String(u.orderId || '').trim().toUpperCase();
        // 1) Ưu tiên tuyệt đối: tìm đúng dòng đang mang Mã Order này
        if (oidUpper && rowByOrderCode[oidUpper]) {
          rowNum = rowByOrderCode[oidUpper];
        }
        // 2) Nếu chưa có Mã Order trên Sheet -> tìm dòng KHÔNG có CONTENT_ID và khớp tiêu đề
        if (!rowNum && u.title) {
          const wantTitle = lunaNormHeader_(u.title);
          for (let r = headerIdx + 1; r < colA.length; r++) {
            const rowCid = String(colA[r][0] || '').trim();
            if (rowCid) continue;
            const rowTitle = lunaNormHeader_(colTitleAll[r][0] || '');
            if (rowTitle && wantTitle && (rowTitle === wantTitle || rowTitle.indexOf(wantTitle) >= 0 || wantTitle.indexOf(rowTitle) >= 0)) {
              rowNum = r + 1;
              break;
            }
          }
        }
        // 3) Kiểm tra an toàn: nếu vẫn rơi vào dòng đã có CONTENT_ID khác hoặc Mã Order khác -> bỏ qua, tuyệt đối không ghi đè nhầm!
        if (rowNum) {
          const targetCid = String(colA[rowNum - 1][0] || '').trim();
          const targetCode = String(colOrderCodeAll[rowNum - 1][0] || '').trim().toUpperCase();
          if (targetCid || (targetCode && oidUpper && targetCode !== oidUpper)) {
            rowNum = 0;
          }
        }
      }
      if (!rowNum) continue;

      // Tự động dò đúng cột theo tên tiêu đề + dùng safeSet để nếu 1 ô bị khóa bảo vệ thì vẫn ghi được Link Final & Trạng thái M&D!
      if (u.orderId) {
        safeSet(sheet, rowNum, colOrderCode1, u.orderId);
        const curS = String(sheet.getRange(rowNum, colTicket1).getDisplayValue() || '').trim();
        let hasRichLinkS = false;
        try {
          const rtS = sheet.getRange(rowNum, colTicket1).getRichTextValue();
          hasRichLinkS = Boolean(rtS && rtS.getLinkUrl());
        } catch (err) {}
        if (!hasRichLinkS && !/^https?:\/\//i.test(curS)) {
          safeSet(sheet, rowNum, colTicket1, u.orderId);
        }
      }

      if (u.statusU) {
        safeSet(sheet, rowNum, colStatusU1, u.statusU);
      }

      if (u.finalLink) {
        safeSet(sheet, rowNum, colFinalLink1, u.finalLink);
      }

      if (u.statusU === 'Đã nhận final' && u.finalLink) {
        const curM = String(sheet.getRange(rowNum, colProgressM1).getDisplayValue() || '').trim();
        if (curM === 'Chờ M&D') {
          safeSet(sheet, rowNum, colProgressM1, 'Chờ duyệt');
        }
      }

      applied.push({ contentId: cid, row: rowNum, orderId: u.orderId || '', statusU: u.statusU || '', hasFinal: Boolean(u.finalLink) });
    }

    // Ghi nhận vào tab "Sync & AI Log" nếu có (bọc try/catch để không làm hỏng batch nếu tab Log bị bảo vệ)
    if (applied.length > 0) {
      try {
        const logSheet = ss.getSheetByName('Sync & AI Log');
        if (logSheet) {
          const nowStr = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm');
          const detail = applied
            .slice(0, 8)
            .map(function (a) {
              return a.contentId + ' -> ' + (a.orderId || '') + ' [' + (a.statusU || '') + (a.hasFinal ? ' · Đã trả Link Final' : '') + ']';
            })
            .join('; ');
          logSheet.appendRow([
            'LUNA-' + Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'ddMM-HHmm'),
            nowStr,
            'Luna Order Hub (M&D)',
            String(applied.length),
            '0',
            'OK',
            detail + (applied.length > 8 ? ' (+' + (applied.length - 8) + ' dòng khác)' : ''),
            String(body.actor || 'Luna AI'),
          ]);
        }
      } catch (logErr) {}
    }

    SpreadsheetApp.flush();
    return lunaJsonOut_({ ok: true, appliedCount: applied.length, applied: applied });
  } catch (err) {
    return lunaJsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}
