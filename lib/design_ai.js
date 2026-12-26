import fs from 'node:fs';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { getSettings } from './storage.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GENERATED_DIR = path.join(__dirname, '..', 'data', 'generated');

function ensureGeneratedDir() {
  if (!fs.existsSync(GENERATED_DIR)) {
    fs.mkdirSync(GENERATED_DIR, { recursive: true });
  }
}

function psEscape(str) {
  return String(str).replace(/'/g, "''");
}

function runPowerShell(script, timeoutMs = 20000) {
  return new Promise((resolve, reject) => {
    execFile(
      'powershell.exe',
      ['-Sta', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
      { timeout: timeoutMs, windowsHide: true, maxBuffer: 1024 * 1024 },
      (err, stdout, stderr) => {
        if (err) {
          reject(new Error(stderr?.trim() || err.message));
          return;
        }
        resolve(stdout.trim());
      }
    );
  });
}

export function buildLooranDesignPrompt({ brief, ratio = '4:5', applyLooranRules = true }) {
  const cleanBrief = String(brief || '').trim();
  const ratioSpec =
    ratio === '9:16'
      ? 'Khung hình dọc 9:16 (1080×1920 px, Story/Reels/TikTok)'
      : ratio === '1:1'
        ? 'Khung hình vuông 1:1 (1080×1080 px)'
        : 'Khung hình dọc 4:5 (1080×1350 px, Feed chuẩn LOORAN)';

  if (!applyLooranRules) {
    return `Hãy thiết kế một hình ảnh chất lượng cao, ánh sáng studio tự nhiên, sắc nét.\nYêu cầu: ${cleanBrief}\nĐịnh dạng: ${ratioSpec}.`;
  }

  return [
    `Hãy tạo hình ảnh thiết kế quảng cáo cho thương hiệu chăm sóc da Việt LOORAN.`,
    `Yêu cầu nội dung: ${cleanBrief}`,
    `Định dạng & bố cục: ${ratioSpec}. Bố cục sạch, thoáng, 1 ý chính rõ ràng, đọc rõ nhãn sản phẩm trên màn hình điện thoại.`,
    `Tinh thần thương hiệu: Thấu hiểu · Khoa học · Minh bạch · An tâm · Đại chúng. Hướng đến nữ trẻ 20–30 tuổi, ánh sáng tự nhiên, sạch sẽ, tinh tế.`,
    `Quy tắc khóa nguyên bản LOORAN bắt buộc:`,
    `- Giữ nguyên tỷ lệ thân/nắp sản phẩm và chữ in trên bao bì (nếu có ảnh sản phẩm đính kèm, không bóp méo thân hay nắp).`,
    `- Kết cấu phải đúng chất thật (serum trong/sánh, kem có vệt kem mịn; chỉ đưa lá diếp cá khi đúng sản phẩm chứa diếp cá).`,
    `- Nếu có người mẫu: nữ trẻ Việt Nam, tóc đen dài gợn nhẹ có mái, trang điểm tự nhiên, áo len kem trễ vai, trang phục tinh giản.`,
    `- Không tự thêm chỉ số SPF, nồng độ %, chứng nhận hay cam kết điều trị y khoa.`,
  ].join('\n');
}

export function buildChatGptLaunchUrl(prompt) {
  const clean = String(prompt || '').trim();
  if (!clean) return 'https://chatgpt.com/';
  // Keep encoded query safely under Cloudflare's 8KB URI limit (~6,200 encoded chars)
  let candidate = clean;
  while (candidate.length > 300 && encodeURIComponent(candidate).length > 6200) {
    candidate = candidate.slice(0, Math.floor(candidate.length * 0.88)).trim() + '…';
  }
  return `https://chatgpt.com/?q=${encodeURIComponent(candidate)}`;
}

export async function dispatchToWebAI({ target = 'chatgpt', prompt, autoSubmit = true, skipLocalLaunch = false, larkTask = null }) {
  const isGemini = String(target).toLowerCase().includes('gemini');
  const label = isGemini ? 'Gemini' : 'ChatGPT';
  const baseUrl = isGemini ? 'https://gemini.google.com/app' : 'https://chatgpt.com/';
  const launchUrl = !isGemini && autoSubmit ? buildChatGptLaunchUrl(prompt) : baseUrl;

  if (!skipLocalLaunch) {
    const promptB64 = Buffer.from(String(prompt || ''), 'utf8').toString('base64');
    const urlB64 = Buffer.from(launchUrl, 'utf8').toString('base64');

    // 1. Copy full UTF-8 prompt into Windows Clipboard (-Sta) + Launch user's default browser directly with full URL!
    const launchScript = `
      $ErrorActionPreference = 'SilentlyContinue'
      $promptText = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String('${promptB64}'))
      $targetUrl = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String('${urlB64}'))

      try {
        Add-Type -AssemblyName System.Windows.Forms
        for ($i = 0; $i -lt 3; $i++) {
          try {
            [System.Windows.Forms.Clipboard]::SetText($promptText)
            break
          } catch {
            Start-Sleep -Milliseconds 70
          }
        }
      } catch {}

      $browserExe = $null
      try {
        $progId = (Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\Shell\\Associations\\UrlAssociations\\https\\UserChoice').ProgId
        if ($progId) {
          $cmd = (Get-ItemProperty "Registry::HKEY_CLASSES_ROOT\\$progId\\shell\\open\\command").'(default)'
          if ($cmd -match '"([^"]+\\.exe)"') {
            if (Test-Path $Matches[1]) { $browserExe = $Matches[1] }
          }
        }
      } catch {}

      if (-not $browserExe) {
        foreach ($cand in @(
          'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
          'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
          'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
          'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
        )) {
          if (Test-Path $cand) { $browserExe = $cand; break }
        }
      }

      if ($browserExe) {
        Start-Process -FilePath $browserExe -ArgumentList $targetUrl
        Write-Output "OPENED_EXE:$browserExe"
      } else {
        Start-Process '${baseUrl}'
        Write-Output "OPENED_SHELL:${baseUrl}"
      }
    `;

    const launchOut = await runPowerShell(launchScript, 12000).catch((e) => `ERR:${e.message}`);
    const usedDirectQueryUrl = !isGemini && autoSubmit && launchOut.includes('OPENED_EXE:');

    // 2. For Gemini Web (or fallback shell open where ?q= wasn't passed), run non-blocking auto-paste after page loads
    if (autoSubmit && !usedDirectQueryUrl) {
      const pasteScript = `
        Start-Sleep -Milliseconds 4300
        $ws = New-Object -ComObject WScript.Shell
        $null = $ws.AppActivate('${isGemini ? 'Gemini' : 'ChatGPT'}')
        Start-Sleep -Milliseconds 250
        $ws.SendKeys('^v')
        Start-Sleep -Milliseconds 350
        $ws.SendKeys('{ENTER}')
      `;
      const child = spawn(
        'powershell.exe',
        ['-Sta', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', pasteScript],
        { detached: true, stdio: 'ignore', windowsHide: true }
      );
      child.unref();
    }
  }

  const taskLabel = larkTask ? `mã bài ${larkTask.code} (${larkTask.title}) từ Lark` : 'yêu cầu thiết kế';

  return {
    ok: true,
    mode: isGemini ? 'gemini-web' : 'chatgpt-web',
    target: label,
    url: baseUrl,
    launchUrl,
    remoteLaunch: Boolean(skipLocalLaunch),
    larkCode: larkTask?.code || null,
    larkTitle: larkTask?.title || null,
    prompt,
    autoSubmit,
    message: larkTask
      ? `Dạ anh Hiếu, em đã lấy đầy đủ brief ${taskLabel}, gắn quy chuẩn khóa nguyên bản LOORAN và bật thẳng sang ${label} để làm cho anh rồi nhé!`
      : autoSubmit
        ? `Dạ anh Hiếu, em đã soạn prompt chuẩn LOORAN và mở thẳng ${label} để tạo ảnh cho anh rồi nhé! (Toàn bộ prompt cũng đã được lưu sẵn trong Clipboard nếu anh muốn đính kèm thêm ảnh sản phẩm thật).`
        : `Dạ anh Hiếu, em đã copy sẵn prompt chuẩn LOORAN vào Clipboard và mở ${label}. Anh có thể đính kèm ảnh sản phẩm thật rồi nhấn Ctrl+V để gửi nhé!`,
  };
}

export async function generateImageViaApi({ prompt, ratio = '4:5', provider }) {
  const settings = getSettings();
  const chosen = provider || (settings.geminiApiKey ? 'gemini' : settings.openaiApiKey ? 'openai' : null);

  if (!chosen) {
    return {
      ok: false,
      needsKey: true,
      error: 'Chưa có Gemini hoặc OpenAI API Key để tạo ảnh trực tiếp trong Luna. Bạn có thể chọn "Điều khiển ChatGPT Web" hoặc "Gemini Web" miễn phí không cần API key nha!',
    };
  }

  ensureGeneratedDir();

  if (chosen === 'gemini' && settings.geminiApiKey) {
    const modelsToTry = ['gemini-3.1-flash-image', 'gemini-2.5-flash-image', 'gemini-2.0-flash-exp-image-generation'];
    let data = null;
    let lastErr = null;
    for (const model of modelsToTry) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(settings.geminiApiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
        }),
      });
      const json = await res.json();
      if (res.ok && json?.candidates?.[0]?.content?.parts?.some((p) => p.inlineData?.data)) {
        data = json;
        break;
      }
      lastErr = json?.error?.message || `HTTP ${res.status}`;
    }
    if (!data) {
      throw new Error(lastErr || 'Gemini Image API không trả về hình ảnh.');
    }
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const imgPart = parts.find((p) => p.inlineData?.data);
    if (!imgPart) {
      throw new Error('Gemini chưa trả về dữ liệu hình ảnh cho yêu cầu này.');
    }
    const ext = (imgPart.inlineData.mimeType || 'image/png').includes('jpeg') ? 'jpg' : 'png';
    const fileName = `luna_${Date.now()}.${ext}`;
    const fullPath = path.join(GENERATED_DIR, fileName);
    fs.writeFileSync(fullPath, Buffer.from(imgPart.inlineData.data, 'base64'));
    return {
      ok: true,
      mode: 'gemini-api',
      imageUrl: `/generated/${fileName}`,
      fileName,
      prompt,
      message: 'Dạ, Luna đã dùng Gemini tạo xong ảnh thiết kế chuẩn LOORAN cho bạn rồi nè!',
    };
  }

  if (chosen === 'openai' && settings.openaiApiKey) {
    const size = ratio === '9:16' ? '1024x1792' : ratio === '4:5' ? '1024x1024' : '1024x1024';
    const res = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.openaiApiKey}`,
      },
      body: JSON.stringify({
        model: 'dall-e-3',
        prompt,
        n: 1,
        size,
        response_format: 'b64_json',
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error?.message || `OpenAI Image API lỗi HTTP ${res.status}`);
    }
    const b64 = data?.data?.[0]?.b64_json;
    if (!b64) throw new Error('OpenAI không trả về dữ liệu hình ảnh.');
    const fileName = `luna_${Date.now()}.png`;
    const fullPath = path.join(GENERATED_DIR, fileName);
    fs.writeFileSync(fullPath, Buffer.from(b64, 'base64'));
    return {
      ok: true,
      mode: 'openai-api',
      imageUrl: `/generated/${fileName}`,
      fileName,
      prompt,
      message: 'Dạ, Luna đã dùng ChatGPT (OpenAI) tạo xong ảnh thiết kế chuẩn LOORAN rồi nè!',
    };
  }

  return {
    ok: false,
    needsKey: true,
    error: `Chưa có API Key cho ${chosen}. Bạn hãy nhập key trong Cài đặt hoặc chọn mở ChatGPT/Gemini Web nha.`,
  };
}

export function listGeneratedImages() {
  ensureGeneratedDir();
  const files = fs
    .readdirSync(GENERATED_DIR)
    .filter((f) => /\.(png|jpe?g|webp)$/i.test(f))
    .map((name) => {
      const st = fs.statSync(path.join(GENERATED_DIR, name));
      return { name, url: `/generated/${name}`, createdAt: st.mtime.toISOString() };
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return files.slice(0, 12);
}

export function getGeneratedFilePath(fileName) {
  const safe = path.basename(String(fileName || ''));
  return path.join(GENERATED_DIR, safe);
}
