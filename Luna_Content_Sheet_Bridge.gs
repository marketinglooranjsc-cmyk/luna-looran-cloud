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

const LUNA_DEFAULT_GID = 20270101; // Tab: [01.27] Tracking chi tiết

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
    const ss = SpreadsheetApp.getActiveSpreadsheet();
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
    const ss = SpreadsheetApp.getActiveSpreadsheet();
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
    const rowByCid = {};
    for (let r = 0; r < colA.length; r++) {
      const id = String(colA[r][0] || '').trim().toUpperCase();
      if (id && id !== 'CONTENT_ID') rowByCid[id] = r + 1;
    }

    const updates = Array.isArray(body.updates) ? body.updates : [];
    const applied = [];

    for (let i = 0; i < updates.length; i++) {
      const u = updates[i] || {};
      const cid = String(u.contentId || '').trim().toUpperCase();
      const rowNum = rowByCid[cid];
      if (!rowNum) continue;

      // Tự động dò đúng cột theo tên tiêu đề (Mã Order, Mã/Link ticket M&D, Trạng thái nhận M&D, Link Final M&D) — chèn thêm cột cũng không bao giờ lệch!
      if (u.orderId) {
        sheet.getRange(rowNum, colOrderCode1).setValue(u.orderId);
        const curS = String(sheet.getRange(rowNum, colTicket1).getDisplayValue() || '').trim();
        let hasRichLinkS = false;
        try {
          const rtS = sheet.getRange(rowNum, colTicket1).getRichTextValue();
          hasRichLinkS = Boolean(rtS && rtS.getLinkUrl());
        } catch (err) {}
        if (!hasRichLinkS && !/^https?:\/\//i.test(curS)) {
          sheet.getRange(rowNum, colTicket1).setValue(u.orderId);
        }
      }

      if (u.statusU) {
        sheet.getRange(rowNum, colStatusU1).setValue(u.statusU);
      }

      if (u.finalLink) {
        sheet.getRange(rowNum, colFinalLink1).setValue(u.finalLink);
      }

      if (u.statusU === 'Đã nhận final' && u.finalLink) {
        const curM = String(sheet.getRange(rowNum, colProgressM1).getDisplayValue() || '').trim();
        if (curM === 'Chờ M&D') {
          sheet.getRange(rowNum, colProgressM1).setValue('Chờ duyệt');
        }
      }

      applied.push({ contentId: cid, row: rowNum, orderId: u.orderId || '', statusU: u.statusU || '', hasFinal: Boolean(u.finalLink) });
    }

    // Ghi nhận vào tab "Sync & AI Log" nếu có
    if (applied.length > 0) {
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
    }

    SpreadsheetApp.flush();
    return lunaJsonOut_({ ok: true, appliedCount: applied.length, applied: applied });
  } catch (err) {
    return lunaJsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}
