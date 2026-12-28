import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getSettings } from './storage.js';
import { getTikTokDashboardData } from './tiktok_sync.js';
import { dispatchToHostBridge, pushLocalTikTokDataToCloud } from './host_bridge.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const TIKTOK_BIZ_FILE = path.join(DATA_DIR, 'tiktok_business_live.json');
const TIKTOK_STUDIO_FILE = path.join(DATA_DIR, 'tiktok_studio_live.json');
const DEFAULT_AADVID = '7701167826523996181';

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

let pendingExtensionPullRequested = false;
let extensionLastSeenAt = 0;
let pendingWaiters = [];

export function consumePendingExtensionPull() {
  extensionLastSeenAt = Date.now();
  const want = pendingExtensionPullRequested;
  pendingExtensionPullRequested = false;
  return { ok: true, pullRequested: want };
}

function notifyExtensionIngestWaiters(result) {
  const waiters = pendingWaiters;
  pendingWaiters = [];
  for (const w of waiters) {
    clearTimeout(w.timer);
    w.resolve(result);
  }
}

export function getTikTokBusinessData() {
  try {
    if (fs.existsSync(TIKTOK_BIZ_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(TIKTOK_BIZ_FILE, 'utf8'));
      if (parsed && parsed.syncedAt) return parsed;
    }
  } catch {
    // ignore
  }
  return null;
}

export function getTikTokBusinessPromptSummary() {
  const biz = getTikTokBusinessData();
  if (!biz || !biz.syncedAt) return '';
  const t = biz.totals || {};
  const campLines = (biz.campaigns || [])
    .slice(0, 12)
    .map(
      (c) =>
        `  + Chiến dịch "${c.name}" [${c.status || 'Đang theo dõi'}${c.budget ? ` · Ngân sách ${c.budget}` : ''}]: Chi tiêu ${c.spendFormatted || c.spend || '—'}, Hiển thị ${c.impressions || '—'}, CPM ${c.cpm || '—'}, Click ${c.clicks || '—'}, CPC ${c.cpc || '—'}, CTR ${c.ctr || '—'}${c.results ? `, Kết quả: ${c.results}` : ''}${c.roas ? `, ROAS: ${c.roas}` : ''}`
    )
    .join('\n');

  const creativeLines = (biz.topCreatives || [])
    .slice(0, 5)
    .map((cr, i) => `  + Top Creative #${i + 1}: "${cr.title}" — Tỷ lệ xem 6 giây: ${cr.vtr6s || '—'}`)
    .join('\n');

  return `- DỮ LIỆU TIKTOK BUSINESS / TRÌNH QUẢN LÝ QUẢNG CÁO MỚI NHẤT (Business Center: ${biz.businessCenterName || 'CÔNG TY CỔ PHẦN SOLMIRA'}${biz.businessCenterId ? ` · ID ${biz.businessCenterId}` : ''} | Tài khoản QC: ${biz.accountName || 'NEW CHÍNH (LOORAN)'}${biz.accountId ? ` · ID ${biz.accountId}` : ''} | Kỳ: ${biz.periodLabel || 'Mới nhất'} | Đồng bộ lúc ${biz.syncedAt}):
  + Tóm tắt điều hành: ${biz.summary || ''}
  + Chỉ số tổng hợp tài khoản: Tổng chi tiêu chiến dịch ${t.totalSpend || '—'}${t.dashboardSpend7d ? ` (Bảng điều khiển 7 ngày: ${t.dashboardSpend7d})` : ''} | Chi tiêu hôm nay: ${t.todaySpend || '—'} | Số dư khả dụng: ${t.availableBalance || '—'} | Nhóm QC hoạt động: ${t.activeAdGroups || '—'} | Tổng số chiến dịch: ${t.totalCampaignsCount || '—'} | Tổng hiển thị: ${t.impressions || '—'} | CPM TB: ${t.cpm || '—'} | Lượt nhấp điểm đến: ${t.clicks || '—'} | CPC: ${t.cpc || '—'} | CTR: ${t.ctr || '—'}${t.videoViews2s ? ` | Xem video 2s: ${t.videoViews2s}` : ''}${t.videoViews6s ? ` | Xem video 6s: ${t.videoViews6s}` : ''}${t.videoViews100pct ? ` | Xem 100% video: ${t.videoViews100pct}` : ''}.
${campLines}${creativeLines ? `\n${creativeLines}` : ''}`;
}

export async function ingestTikTokBusinessPayload(payload = {}) {
  const syncedAt = formatVnTimestamp(new Date());
  const rawCombined = [
    payload.pageTitle ? `Tiêu đề trang: ${payload.pageTitle}` : '',
    payload.pageUrl ? `URL: ${payload.pageUrl}` : '',
    payload.csvText ? `Dữ liệu CSV:\n${String(payload.csvText).slice(0, 24000)}` : '',
    Array.isArray(payload.tables) && payload.tables.length
      ? `Các dòng bảng biểu trích xuất:\n${JSON.stringify(payload.tables).slice(0, 20000)}`
      : '',
    payload.rawText ? `Văn bản hiển thị trên màn hình:\n${String(payload.rawText).slice(0, 32000)}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  if (!rawCombined.trim() || rawCombined.trim().length < 20) {
    return { ok: false, error: 'Chưa nhận được nội dung dữ liệu từ trang TikTok Business.' };
  }

  const settings = getSettings();
  let structured = null;

  if (settings?.geminiApiKey) {
    const prompt = `Bạn là chuyên gia phân tích dữ liệu TikTok Business Center & TikTok Ads Manager cho Giám đốc anh Hiếu (Thương hiệu LOORAN / CÔNG TY CỔ PHẦN SOLMIRA).
Hãy bóc tách CHÍNH XÁC 100% mọi con số thực tế từ dữ liệu trang TikTok Business & Trình quản lý quảng cáo dưới đây (tuyệt đối không bịa số không có trong dữ liệu; định dạng tiền tệ VNĐ dùng dấu chấm phân cách hàng nghìn kèm " ₫", ví dụ "6.615.756 ₫"):
---
${rawCombined.slice(0, 34000)}
---
Trả về ĐÚNG JSON thuần theo cấu trúc sau:
{
  "businessCenterName": "Tên Business Center nếu có (ví dụ: CÔNG TY CỔ PHẦN SOLMIRA)",
  "businessCenterId": "ID Business Center nếu có (ví dụ: 7671566379510284305)",
  "accountName": "Tên tài khoản quảng cáo (ví dụ: NEW CHÍNH (LOORAN))",
  "accountId": "ID tài khoản quảng cáo (ví dụ: 7701167826523996181)",
  "periodLabel": "Khoảng thời gian báo cáo (ví dụ: 16/12/2026 – 23/12/2026 · 7 ngày qua)",
  "summary": "Tóm tắt điều hành 3-4 câu tiếng Việt tự nhiên, nêu rõ tổng chi tiêu, lượt hiển thị, CPM, lượt xem video 2s/6s, chi tiêu hôm nay, số dư khả dụng và các chiến dịch KOC nổi bật nhất để Luna đọc báo cáo cho anh Hiếu.",
  "totals": {
    "totalSpend": "Tổng chi tiêu bảng chiến dịch (ví dụ: 6.615.756 ₫)",
    "dashboardSpend7d": "Chi tiêu 7 ngày trên Bảng điều khiển kèm % tăng giảm nếu có (ví dụ: 6.392.336 ₫ (+18,12%))",
    "todaySpend": "Chi tiêu của ngày hôm nay nếu có (ví dụ: 130.236 ₫)",
    "availableBalance": "Số dư khả dụng nếu có (ví dụ: 0 ₫)",
    "activeAdGroups": "Số nhóm quảng cáo đang hoạt động (ví dụ: 5 nhóm đang hoạt động)",
    "totalCampaignsCount": "Tổng số chiến dịch (ví dụ: 27 chiến dịch · 6 nháp)",
    "impressions": "Tổng lượt hiển thị (ví dụ: 1.268.343)",
    "clicks": "Tổng lượt nhấp điểm đến (ví dụ: 63)",
    "ctr": "CTR %",
    "cpc": "CPC trung bình (ví dụ: 105.012 ₫)",
    "cpm": "CPM trung bình (ví dụ: 5.216 ₫)",
    "videoViews2s": "Lượt xem video 2 giây kèm % tăng trưởng nếu có (ví dụ: 604.535 (+51,75%))",
    "videoViews6s": "Lượt xem video 6 giây kèm % tăng trưởng nếu có (ví dụ: 304.378 (+72,53%))",
    "videoViews100pct": "Lượt xem 100% video kèm % tăng trưởng nếu có (ví dụ: 9.270 (+25,24%))",
    "conversions": "Tổng chuyển đổi (nếu có)",
    "gmv": "GMV (nếu có)",
    "roas": "ROAS (nếu có)"
  },
  "campaigns": [
    {
      "name": "Tên chiến dịch (sắp xếp theo chi tiêu giảm dần)",
      "status": "Trạng thái / Ngân sách (ví dụ: Đang chạy · NS 200.000 ₫/ngày)",
      "budget": "Ngân sách ngày (ví dụ: 200.000 ₫/ngày)",
      "videos": "Tóm tắt chỉ số phụ: CPM, CPC, Click, Ngân sách",
      "impressionsNum": 0,
      "spendNum": 0,
      "spendFormatted": "Chi tiêu định dạng VNĐ (ví dụ: 1.062.695 ₫)",
      "impressions": "Lượt hiển thị (ví dụ: 253.592)",
      "cpm": "CPM (ví dụ: 4.191 ₫)",
      "clicks": "Click",
      "ctr": "CTR",
      "cpc": "CPC",
      "results": "Kết quả / View",
      "roas": ""
    }
  ],
  "topCreatives": [
    {
      "title": "Caption rút gọn của video quảng cáo hiệu suất cao",
      "vtr6s": "Tỷ lệ xem 6 giây (ví dụ: 40,48%)"
    }
  ],
  "highlights": [
    "4 đến 5 nhận định điều hành quan trọng nhất kèm con số chính xác từ dữ liệu TikTok Business vừa lấy"
  ]
}`;

    try {
      const model = settings.geminiModel || 'gemini-2.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(settings.geminiApiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.12, responseMimeType: 'application/json' },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const txt = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
        structured = JSON.parse(txt.replace(/^```json\s*/i, '').replace(/```$/i, '').trim());
      }
    } catch (err) {
      console.warn('[TikTokBusiness] Gemini parse fallback:', err.message);
    }
  }

  const saved = {
    syncedAt,
    source: payload.source || 'coccoc-uia-direct',
    pageUrl: payload.pageUrl || '',
    businessCenterName: structured?.businessCenterName || 'CÔNG TY CỔ PHẦN SOLMIRA',
    businessCenterId: structured?.businessCenterId || '7671566379510284305',
    accountName: structured?.accountName || 'NEW CHÍNH (LOORAN)',
    accountId: structured?.accountId || DEFAULT_AADVID,
    periodLabel: structured?.periodLabel || `Cập nhật ${syncedAt}`,
    summary:
      structured?.summary ||
      `Đã đồng bộ dữ liệu TikTok Business mới nhất lúc ${syncedAt} từ trình duyệt Cốc Cốc của anh Hiếu.`,
    totals: structured?.totals || {},
    campaigns: Array.isArray(structured?.campaigns) ? structured.campaigns : [],
    topCreatives: Array.isArray(structured?.topCreatives) ? structured.topCreatives : [],
    highlights: Array.isArray(structured?.highlights) ? structured.highlights : [],
  };

  const isLoginOrLandingOnly =
    /log in to tiktok for business|đăng nhập tiktok|sign up now|create an ad/i.test(rawCombined) &&
    !/aadvid=|chiến dịch|campaign|business center|tài khoản quảng cáo|ad account/i.test(rawCombined);

  const hasRealMetrics =
    !isLoginOrLandingOnly &&
    ((Array.isArray(saved.campaigns) && saved.campaigns.length > 0) ||
      Boolean(saved.totals?.totalSpend && !/^0(\s*₫|\s*đ|\s*vnd)?$/i.test(String(saved.totals.totalSpend).trim())) ||
      Boolean(saved.totals?.impressions && !/^0$/.test(String(saved.totals.impressions).trim())));

  if (!hasRealMetrics) {
    return {
      ok: false,
      error:
        'Chưa đọc được bảng số liệu chiến dịch từ TikTok Business trên Cốc Cốc. Anh Hiếu giữ Cốc Cốc đang mở đăng nhập TikTok Business rồi bấm cập nhật lại giúp em nhé!',
    };
  }

  fs.writeFileSync(TIKTOK_BIZ_FILE, JSON.stringify(saved, null, 2), 'utf8');

  // Merge live campaign rows & totals directly into TikTok Dashboard's Ads tab!
  try {
    const curDash = getTikTokDashboardData();
    const rawTotalSpendNum =
      Number(String(saved.totals?.totalSpend || '0').replace(/[^\d]/g, '')) ||
      (saved.campaigns || []).reduce((s, c) => s + (Number(c.spendNum) || 0), 0);

    const mappedCampaigns =
      saved.campaigns.length > 0
        ? saved.campaigns.slice(0, 14).map((c) => {
            const sp = Number(c.spendNum) || Number(String(c.spendFormatted || '0').replace(/[^\d]/g, '')) || 0;
            const pct = rawTotalSpendNum > 0 ? Number(((sp / rawTotalSpendNum) * 100).toFixed(1)) : 0;
            const detailParts = [
              c.budget ? `NS: ${c.budget}` : c.status || '',
              c.cpm ? `CPM: ${c.cpm}` : '',
              c.clicks && String(c.clicks) !== '0' ? `Click: ${c.clicks}` : '',
              c.cpc && !/^0\b/.test(String(c.cpc)) ? `CPC: ${c.cpc}` : '',
              c.results ? `KQ: ${c.results}` : '',
            ].filter(Boolean);
            return {
              name: c.name || 'Chiến dịch TikTok Ads',
              videos: detailParts.join(' · ') || c.videos || 'TikTok Business',
              impressions: Number(c.impressionsNum) || Number(String(c.impressions || '0').replace(/[^\d]/g, '')) || 0,
              spend: sp,
              pct: Math.min(100, Math.max(pct, sp > 0 ? 1.5 : 0)),
            };
          })
        : curDash.adsCampaigns;

    const updatedDash = {
      ...curDash,
      adsCampaigns: mappedCampaigns,
      adsTotals: {
        ...curDash.adsTotals,
        houseSpend: saved.totals?.totalSpend || curDash.adsTotals.houseSpend,
        totalAccountSpend: `${saved.accountName} · ${saved.periodLabel}`,
        kocSpend: saved.totals?.todaySpend ? `Hôm nay: ${saved.totals.todaySpend}` : curDash.adsTotals.kocSpend,
        houseSharePct: saved.totals?.activeAdGroups || 'Live Ads',
        impressions: saved.totals?.impressions || curDash.adsTotals.impressions,
        views1112: saved.totals?.videoViews2s || saved.totals?.cpm || curDash.adsTotals.views1112,
      },
      tiktokBusiness: saved,
    };

    let rawStudioFile = {};
    if (fs.existsSync(TIKTOK_STUDIO_FILE)) {
      try {
        rawStudioFile = JSON.parse(fs.readFileSync(TIKTOK_STUDIO_FILE, 'utf8'));
      } catch {}
    }
    fs.writeFileSync(
      TIKTOK_STUDIO_FILE,
      JSON.stringify(
        {
          ...rawStudioFile,
          syncedAt: curDash.syncedAt,
          tiktokBusinessSyncedAt: syncedAt,
          dashboard: updatedDash,
        },
        null,
        2
      ),
      'utf8'
    );
  } catch (err) {
    console.warn('[TikTokBusiness] Merge dashboard warning:', err.message);
  }

  const finalResult = {
    ok: true,
    syncedAt,
    business: saved,
    dashboard: getTikTokDashboardData(),
    reply: `Dạ anh Hiếu, em vừa đồng bộ trực tiếp dữ liệu TikTok Business tài khoản ${saved.accountName} từ Cốc Cốc lúc ${syncedAt} rồi ạ! ${saved.summary}`,
  };
  notifyExtensionIngestWaiters(finalResult);
  pushLocalTikTokDataToCloud().catch(() => {});
  return finalResult;
}

/**
 * Native Windows .NET UIAutomationClient reader that reads open (or newly opened)
 * TikTok Business Center & TikTok Ads Manager tabs directly from anh Hiếu's signed-in
 * Cốc Cốc browser without requiring any extension installation or re-login, then
 * restores Cốc Cốc's previously active tab.
 */
function pullTikTokBusinessViaCocCocUia() {
  return new Promise((resolve) => {
    const psScript = `
      [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
      Add-Type -AssemblyName UIAutomationClient
      Add-Type -AssemblyName UIAutomationTypes

      $candidates = @(
        "C:\\Program Files\\CocCoc\\Browser\\Application\\browser.exe",
        "C:\\Program Files (x86)\\CocCoc\\Browser\\Application\\browser.exe",
        "$env:LOCALAPPDATA\\CocCoc\\Browser\\Application\\browser.exe"
      )
      $coccocExe = $candidates | Where-Object { Test-Path $_ } | Select-Object -First 1
      $proc = Get-Process browser -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
      if (-not $proc -and $coccocExe) {
        Start-Process -FilePath $coccocExe -ArgumentList "https://ads.tiktok.com/i18n/manage/campaign?aadvid=7701167826523996181"
        Start-Sleep -Milliseconds 8000
        $proc = Get-Process browser -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
      }
      if (-not $proc) {
        Write-Output '{"ok":false,"reason":"NO_COCCOC_WINDOW"}'
        exit 0
      }

      function Select-TabItem($tabEl) {
        $sp = $null
        if ($tabEl.TryGetCurrentPattern([System.Windows.Automation.SelectionItemPattern]::Pattern, [ref]$sp)) {
          $sp.Select()
          return $true
        }
        $ip = $null
        if ($tabEl.TryGetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern, [ref]$ip)) {
          $ip.Invoke()
          return $true
        }
        return $false
      }

      function Read-ActiveDoc($rootEl) {
        $condDoc = New-Object System.Windows.Automation.PropertyCondition(
          [System.Windows.Automation.AutomationElement]::ControlTypeProperty,
          [System.Windows.Automation.ControlType]::Document
        )
        $doc = $rootEl.FindFirst([System.Windows.Automation.TreeScope]::Descendants, $condDoc)
        if ($doc) {
          [void]$doc.Current.Name
          Start-Sleep -Milliseconds 1100
          $doc = $rootEl.FindFirst([System.Windows.Automation.TreeScope]::Descendants, $condDoc)
        }
        $condEdit = New-Object System.Windows.Automation.PropertyCondition(
          [System.Windows.Automation.AutomationElement]::ControlTypeProperty,
          [System.Windows.Automation.ControlType]::Edit
        )
        $edits = $rootEl.FindAll([System.Windows.Automation.TreeScope]::Descendants, $condEdit)
        $url = ""
        for ($i = 0; $i -lt [Math]::Min($edits.Count, 6); $i++) {
          $vp = $null
          if ($edits[$i].TryGetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern, [ref]$vp)) {
            if ($vp.Current.Value -match "tiktok\\.com|http") {
              $url = $vp.Current.Value
              break
            }
          }
        }
        $lines = New-Object System.Collections.Generic.List[string]
        if ($doc) {
          $nodes = $doc.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
          $last = ""
          for ($j = 0; $j -lt $nodes.Count; $j++) {
            try {
              $n = $nodes[$j].Current.Name
              if (-not [string]::IsNullOrWhiteSpace($n)) {
                $c = ($n -replace "\\s+", " ").Trim()
                if ($c.Length -gt 0 -and $c -ne $last) {
                  $lines.Add($c)
                  $last = $c
                }
              }
            } catch {}
          }
        }
        return @{ url = $url; title = if ($doc) { $doc.Current.Name } else { "" }; text = ($lines.ToArray() -join "\`n") }
      }

      $root = [System.Windows.Automation.AutomationElement]::FromHandle($proc.MainWindowHandle)
      $condTab = New-Object System.Windows.Automation.PropertyCondition(
        [System.Windows.Automation.AutomationElement]::ControlTypeProperty,
        [System.Windows.Automation.ControlType]::TabItem
      )
      $tabs = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $condTab)
      $origPrefix = ""
      $tiktokTabs = @()
      for ($i = 0; $i -lt $tabs.Count; $i++) {
        $t = $tabs[$i]
        $sp = $null
        if ($t.TryGetCurrentPattern([System.Windows.Automation.SelectionItemPattern]::Pattern, [ref]$sp)) {
          if ($sp.Current.IsSelected) { $origPrefix = ($t.Current.Name -split " – Mức sử dụng")[0] }
        }
        if ($t.Current.Name -match "TikTok Ads|TikTok Business|Trình quản lý quảng cáo") {
          $tiktokTabs += $t
        }
      }

      $collected = @()
      $hasDashboard = $false
      $hasCampaign = $false

      foreach ($tb in $tiktokTabs) {
        [void](Select-TabItem $tb)
        Start-Sleep -Milliseconds 1500
        $snap = Read-ActiveDoc $root
        if ($snap.url -match "/dashboard") { $hasDashboard = $true }
        if ($snap.url -match "/manage/campaign") { $hasCampaign = $true }
        if ($snap.text.Length -gt 80) {
          $collected += $snap
        }
      }

      if ((-not $hasDashboard) -and (Test-Path $coccocExe)) {
        Start-Process -FilePath $coccocExe -ArgumentList "https://ads.tiktok.com/i18n/dashboard?aadvid=${DEFAULT_AADVID}"
        Start-Sleep -Milliseconds 7800
        $proc = Get-Process browser -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
        $root = [System.Windows.Automation.AutomationElement]::FromHandle($proc.MainWindowHandle)
        $snapD = Read-ActiveDoc $root
        if ($snapD.text.Length -gt 80) { $collected += $snapD }
      }

      if ((-not $hasCampaign) -and (Test-Path $coccocExe)) {
        Start-Process -FilePath $coccocExe -ArgumentList "https://ads.tiktok.com/i18n/manage/campaign?aadvid=${DEFAULT_AADVID}"
        Start-Sleep -Milliseconds 8200
        $proc = Get-Process browser -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
        $root = [System.Windows.Automation.AutomationElement]::FromHandle($proc.MainWindowHandle)
        $snapC = Read-ActiveDoc $root
        if ($snapC.text.Length -gt 80) { $collected += $snapC }
      }

      if ($origPrefix) {
        $tabsAfter = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $condTab)
        for ($i = 0; $i -lt $tabsAfter.Count; $i++) {
          if ($tabsAfter[$i].Current.Name.StartsWith($origPrefix)) {
            [void](Select-TabItem $tabsAfter[$i])
            break
          }
        }
      }

      (@{ ok = ($collected.Count -gt 0); pages = $collected } | ConvertTo-Json -Depth 6 -Compress)
    `;

    execFile(
      'powershell.exe',
      ['-Sta', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', psScript],
      { timeout: 45000, windowsHide: true, maxBuffer: 20 * 1024 * 1024 },
      (err, stdout) => {
        if (err) return resolve(null);
        try {
          const raw = String(stdout || '').trim();
          const jsonStart = raw.indexOf('{');
          if (jsonStart === -1) return resolve(null);
          const parsed = JSON.parse(raw.slice(jsonStart));
          if (!parsed?.ok || !Array.isArray(parsed.pages) || !parsed.pages.length) return resolve(null);
          resolve(parsed.pages);
        } catch {
          resolve(null);
        }
      }
    );
  });
}

function readHostClipboardUtf8() {
  return new Promise((resolve) => {
    execFile(
      'powershell.exe',
      [
        '-Sta',
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        '[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; Get-Clipboard -Raw',
      ],
      { timeout: 6000, windowsHide: true, maxBuffer: 8 * 1024 * 1024 },
      (err, stdout) => {
        if (err) return resolve('');
        resolve(String(stdout || '').trim());
      }
    );
  });
}

function extractXlsxTextViaPowerShell(xlsxPath) {
  return new Promise((resolve) => {
    const escaped = String(xlsxPath).replace(/'/g, "''");
    const psScript = `
      [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
      Add-Type -AssemblyName System.IO.Compression.FileSystem
      $zip = [System.IO.Compression.ZipFile]::OpenRead('${escaped}')
      try {
        $ss = @()
        $ssEntry = $zip.Entries | Where-Object { $_.FullName -eq 'xl/sharedStrings.xml' } | Select-Object -First 1
        if ($ssEntry) {
          $sr = New-Object System.IO.StreamReader($ssEntry.Open(), [System.Text.Encoding]::UTF8)
          [xml]$xmlSS = $sr.ReadToEnd()
          $sr.Close()
          foreach ($si in $xmlSS.sst.si) {
            if ($si.t -is [string]) { $ss += $si.t }
            elseif ($si.t.'#text') { $ss += $si.t.'#text' }
            elseif ($si.r) { $ss += (($si.r | ForEach-Object { if ($_.t -is [string]) { $_.t } else { $_.t.'#text' } }) -join '') }
            else { $ss += '' }
          }
        }
        $sheets = $zip.Entries | Where-Object { $_.FullName -like 'xl/worksheets/sheet*.xml' } | Sort-Object FullName
        $lines = New-Object System.Collections.Generic.List[string]
        foreach ($sh in $sheets) {
          $lines.Add("=== SHEET: $($sh.Name) ===")
          $sr2 = New-Object System.IO.StreamReader($sh.Open(), [System.Text.Encoding]::UTF8)
          [xml]$xmlSh = $sr2.ReadToEnd()
          $sr2.Close()
          foreach ($row in $xmlSh.worksheet.sheetData.row) {
            $vals = @()
            foreach ($c in $row.c) {
              $v = $c.v
              if ($c.t -eq 's' -and $null -ne $v) {
                $idx = [int]$v
                if ($idx -ge 0 -and $idx -lt $ss.Count) { $vals += $ss[$idx] } else { $vals += $v }
              } elseif ($c.t -eq 'inlineStr' -and $c.is.t) {
                $vals += $c.is.t
              } else {
                $vals += "$v"
              }
            }
            $joined = ($vals -join "\t").Trim()
            if ($joined.Length -gt 0) { $lines.Add($joined) }
          }
        }
        Write-Output ($lines -join "\`n")
      } finally {
        $zip.Dispose()
      }
    `;
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', psScript],
      { timeout: 12000, windowsHide: true, maxBuffer: 12 * 1024 * 1024 },
      (err, stdout) => {
        if (err) return resolve('');
        resolve(String(stdout || '').trim());
      }
    );
  });
}

async function findNewestTikTokAdsFileInDownloads() {
  const dirs = [path.join(os.homedir(), 'Downloads'), 'D:\\Tải về', 'D:\\Tải về 2'].filter((d) => {
    try {
      return fs.existsSync(d);
    } catch {
      return false;
    }
  });

  const prevBiz = getTikTokBusinessData();
  const lastIngestedFile = prevBiz?.ingestedFilePath || '';
  const lastIngestedMtime = prevBiz?.ingestedFileMtime || 0;
  const minRecentMs = Date.now() - 36 * 3600 * 1000;

  const candidates = [];
  for (const dir of dirs) {
    let entries = [];
    try {
      entries = fs.readdirSync(dir);
    } catch {
      continue;
    }
    for (const name of entries) {
      if (!/\.(csv|tsv|xlsx)$/i.test(name)) continue;
      const full = path.join(dir, name);
      let st;
      try {
        st = fs.statSync(full);
      } catch {
        continue;
      }
      if (st.mtimeMs < minRecentMs) continue;
      if (st.size < 120 || st.size > 18 * 1024 * 1024) continue;
      if (full === lastIngestedFile && Math.abs(st.mtimeMs - lastIngestedMtime) < 500) continue;
      candidates.push({ full, name, mtimeMs: st.mtimeMs, isXlsx: /\.xlsx$/i.test(name) });
    }
  }

  candidates.sort((a, b) => b.mtimeMs - a.mtimeMs);

  for (const cand of candidates.slice(0, 6)) {
    let textSample = '';
    let fullExtracted = '';
    if (cand.isXlsx) {
      fullExtracted = await extractXlsxTextViaPowerShell(cand.full);
      textSample = fullExtracted.slice(0, 1500);
    } else {
      try {
        fullExtracted = fs.readFileSync(cand.full, 'utf8').replace(/^\uFEFF/, '');
        textSample = fullExtracted.slice(0, 1500);
      } catch {
        continue;
      }
    }
    if (!textSample) continue;
    if (textSample.startsWith('Design ID,') || textSample.startsWith('Media ID,')) continue;
    const looksLikeTikTokAds =
      /(campaign|chiến dịch|ad group|nhóm quảng cáo|impressions|lượt hiển thị|cost|chi phí|cpc|ctr|cpm|roas|gmv|tiktok|aadvid|new chính)/i.test(
        `${cand.name}\n${textSample}`
      );
    if (looksLikeTikTokAds) {
      return { ...cand, contentText: fullExtracted };
    }
  }
  return null;
}

export async function autoPullTikTokBusinessFromHost() {
  if (process.env.LUNA_CLOUD === '1') {
    try {
      const bridged = await dispatchToHostBridge('tiktok-biz-pull', {}, 95000);
      if (bridged && typeof bridged === 'object') {
        return { ...bridged, dashboard: bridged.dashboard || getTikTokDashboardData() };
      }
    } catch (err) {
      return {
        ok: false,
        needsCopyOrExport: true,
        dashboard: getTikTokDashboardData(),
        error:
          err?.code === 'HOST_BRIDGE_OFFLINE'
            ? 'Dạ máy tính chính của anh Hiếu (đang đăng nhập Cốc Cốc TikTok Business) hiện đang tắt hoặc chưa nối cầu nối. Khi máy anh bật, bấm nút này trên Web là Luna tự đọc thẳng Cốc Cốc của anh ngay ạ!'
            : `Dạ quá trình đọc TikTok Business từ Cốc Cốc máy anh Hiếu chưa phản hồi kịp (${err.message}). Anh mở Cốc Cốc rồi bấm cập nhật lại nhé!`,
      };
    }
  }
  // 1. Primary Zero-Login Direct Cốc Cốc UIA Reader (no extension or re-login required!)
  const coccocPages = await pullTikTokBusinessViaCocCocUia();
  if (coccocPages && coccocPages.length > 0) {
    const combinedRaw = coccocPages
      .map((p) => `=== TRANG TIKTOK BUSINESS (${p.title} | ${p.url}) ===\n${p.text}`)
      .join('\n\n');
    const primary = coccocPages.find((p) => String(p.url || '').includes('/manage/campaign')) || coccocPages[0];
    const uiaRes = await ingestTikTokBusinessPayload({
      source: 'coccoc-direct-uia',
      pageUrl: primary.url || '',
      pageTitle: primary.title || 'TikTok Business · Cốc Cốc',
      rawText: combinedRaw,
    });
    if (uiaRes.ok) return uiaRes;
  }

  // 2. If Cốc Cốc Luna Extension is active, trigger live pull
  if (Date.now() - extensionLastSeenAt < 90000) {
    pendingExtensionPullRequested = true;
    const extResult = await new Promise((resolve) => {
      const timer = setTimeout(() => resolve(null), 24000);
      pendingWaiters.push({ resolve, timer });
    });
    if (extResult?.ok) return extResult;
  }

  // 3. Check if a TikTok Business / Ads Excel (.xlsx) or CSV (.csv) was exported to Downloads
  const fileCandidate = await findNewestTikTokAdsFileInDownloads();
  if (fileCandidate) {
    const res = await ingestTikTokBusinessPayload({
      source: `downloads-export (${fileCandidate.name})`,
      csvText: fileCandidate.contentText,
    });
    if (res.ok && res.business) {
      res.business.ingestedFilePath = fileCandidate.full;
      res.business.ingestedFileMtime = fileCandidate.mtimeMs;
      fs.writeFileSync(TIKTOK_BIZ_FILE, JSON.stringify(res.business, null, 2), 'utf8');
    }
    return res;
  }

  // 4. Check Windows Clipboard
  const clip = await readHostClipboardUtf8();
  const nonEmptyLines = clip.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const isBareUrl = nonEmptyLines.length <= 2 && /^https?:\/\/\S+$/i.test(nonEmptyLines[0] || '');
  const looksLikeTikTokBizClip =
    !isBareUrl &&
    nonEmptyLines.length >= 4 &&
    clip.length >= 120 &&
    /(chiến dịch|campaign|nhóm quảng cáo|ad group|chi phí|cost|lượt hiển thị|impressions|cpc|ctr|cpm|roas|gmv|ngân sách|budget|new chính)/i.test(
      clip
    );

  if (looksLikeTikTokBizClip) {
    return ingestTikTokBusinessPayload({
      source: 'coccoc-clipboard',
      rawText: clip,
    });
  }

  return {
    ok: false,
    needsCopyOrExport: true,
    error:
      'Hiện chưa thấy cửa sổ Cốc Cốc đang mở TikTok Business. Anh Hiếu mở Cốc Cốc (đã đăng nhập sẵn TikTok Business) rồi bấm cập nhật lại là Luna tự đọc sạch 100% số liệu ngay ạ!',
  };
}

export function buildCocCocBridgeHtml(originUrl = 'http://localhost:3456') {
  const cleanOrigin = String(originUrl || 'http://localhost:3456').replace(/\/$/, '');
  const bookmarkletCode = `javascript:(()=>{const d=document;const tables=Array.from(d.querySelectorAll('tr,[role="row"]')).slice(0,120).map(r=>(r.innerText||'').replace(/\\s+/g,' ').trim()).filter(x=>x.length>4);const payload={source:'coccoc-bookmarklet',pageUrl:location.href,pageTitle:d.title,rawText:(d.body.innerText||'').slice(0,25000),tables};const b=d.createElement('div');b.style.cssText='position:fixed;top:18px;right:18px;z-index:999999;background:#f97316;color:#fff;padding:12px 20px;border-radius:99px;font:700 14px system-ui;box-shadow:0 10px 25px rgba(0,0,0,.25)';b.textContent='⏳ Đang đẩy dữ liệu TikTok Business sang Luna...';d.body.appendChild(b);fetch('${cleanOrigin}/api/tiktok-business/ingest',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}).then(r=>r.json()).then(j=>{b.style.background=j.ok?'#16a34a':'#dc2626';b.textContent=j.ok?'✅ Đã cập nhật sang Luna thành công!':'❌ Lỗi: '+(j.error||'');setTimeout(()=>b.remove(),4500)}).catch(e=>{b.style.background='#dc2626';b.textContent='❌ Lỗi kết nối Luna: '+e.message;setTimeout(()=>b.remove(),5000)})})();`;

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Luna — Cầu nối Cốc Cốc ↔ TikTok Business</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Segoe UI', system-ui, sans-serif; }
    body { background: #f4f5f8; color: #1e293b; padding: 28px 18px; display: grid; place-items: center; min-height: 100vh; }
    .wrap { width: min(760px, 100%); background: #ffffff; border-radius: 26px; padding: 28px; box-shadow: 0 24px 55px -20px rgba(30,41,59,0.16); display: flex; flex-direction: column; gap: 18px; }
    h1 { font-size: 1.35rem; font-weight: 800; color: #0f172a; }
    p { font-size: 0.88rem; color: #475569; line-height: 1.55; }
    .box { padding: 16px 18px; border-radius: 18px; background: #fff7ed; border: 1.5px solid rgba(249,115,22,0.32); display: flex; flex-direction: column; gap: 10px; }
    .bm-btn { align-self: flex-start; display: inline-flex; align-items: center; gap: 8px; padding: 11px 20px; border-radius: 999px; background: linear-gradient(180deg,#ff943d,#f97316); color: #fff; text-decoration: none; font-weight: 800; font-size: 0.92rem; box-shadow: 0 10px 22px -6px rgba(249,115,22,0.55); cursor: grab; }
    textarea { width: 100%; min-height: 150px; border-radius: 14px; border: 1.5px solid #cbd5e1; padding: 12px 14px; font-size: 0.85rem; outline: none; resize: vertical; }
    textarea:focus { border-color: #f97316; }
    .row { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
    button, .file-lbl { padding: 11px 20px; border-radius: 999px; border: none; font-weight: 800; font-size: 0.88rem; cursor: pointer; }
    .primary { background: #f97316; color: #fff; }
    .secondary { background: #f1f5f9; color: #334155; border: 1px solid #cbd5e1; }
    #status { padding: 12px 15px; border-radius: 14px; font-size: 0.86rem; font-weight: 700; display: none; line-height: 1.5; }
  </style>
</head>
<body>
  <div class="wrap">
    <div>
      <h1>🌙 Cầu nối Cốc Cốc → Luna (TikTok Business / Ads Manager)</h1>
      <p>Luna hiện đã tự động đọc trực tiếp TikTok Business trên Cốc Cốc mà không cần đăng nhập lại. Trang này là công cụ dự phòng để dán văn bản hoặc tải file CSV khi cần.</p>
    </div>

    <div class="box">
      <strong>⚡ Dấu trang 1 chạm dự phòng trên Cốc Cốc:</strong>
      <a class="bm-btn" href="${bookmarkletCode.replace(/"/g, '&quot;')}">🌙 Đẩy TikTok Business về Luna</a>
    </div>

    <div class="box" style="background:#f8fafc;border-color:#e2e8f0;">
      <strong>📋 Hoặc Dán văn bản / Chọn file Báo cáo .CSV:</strong>
      <textarea id="pasteArea" placeholder="Dán (Ctrl+V) toàn bộ nội dung trang TikTok Business / Ads Manager vào đây..."></textarea>
      <div class="row">
        <button type="button" class="primary" id="submitBtn">⚡ Nạp ngay vào Luna</button>
        <label class="file-lbl secondary">
          📂 Chọn file .CSV
          <input type="file" id="csvInput" accept=".csv,.txt,.tsv" style="display:none;" />
        </label>
        <a href="/" style="margin-left:auto;color:#ea580c;font-weight:800;font-size:0.86rem;text-decoration:none;">← Mở Trung tâm Luna 3D</a>
      </div>
      <div id="status"></div>
    </div>
  </div>

  <script>
    const statusEl = document.getElementById('status');
    const pasteEl = document.getElementById('pasteArea');
    const submitBtn = document.getElementById('submitBtn');
    const csvInput = document.getElementById('csvInput');

    async function sendToLuna(body) {
      statusEl.style.display = 'block';
      statusEl.style.background = '#fff7ed';
      statusEl.style.color = '#c2410c';
      statusEl.textContent = '⏳ Luna AI đang bóc tách số liệu chiến dịch, chi phí, CPM từ TikTok Business...';
      submitBtn.disabled = true;
      try {
        const res = await fetch('/api/tiktok-business/ingest', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) throw new Error(data.error || 'Lỗi xử lý dữ liệu');
        statusEl.style.background = '#dcfce7';
        statusEl.style.color = '#15803d';
        statusEl.textContent = '✅ ' + (data.reply || 'Đã cập nhật vào Luna thành công!');
      } catch (err) {
        statusEl.style.background = '#fee2e2';
        statusEl.style.color = '#dc2626';
        statusEl.textContent = '❌ Lỗi: ' + err.message;
      } finally {
        submitBtn.disabled = false;
      }
    }

    submitBtn.addEventListener('click', () => {
      const txt = pasteEl.value.trim();
      if (!txt) return;
      sendToLuna({ source: 'coccoc-paste', rawText: txt });
    });

    csvInput.addEventListener('change', async () => {
      const f = csvInput.files && csvInput.files[0];
      if (!f) return;
      const text = await f.text();
      sendToLuna({ source: 'coccoc-csv (' + f.name + ')', csvText: text });
    });
  </script>
</body>
</html>`;
}
