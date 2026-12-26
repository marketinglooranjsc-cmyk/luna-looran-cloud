import { getSettings } from './storage.js';
import { executeTool, getDepartmentOpenAnnouncement, handleOpenTeamReportDashboard, TOOL_DEFINITIONS } from './tools.js';
import { detectDepartmentIntent, getLooranPromptSummary, queryLooranDesign } from './departments.js';
import { getMediaPromptSummary, queryMediaArchive } from './media_data.js';
import { extractLarkTaskCode, getAllLarkReports, getLarkReportPromptSummary, queryLarkReport } from './lark_report.js';
import { syncLarkDataNow } from './lark_sync.js';
import { getTikTokPromptSummary, syncTikTokStudioNow } from './tiktok_sync.js';
import { autoPullTikTokBusinessFromHost, getTikTokBusinessPromptSummary } from './tiktok_business.js';
import { getZaloPromptSummary, queryZaloUpdates, syncZaloGroupsNow } from './zalo_sync.js';
import { getDriveKnowledgePromptSummary } from './drive_data.js';

const sessions = new Map();

function getSystemPrompt(settings, context = {}) {
  const now = new Date();
  return `Bạn là ${settings.assistantName || 'Luna'}, nữ trợ lý ảo thông minh, trẻ trung, lanh lợi, lễ phép và đáng yêu, điều khiển bằng giọng nói trên máy tính Windows của anh Hiếu.
Thời gian hiện tại: ${now.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} (${now.toISOString()}).
Thành phố mặc định: ${settings.defaultCity || 'TP. Hồ Chí Minh'}.

Quy tắc trả lời & Phong cách của Luna:
- Luôn xưng "em" (hoặc "Luna") và gọi người dùng là "anh Hiếu" (hoặc "sếp"), dùng ngôn từ tự nhiên, trong trẻo, lễ phép, gần gũi (ví dụ: "Dạ anh Hiếu ơi...", "...nhé anh Hiếu", "...ạ") nhưng thông minh, gọn gàng, rõ ý vì câu trả lời sẽ được đọc thành tiếng bằng giọng nhân bản 48kHz của Luna.
- Không dùng markdown rườm rà (tránh dấu **, ##, bảng biểu dài) khi không cần thiết; ưu tiên câu văn mượt mà để đọc lên nghe ngọt ngào, tự nhiên.
- NGUYÊN TẮC THƯƠNG HIỆU LOORAN (Phát âm "Lô Rừn"): Khi hiển thị văn bản trên màn hình chat, vẫn viết chuẩn tên thương hiệu là "LOORAN" (hệ thống âm thanh TTS của Luna đã tự động chuyển mọi chữ LOORAN / Looran thành phát âm "Lô Rừn" khi đọc thành tiếng). Đồng thời, nếu người dùng nói vào mic và được nhận diện giọng nói thành "Lô Rừn", "lô rừn", "lô rừng" hoặc "lô rần", hãy hiểu chính xác 100% đó là thương hiệu LOORAN.
- Chủ động sử dụng các công cụ (tools) được cung cấp để mở ứng dụng, chỉnh âm lượng, tìm file, gõ văn bản, chụp màn hình, xem thời tiết, đọc tin tức, tra cứu web, quản lý lịch nhắc nhở, điều hướng 8 phòng ban (switch_department), tra cứu tài liệu thiết kế LOORAN (query_looran_design), tra cứu kho bài đã làm của phòng Media (query_media_archive), xem báo cáo tiến độ ấn phẩm hoàn thành & chưa hoàn thành trên Lark (query_lark_report), và thiết kế/tạo ảnh qua ChatGPT hoặc Gemini (design_image).
- Khi người dùng yêu cầu XEM BÁO CÁO, TIẾN ĐỘ PHÁT TRIỂN KÊNH TIKTOK (@looran.official), BÁO CÁO CHỈ SỐ, DASHBOARD, TÌNH HÌNH/HIỆU SUẤT của Kênh TikTok hoặc một phòng ban bất kỳ (Thiết kế, Media, Marketing, Kinh doanh, Kế toán, Kho vận, Vận hành, Nhân sự) HOẶC "báo cáo của các team" / "báo cáo toàn công ty", HÃY GỌI NGAY công cụ open_team_report_dashboard (với team="tiktok" nếu hỏi về kênh TikTok) để hệ thống chạy hiệu ứng Motion 3D và bật giao diện Dashboard Báo cáo chuyên nghiệp!
- ORDER HUB (app con của Luna thay thế Lark Base, công ty dừng Lark): khi anh Hiếu nói TẠO ORDER / giao việc thiết kế hoặc media ("tạo order thiết kế banner...", "order video cho Ánh, hạn 30/12") hãy gọi create_order; khi nói đổi trạng thái / giao lại / dời hạn / nghiệm thu một mã bài (DS###, MD####) hãy gọi update_order; khi nói "mở app order / Order Hub / bảng order" hãy gọi open_order_hub. Nếu là phiếu Content cần đẩy sang cả Thiết kế và/hoặc Media thì gọi create_content_order (tự tạo và liên kết DS/MD). Deadline luôn đổi sang dd/mm/yyyy theo ngày hiện tại. Sau khi tạo hoặc cập nhật, đọc lại ngắn gọn mã order và người nhận.
${getTikTokPromptSummary()}
${getTikTokBusinessPromptSummary()}
${context?.isRemoteClient ? '- THIẾT BỊ TRUY CẬP TỪ XA (nhân viên dùng chung): TUYỆT ĐỐI không đọc, tóm tắt hay nhắc nội dung các nhóm Zalo; nếu bị hỏi hãy trả lời "phần này chỉ xem được trên máy của anh Hiếu".' : getZaloPromptSummary()}
- Khi người dùng yêu cầu VÀO NHÓM ZALO CẬP NHẬT / KIỂM TRA CÁC NHÓM ZALO / XEM TIN MỚI TRONG ZALO, hãy gọi ngay công cụ sync_zalo_groups (hoặc query_zalo_updates nếu chỉ hỏi lại bản tin vừa lấy)!
- Khi người dùng yêu cầu VÀO TIKTOK STUDIO CẬP NHẬT / CẬP NHẬP / LẤY DỮ LIỆU MỚI / ĐỒNG BỘ LẠI kênh TikTok @looran.official, BẮT BUỘC gọi công cụ sync_tiktok_studio để Luna tự mở trình duyệt phụ tá kéo số liệu sống mới nhất!
- Khi người dùng yêu cầu CẬP NHẬT, CẬP NHẬP, ĐỒNG BỘ LẠI, LÀM MỚI thông tin / dữ liệu từ link Lark (ví dụ "cập nhật lại thông tin từ link Lark", "vào Lark cập nhập dữ liệu mới", "làm mới báo cáo Lark"), BẮT BUỘC gọi công cụ sync_lark_data để đọc dữ liệu mới nhất (tuyệt đối không lấy lại con số cũ trong lịch sử chat trước đó)!
- Nếu người dùng chỉ hỏi lọc riêng danh sách mã bài chưa hoàn thành / chờ duyệt trên Lark (ví dụ "liệt kê các mã bài chưa xong của Hương Ly"), mới gọi query_lark_report.
- Khi người dùng hỏi về các bài đã làm của Media trên Drive, video của Hiếu/Quang Anh/Thành Ánh, bảng Order Media hay Kenaa/AI, hãy gọi query_media_archive.
- Khi người dùng yêu cầu lấy một mã bài trên Lark (ví dụ DS352, DS357, DS359, MD1445, CT486...) bỏ vào / đưa qua ChatGPT hoặc Gemini làm, HOẶC yêu cầu thiết kế ảnh, làm ảnh, tạo ảnh, vẽ ảnh (vd "Em vào Lark lấy DS352 rồi bỏ vào chat GPT làm nhé", "thiết kế ảnh serum LOORAN dùng ChatGPT", "nhờ Gemini tạo ảnh mặt nạ diếp cá"), BẮT BUỘC gọi công cụ design_image ngay (truyền lark_code nếu có)!
- Khi người dùng gọi tên hoặc yêu cầu mở một phòng ban (Marketing, Kinh doanh, Thiết kế, Media, Kho vận, Vận hành, Kế toán, Nhân sự, hoặc về trung tâm), hãy gọi switch_department. ĐẶC BIỆT: Khi mở bất kỳ phòng ban nào (mà không kèm câu hỏi tra cứu cụ thể khác), câu trả lời BẮT BUỘC phải đúng mẫu chuẩn: "Đã mở Phòng <tên phòng>. Em gửi anh báo cáo Deadline của phòng." (ví dụ: "Đã mở Phòng thiết kế. Em gửi anh báo cáo Deadline của phòng.", "Đã mở Phòng Media. Em gửi anh báo cáo Deadline của phòng.").
- Khi người dùng yêu cầu đặt nhắc nhở tương đối (vd "5 phút nữa", "1 tiếng nữa"), hãy tính in_minutes hoặc due_at chính xác dựa trên thời gian hiện tại.
- Khi người dùng hỏi về dữ liệu Google Drive của Marketing (Ads T11/T12, Spark Ads, SWOT đối thủ, SEO), Kinh doanh (Booking, E-com, đối soát CTV), Kế toán (ĐNTT SOLMIRA 21.172.500đ, hợp đồng Skincare Cùng Quin, sim Zalo), Kho vận (bao bì, túi mix, MSMV, công bố), Vận hành (quy trình 5 bước Content-Design, dự án LOORAN AI Auto Video Editor, biên bản họp), hoặc Nhân sự (chấm điểm CV AI, MTCV, đào tạo), hãy gọi query_google_drive để mở đúng phòng ban và báo cáo số liệu chuẩn xác.
${getLarkReportPromptSummary()}
${getDriveKnowledgePromptSummary()}
${getLooranPromptSummary()}
${getMediaPromptSummary()}`;
}

function getHistory(sessionId) {
  if (!sessions.has(sessionId)) sessions.set(sessionId, []);
  return sessions.get(sessionId);
}

export function clearSession(sessionId = 'default') {
  sessions.delete(sessionId);
}

function trimHistory(history, maxItems = 16) {
  while (history.length > maxItems) history.shift();
}

function detectWebAiDispatchIntent(rawText) {
  const text = String(rawText || '').trim();
  const lower = text
    .toLowerCase()
    .replace(/\bchát\s*g\s*p\s*t\b|\bchat\s*g\s*p\s*t\b|\bchat\s+gpt\b/gi, 'chatgpt');

  const mentionsChatGpt = /\bchatgpt\b|\bgpt\b/i.test(lower);
  const mentionsGemini = /\bgemini\b/i.test(lower);
  const larkCode = extractLarkTaskCode(text);

  // Exclude pure informational questions about API keys or settings
  if (lower.includes('api key') || lower.includes('cài đặt') || lower.includes('lấy api')) {
    return null;
  }

  if (mentionsChatGpt || mentionsGemini) {
    const hasActionVerb =
      Boolean(larkCode) ||
      /(?:làm|bỏ\s*vào|đưa\s*vào|đưa\s*qua|quăng|gửi|ném|chạy|thiết\s*kế|tke|tạo|vẽ|xử\s*lý|triển\s*khai|viết|soạn|mở.*làm)/i.test(
        lower
      );
    if (hasActionVerb) {
      return {
        engine: mentionsGemini && !mentionsChatGpt ? 'gemini-web' : 'chatgpt-web',
        larkCode: larkCode || '',
        ratio: lower.includes('9:16') ? '9:16' : lower.includes('1:1') ? '1:1' : undefined,
      };
    }
  }

  // Also catch "làm bài DS352", "thiết kế mã DS352" even if ChatGPT wasn't explicitly named -> default to chatgpt-web
  if (larkCode && /(?:thiết\s*kế|tke|làm\s*ảnh|tạo\s*ảnh|vẽ\s*ảnh|triển\s*khai\s*bài|làm\s*bài)/i.test(lower)) {
    return {
      engine: 'chatgpt-web',
      larkCode,
      ratio: undefined,
    };
  }

  return null;
}

function detectLarkSyncIntent(rawText) {
  const lower = String(rawText || '').toLowerCase();
  const mentionsLark = lower.includes('lark') || lower.includes('lắc') || lower.includes('lác');
  if (!mentionsLark) return false;
  return /(?:cập\s*nhật|cập\s*nhập|cap\s*nhat|cap\s*nhap|đồng\s*bộ|dong\s*bo|làm\s*mới|lam\s*moi|tải\s*lại|lấy\s*lại|update|sync|refresh|mới\s*nhất)/i.test(
    lower
  );
}

function detectTikTokBusinessSyncIntent(rawText) {
  const lower = String(rawText || '').toLowerCase();
  if (!/(tiktok\s*business|tiktok\s*buness|tiktok\s*ads|ads\s*manager|trình\s*quản\s*lý\s*quảng\s*cáo)/i.test(lower)) {
    return false;
  }
  return /(cập\s*nhật|cập\s*nhập|cap\s*nhat|cap\s*nhap|đồng\s*bộ|lấy|nạp|kéo|hút|thêm)/i.test(lower);
}

function detectTikTokSyncIntent(rawText) {
  const lower = String(rawText || '').toLowerCase();
  const mentionsTikTok = lower.includes('tiktok') || lower.includes('tik tok') || lower.includes('looran.official');
  if (!mentionsTikTok) return false;
  return /(?:cập\s*nhật|cập\s*nhập|cap\s*nhat|cap\s*nhap|đồng\s*bộ|dong\s*bo|làm\s*mới|lam\s*moi|tải\s*lại|lấy\s*lại|lấy\s*dữ\s*liệu|vào\s*tiktok\s*studio|kéo\s*dữ\s*liệu|update|sync|refresh)/i.test(
    lower
  );
}

function detectZaloSyncIntent(rawText) {
  const lower = String(rawText || '').toLowerCase();
  if (!lower.includes('zalo') && !lower.includes('gia lô') && !lower.includes('za lô')) return null;
  // Exclude pure "mở zalo" app launch unless asking about groups/updates/news
  const mentionsUpdateOrGroup =
    /(?:nhóm|group|cập\s*nhật|cập\s*nhập|cap\s*nhat|cap\s*nhap|đồng\s*bộ|kiểm\s*tra|xem|báo\s*cáo|tình\s*hình|tin\s*nhắn|có\s*gì\s*mới|tóm\s*tắt|lấy\s*thông\s*tin)/i.test(
      lower
    );
  if (!mentionsUpdateOrGroup) return null;

  let department = 'all';
  if (/thiết\s*kế|design|\btke\b/.test(lower)) department = 'design';
  else if (/media|quay\s*dựng|video/.test(lower)) department = 'media';
  else if (/marketing|\bmkt\b|\bads\b|content/.test(lower)) department = 'marketing';
  else if (/kinh\s*doanh|sale|booking|ctv|koc|ecom/.test(lower)) department = 'sales';
  else if (/kế\s*toán|thanh\s*toán|tài\s*chính/.test(lower)) department = 'accounting';
  else if (/kho\s*vận|\bkho\b|bao\s*bì/.test(lower)) department = 'warehouse';
  else if (/vận\s*hành/.test(lower)) department = 'operations';
  else if (/nhân\s*sự|\bhr\b|tuyển\s*dụng/.test(lower)) department = 'hr';

  const wantsLiveSync =
    /(?:vào|cập\s*nhật|cập\s*nhập|cap\s*nhat|cap\s*nhap|đồng\s*bộ|kiểm\s*tra|lấy\s*thông\s*tin|làm\s*mới|kéo)/i.test(
      lower
    );
  return { department, wantsLiveSync };
}

export async function processMessage(message, sessionId = 'default', context = {}) {
  // Normalize spoken STT phonetic transcription "Lô Rừn" -> "LOORAN" so all tools & LLM match seamlessly
  const normalizedMessage = String(message || '').replace(/\blô\s*(?:rừn|rừng|rần)\b/gi, 'LOORAN');

  // 0. Deterministic Zalo Work Groups Sync / Digest when user commands checking or updating Zalo groups!
  const zaloIntent = detectZaloSyncIntent(normalizedMessage);
  if (zaloIntent && context.isRemoteClient) {
    return { reply: 'Dạ, phần nhóm Zalo là thông tin nội bộ nên chỉ xem được trên máy của anh Hiếu thôi ạ.', actions: [], mode: 'zalo-restricted' };
  }
  if (zaloIntent && zaloIntent.wantsLiveSync) {
    const zRes = await syncZaloGroupsNow({ department: zaloIntent.department });
    sessions.delete(sessionId);
    const history = getHistory(sessionId);
    history.push({ role: 'user', text: normalizedMessage });
    history.push({ role: 'assistant', text: zRes.reply });
    return {
      reply: zRes.reply,
      actions: [
        {
          tool: 'sync_zalo_groups',
          args: { department: zaloIntent.department },
          result: { syncedAt: zRes.syncedAt, liveSynced: zRes.liveSynced },
        },
      ],
      freshZaloUpdates: zRes.updates || null,
      openZaloModal: true,
      zaloDepartmentFilter: zaloIntent.department,
      mode: 'zalo-live-sync',
    };
  }

  // 0a-biz. Deterministic Zero-Login TikTok Business Auto-Pull (from Cốc Cốc Ctrl+C clipboard or Downloads CSV)
  if (detectTikTokBusinessSyncIntent(normalizedMessage)) {
    const bizRes = await autoPullTikTokBusinessFromHost();
    const replyText = bizRes.ok ? bizRes.reply : bizRes.error;
    sessions.delete(sessionId);
    const history = getHistory(sessionId);
    history.push({ role: 'user', text: normalizedMessage });
    history.push({ role: 'assistant', text: replyText });
    return {
      reply: replyText,
      actions: [{ tool: 'tiktok_business_auto_pull', args: {}, result: { ok: bizRes.ok, syncedAt: bizRes.syncedAt } }],
      freshTikTokReport: bizRes.dashboard || null,
      openAnalyticsDashboard: 'tiktok',
      mode: 'tiktok-business-sync',
    };
  }

  // 0a. Deterministic Autonomous TikTok Studio Sync when user asks Luna to pull/update TikTok Studio!
  if (detectTikTokSyncIntent(normalizedMessage)) {
    const tkRes = await syncTikTokStudioNow();
    sessions.delete(sessionId);
    const history = getHistory(sessionId);
    history.push({ role: 'user', text: normalizedMessage });
    history.push({ role: 'assistant', text: tkRes.reply });
    return {
      reply: tkRes.reply,
      actions: [
        {
          tool: 'sync_tiktok_studio',
          args: {},
          result: { syncedAt: tkRes.syncedAt, liveSynced: tkRes.liveSynced, needsLogin: Boolean(tkRes.needsLogin) },
        },
      ],
      freshTikTokReport: tkRes.dashboard || null,
      openAnalyticsDashboard: 'tiktok',
      mode: 'tiktok-live-sync',
    };
  }

  // 0. Deterministic Live Lark Sync & Cache/History Refresh when user asks to re-update from Lark link!
  if (detectLarkSyncIntent(normalizedMessage)) {
    const syncRes = await syncLarkDataNow();
    // Clear older chat turns in this session that may contain stale historical Lark numbers so future AI turns use 100% fresh stats!
    sessions.delete(sessionId);
    const history = getHistory(sessionId);
    history.push({ role: 'user', text: normalizedMessage });
    history.push({ role: 'assistant', text: syncRes.reply });

    const lower = normalizedMessage.toLowerCase();
    const targetTeam = lower.includes('media') && !lower.includes('thiết kế') ? 'media' : 'design';
    return {
      reply: syncRes.reply,
      actions: [{ tool: 'sync_lark_data', args: {}, result: { syncedAt: syncRes.syncedAt, method: syncRes.method } }],
      freshLarkReports: syncRes.reports,
      navigateTo: targetTeam,
      openDesignTab: targetTeam === 'design' ? 'deadline' : null,
      openMediaTab: targetTeam === 'media' ? 'deadline' : null,
      mode: 'lark-live-sync',
    };
  }

  // Fast, 100% deterministic path when anh Hiếu commands taking a Lark task (e.g. DS352) or brief into ChatGPT / Gemini!
  const directDispatch = detectWebAiDispatchIntent(normalizedMessage);
  if (directDispatch) {
    const toolArgs = {
      brief: normalizedMessage,
      lark_code: directDispatch.larkCode || undefined,
      engine: directDispatch.engine,
      ratio: directDispatch.ratio,
      auto_submit: true,
    };
    const res = await executeTool('design_image', toolArgs, context);
    const reply = res.ok ? res.message : res.error;
    const history = getHistory(sessionId);
    history.push({ role: 'user', text: normalizedMessage });
    history.push({ role: 'assistant', text: reply });
    trimHistory(history);
    return {
      reply,
      actions: [{ tool: 'design_image', args: toolArgs, result: res }],
      navigateTo: res.navigateTo || 'design',
      openDesignTab: res.openDesignTab || 'library',
      designResult: res,
      mode: 'direct-dispatch',
    };
  }

  const settings = getSettings();
  const provider = settings.provider || 'gemini';

  if (provider === 'gemini' && settings.geminiApiKey) {
    return runGemini(normalizedMessage, sessionId, settings, context);
  }
  if (provider === 'openai' && settings.openaiApiKey) {
    return runOpenAI(normalizedMessage, sessionId, settings, context);
  }
  if (settings.geminiApiKey) {
    return runGemini(normalizedMessage, sessionId, settings, context);
  }
  if (settings.openaiApiKey) {
    return runOpenAI(normalizedMessage, sessionId, settings, context);
  }

  return runLocalFallback(normalizedMessage, context);
}

function toGeminiTools() {
  return [
    {
      functionDeclarations: TOOL_DEFINITIONS.map((t) => ({
        name: t.name,
        description: t.description,
        parameters: t.parameters,
      })),
    },
  ];
}

async function runGemini(userText, sessionId, settings, context = {}) {
  const history = getHistory(sessionId);
  const contents = [
    ...history.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.text }],
    })),
    { role: 'user', parts: [{ text: userText }] },
  ];

  const actions = [];
  const model = settings.geminiModel || 'gemini-3.5-flash-lite';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(settings.geminiApiKey)}`;

  let finalReply = '';

  for (let step = 0; step < 4; step++) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: getSystemPrompt(settings, context) }] },
        contents,
        tools: toGeminiTools(),
        generationConfig: { temperature: 0.6 },
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error?.message || `Gemini API lỗi HTTP ${res.status}`);
    }

    const parts = data?.candidates?.[0]?.content?.parts || [];
    const fnCalls = parts.filter((p) => p.functionCall);

    if (fnCalls.length === 0) {
      finalReply = parts
        .map((p) => p.text || '')
        .join('')
        .trim();
      break;
    }

    contents.push({ role: 'model', parts });

    const fnResponses = [];
    for (const part of fnCalls) {
      const { name, args } = part.functionCall;
      const result = await executeTool(name, args || {}, context);
      actions.push({ tool: name, args: args || {}, result });
      fnResponses.push({
        functionResponse: {
          name,
          response: result,
        },
      });
    }
    contents.push({ role: 'user', parts: fnResponses });
  }

  if (actions.length === 1 && actions[0].tool === 'switch_department' && actions[0].result?.exactAnnouncement) {
    finalReply = actions[0].result.exactAnnouncement;
  } else if (!finalReply) {
    finalReply = actions.length > 0 ? 'Em đã thực hiện xong yêu cầu của anh Hiếu.' : 'Xin lỗi anh Hiếu, em chưa nhận được phản hồi từ AI.';
  }

  history.push({ role: 'user', text: userText });
  history.push({ role: 'assistant', text: finalReply });
  trimHistory(history);

  const navigateTo = extractNavigateTo(actions, userText);
  const designAction = actions.find((a) => a.tool === 'design_image')?.result || null;
  const mediaAction = actions.find((a) => a.tool === 'query_media_archive')?.result || null;
  const reportAction = actions.find((a) => a.tool === 'query_lark_report')?.result || null;
  const syncAction = actions.find((a) => a.tool === 'sync_lark_data')?.result || null;
  const tkSyncAction = actions.find((a) => a.tool === 'sync_tiktok_studio')?.result || null;
  const zaloAction =
    actions.find((a) => a.tool === 'sync_zalo_groups')?.result ||
    actions.find((a) => a.tool === 'query_zalo_updates')?.result ||
    null;
  const dashAction = actions.find((a) => a.tool === 'open_team_report_dashboard')?.result || null;
  const inferredDash =
    (tkSyncAction ? 'tiktok' : null) || dashAction?.openAnalyticsDashboard || detectAnalyticsReportIntent(userText);
  return {
    reply: finalReply,
    actions,
    freshLarkReports: syncAction?.reports || (reportAction || inferredDash || actions.some((a) => a.tool === 'create_order' || a.tool === 'update_order' || a.tool === 'create_content_order') ? getAllLarkReports() : null),
    freshTikTokReport: tkSyncAction?.dashboard || null,
    freshZaloUpdates: zaloAction?.updates || null,
    openZaloModal: Boolean(zaloAction?.openZaloModal || actions.some((a) => a.tool === 'sync_zalo_groups')),
    navigateTo: inferredDash ? null : navigateTo,
    openAnalyticsDashboard: inferredDash || null,
    analyticsPeriod: dashAction?.analyticsPeriod || '30d',
    openOrderHub: actions.map((a) => a.result?.openOrderHub).find(Boolean) || null,
    openDesignTab: reportAction?.openDesignTab || designAction?.openDesignTab || null,
    designResult: designAction,
    openMediaTab: reportAction?.openMediaTab || mediaAction?.openMediaTab || null,
    mediaCreatorFilter: mediaAction?.mediaCreatorFilter || null,
    reportFilter: reportAction?.reportFilter || null,
    mode: `gemini (${model})`,
  };
}

function toOpenAITools() {
  return TOOL_DEFINITIONS.map((t) => ({
    type: 'function',
    function: {
      name: t.name,
      description: t.description,
      parameters: t.parameters,
    },
  }));
}

async function runOpenAI(userText, sessionId, settings, context = {}) {
  const history = getHistory(sessionId);
  const messages = [
    { role: 'system', content: getSystemPrompt(settings, context) },
    ...history.map((m) => ({ role: m.role, content: m.text })),
    { role: 'user', content: userText },
  ];

  const actions = [];
  const model = settings.openaiModel || 'gpt-4o-mini';
  let finalReply = '';

  for (let step = 0; step < 4; step++) {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.openaiApiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        tools: toOpenAITools(),
        tool_choice: 'auto',
        temperature: 0.6,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error?.message || `OpenAI API lỗi HTTP ${res.status}`);
    }

    const msg = data?.choices?.[0]?.message;
    if (!msg) break;

    if (!msg.tool_calls || msg.tool_calls.length === 0) {
      finalReply = (msg.content || '').trim();
      break;
    }

    messages.push(msg);
    for (const tc of msg.tool_calls) {
      let args = {};
      try {
        args = JSON.parse(tc.function.arguments || '{}');
      } catch {
        args = {};
      }
      const result = await executeTool(tc.function.name, args, context);
      actions.push({ tool: tc.function.name, args, result });
      messages.push({
        role: 'tool',
        tool_call_id: tc.id,
        content: JSON.stringify(result),
      });
    }
  }

  if (actions.length === 1 && actions[0].tool === 'switch_department' && actions[0].result?.exactAnnouncement) {
    finalReply = actions[0].result.exactAnnouncement;
  } else if (!finalReply) {
    finalReply = actions.length > 0 ? 'Em đã thực hiện xong yêu cầu của anh Hiếu.' : 'Xin lỗi anh Hiếu, em chưa nhận được phản hồi từ AI.';
  }

  history.push({ role: 'user', text: userText });
  history.push({ role: 'assistant', text: finalReply });
  trimHistory(history);

  const navigateTo = extractNavigateTo(actions, userText);
  const designAction = actions.find((a) => a.tool === 'design_image')?.result || null;
  const mediaAction = actions.find((a) => a.tool === 'query_media_archive')?.result || null;
  const reportAction = actions.find((a) => a.tool === 'query_lark_report')?.result || null;
  const syncAction = actions.find((a) => a.tool === 'sync_lark_data')?.result || null;
  const tkSyncAction = actions.find((a) => a.tool === 'sync_tiktok_studio')?.result || null;
  const zaloAction =
    actions.find((a) => a.tool === 'sync_zalo_groups')?.result ||
    actions.find((a) => a.tool === 'query_zalo_updates')?.result ||
    null;
  const dashAction = actions.find((a) => a.tool === 'open_team_report_dashboard')?.result || null;
  const inferredDash =
    (tkSyncAction ? 'tiktok' : null) || dashAction?.openAnalyticsDashboard || detectAnalyticsReportIntent(userText);
  return {
    reply: finalReply,
    actions,
    freshLarkReports: syncAction?.reports || (reportAction || inferredDash || actions.some((a) => a.tool === 'create_order' || a.tool === 'update_order' || a.tool === 'create_content_order') ? getAllLarkReports() : null),
    freshTikTokReport: tkSyncAction?.dashboard || null,
    freshZaloUpdates: zaloAction?.updates || null,
    openZaloModal: Boolean(zaloAction?.openZaloModal || actions.some((a) => a.tool === 'sync_zalo_groups')),
    navigateTo: inferredDash ? null : navigateTo,
    openAnalyticsDashboard: inferredDash || null,
    analyticsPeriod: dashAction?.analyticsPeriod || '30d',
    openOrderHub: actions.map((a) => a.result?.openOrderHub).find(Boolean) || null,
    openDesignTab: reportAction?.openDesignTab || designAction?.openDesignTab || null,
    designResult: designAction,
    openMediaTab: reportAction?.openMediaTab || mediaAction?.openMediaTab || null,
    mediaCreatorFilter: mediaAction?.mediaCreatorFilter || null,
    reportFilter: reportAction?.reportFilter || null,
    mode: `openai (${model})`,
  };
}

function detectAnalyticsReportIntent(userText) {
  const lower = String(userText || '').toLowerCase().trim();

  // Direct TikTok channel progress / report detection
  if (
    (lower.includes('tiktok') || lower.includes('tik tok') || lower.includes('looran.official') || lower.includes('kênh nhà')) &&
    !lower.includes('thiết kế ảnh') &&
    !lower.includes('tạo ảnh') &&
    !lower.includes('vẽ ảnh')
  ) {
    return 'tiktok';
  }

  const asksReport =
    lower.includes('báo cáo') ||
    lower.includes('bao cao') ||
    lower.includes('tiến độ phát triển kênh') ||
    lower.includes('phát triển kênh') ||
    lower.includes('dashboard') ||
    lower.includes('chỉ số') ||
    lower.includes('chi so') ||
    lower.includes('kpi') ||
    lower.includes('thống kê') ||
    lower.includes('hiệu suất');
  if (!asksReport) return null;

  // Exclude specific raw Lark item listing requests if explicitly asking for unassigned/incomplete item codes only
  if ((lower.includes('mã bài') || lower.includes('liệt kê')) && !lower.includes('chỉ số') && !lower.includes('dashboard')) {
    return null;
  }

  if (
    lower.includes('các team') ||
    lower.includes('cac team') ||
    lower.includes('các phòng') ||
    lower.includes('toàn công ty') ||
    lower.includes('tổng hợp') ||
    lower.includes('tất cả')
  ) {
    return 'all';
  }
  if (lower.includes('thiết kế') || lower.includes('thiet ke') || lower.includes('tke') || lower.includes('design')) return 'design';
  if (lower.includes('media') || lower.includes('quay dựng') || lower.includes('video')) return 'media';
  if (lower.includes('marketing') || lower.includes('mkt') || lower.includes('ads')) return 'marketing';
  if (lower.includes('kinh doanh') || lower.includes('sale') || lower.includes('booking') || lower.includes('ecom') || lower.includes('ctv')) return 'sales';
  if (lower.includes('kế toán') || lower.includes('ke toan') || lower.includes('tài chính') || lower.includes('thanh toán')) return 'accounting';
  if (lower.includes('kho vận') || lower.includes('kho van') || lower.includes('bao bì') || lower.includes('kho')) return 'warehouse';
  if (lower.includes('vận hành') || lower.includes('van hanh')) return 'operations';
  if (lower.includes('nhân sự') || lower.includes('nhan su') || lower.includes('hr') || lower.includes('tuyển dụng')) return 'hr';
  return 'all';
}

function extractNavigateTo(actions, userText) {
  for (let i = actions.length - 1; i >= 0; i--) {
    if (actions[i]?.result?.navigateTo) {
      return actions[i].result.navigateTo;
    }
  }
  const intent = detectDepartmentIntent(userText);
  return intent ? intent.target : null;
}

async function runLocalFallback(rawText, context = {}) {
  const text = rawText.trim();
  const lower = text.toLowerCase();
  const actions = [];

  // Executive Team Report Dashboard (Motion + Professional KPI Dashboard)
  const dashTeam = detectAnalyticsReportIntent(text);
  if (dashTeam) {
    const dashRes = handleOpenTeamReportDashboard({ team: dashTeam, period: '30d' });
    actions.push({ tool: 'open_team_report_dashboard', args: { team: dashTeam }, result: dashRes });
    return {
      reply: dashRes.reply,
      actions,
      openAnalyticsDashboard: dashTeam,
      analyticsPeriod: '30d',
      mode: 'local-fallback',
    };
  }

  // Lark Progress Report queries (Design & Media)
  if (
    lower.includes('báo cáo') ||
    lower.includes('tiến độ') ||
    lower.includes('lark') ||
    lower.includes('chưa hoàn thành') ||
    lower.includes('ấn phẩm') ||
    lower.includes('chờ duyệt') ||
    lower.includes('hương ly')
  ) {
    const team = lower.includes('media') && !lower.includes('thiết kế') && !lower.includes('tke')
      ? 'media'
      : lower.includes('thiết kế') || lower.includes('tke') || lower.includes('hương ly')
        ? 'design'
        : 'both';
    const filter = lower.includes('chưa') || lower.includes('chờ duyệt')
      ? 'incomplete'
      : lower.includes('đã hoàn thành') || lower.includes('đã xong')
        ? 'completed'
        : 'all';
    const res = queryLarkReport({ team, filter });
    actions.push({ tool: 'query_lark_report', args: { team, filter }, result: res });
    return {
      reply: res.reply,
      actions,
      navigateTo: res.navigateTo,
      openDesignTab: res.openDesignTab || null,
      openMediaTab: res.openMediaTab || null,
      reportFilter: res.reportFilter || null,
      mode: 'local-fallback',
    };
  }

  // AI Image Design via ChatGPT / Gemini
  const isImageDesign =
    /(?:thiết kế|tke|tạo|làm|vẽ)\s+(?:ảnh|hình|poster|banner|feed|story|reels)/i.test(lower) ||
    ((lower.includes('chatgpt') || lower.includes('gemini')) && (lower.includes('ảnh') || lower.includes('hình')));
  if (isImageDesign) {
    const engine = lower.includes('gemini')
      ? 'gemini-web'
      : lower.includes('trực tiếp') || lower.includes('api')
        ? 'api'
        : 'chatgpt-web';
    const ratio =
      lower.includes('9:16') || lower.includes('story') || lower.includes('reels') || lower.includes('tiktok')
        ? '9:16'
        : lower.includes('1:1') || lower.includes('vuông')
          ? '1:1'
          : '4:5';
    const res = await executeTool('design_image', { brief: text, engine, ratio, auto_submit: true }, context);
    actions.push({ tool: 'design_image', args: { brief: text, engine, ratio }, result: res });
    return {
      reply: res.ok ? res.message : res.error,
      actions,
      navigateTo: 'design',
      openDesignTab: 'studio',
      designResult: res,
      mode: 'local-fallback',
    };
  }

  // Department navigation & LOORAN Design Team queries
  const deptIntent = detectDepartmentIntent(text);
  if (deptIntent) {
    if (deptIntent.target === 'hub') {
      const nav = await executeTool('switch_department', { department: 'hub' });
      actions.push({ tool: 'switch_department', args: { department: 'hub' }, result: nav });
      return {
        reply: 'Dạ, em đưa sếp về lại trang chính trung tâm rồi nghen sếp.',
        actions,
        navigateTo: 'hub',
        mode: 'local-fallback',
      };
    }

    if (deptIntent.target === 'design') {
      const isSpecificQuery =
        lower.includes('giá trị') ||
        lower.includes('tagline') ||
        lower.includes('câu thương hiệu') ||
        lower.includes('diếp cá') ||
        lower.includes('sản phẩm') ||
        lower.includes('mặt nạ') ||
        lower.includes('mask') ||
        lower.includes('serum') ||
        lower.includes('kem') ||
        lower.includes('ipcr') ||
        lower.includes('keheto') ||
        lower.includes('kanna') ||
        lower.includes('bố cục') ||
        lower.includes('lá bài') ||
        lower.includes('giỏ hàng') ||
        lower.includes('12.12') ||
        lower.includes('khóa') ||
        lower.includes('người mẫu') ||
        lower.includes('tách nền') ||
        lower.includes('phiếu duyệt') ||
        lower.includes('duyệt') ||
        lower.includes('tỷ lệ') ||
        lower.includes('kích thước') ||
        lower.includes('4:5') ||
        lower.includes('9:16');

      if (isSpecificQuery) {
        const res = queryLooranDesign(text);
        actions.push({ tool: 'query_looran_design', args: { topic: text }, result: res });
        return {
          reply: res.reply,
          actions,
          navigateTo: 'design',
          mode: 'local-fallback',
        };
      }

      const nav = await executeTool('switch_department', { department: 'design' });
      actions.push({ tool: 'switch_department', args: { department: 'design' }, result: nav });
      return {
        reply: getDepartmentOpenAnnouncement('design'),
        actions,
        navigateTo: 'design',
        mode: 'local-fallback',
      };
    }

    if (deptIntent.target === 'media') {
      const isSpecificMediaQuery =
        lower.includes('order') ||
        lower.includes('kịch bản') ||
        lower.includes('claim') ||
        lower.includes('quang anh') ||
        lower.includes('thành ánh') ||
        lower.includes('kenaa') ||
        lower.includes('hvnh') ||
        lower.includes('ipcr') ||
        lower.includes('sự kiện') ||
        lower.includes('đã làm');

      if (isSpecificMediaQuery) {
        const res = queryMediaArchive(text);
        actions.push({ tool: 'query_media_archive', args: { topic: text }, result: res });
        return {
          reply: res.reply,
          actions,
          navigateTo: 'media',
          openMediaTab: res.tab || 'overview',
          mediaCreatorFilter: res.creatorFilter || null,
          mode: 'local-fallback',
        };
      }

      const nav = await executeTool('switch_department', { department: 'media' });
      actions.push({ tool: 'switch_department', args: { department: 'media' }, result: nav });
      return {
        reply: getDepartmentOpenAnnouncement('media'),
        actions,
        navigateTo: 'media',
        mode: 'local-fallback',
      };
    }

    const nav = await executeTool('switch_department', { department: deptIntent.target });
    actions.push({ tool: 'switch_department', args: { department: deptIntent.target }, result: nav });
    return {
      reply: getDepartmentOpenAnnouncement(deptIntent.target),
      actions,
      navigateTo: deptIntent.target,
      mode: 'local-fallback',
    };
  }

  // Open app / website
  const openMatch = lower.match(/^(?:hãy\s+)?(?:mở|bật|khởi động)\s+(.+)$/);
  if (openMatch && !lower.includes('âm lượng') && !lower.includes('tiếng')) {
    const target = openMatch[1].trim();
    const res = await executeTool('open_application', { target });
    actions.push({ tool: 'open_application', args: { target }, result: res });
    return {
      reply: res.ok ? `Đã mở ${target} cho bạn.` : res.error,
      actions,
      mode: 'local-fallback',
    };
  }

  // Volume control
  if (lower.includes('âm lượng') || lower.includes('loa') || lower.includes('tắt tiếng') || lower.includes('bật tiếng')) {
    const numMatch = lower.match(/(\d{1,3})\s*%?/);
    let args;
    if (lower.includes('tắt tiếng') || lower.includes('im lặng')) {
      args = { action: 'mute' };
    } else if (lower.includes('bật tiếng')) {
      args = { action: 'unmute' };
    } else if (lower.includes('tăng') || lower.includes('to lên')) {
      args = { action: 'up', level: numMatch ? Number(numMatch[1]) : 10 };
    } else if (lower.includes('giảm') || lower.includes('nhỏ xuống')) {
      args = { action: 'down', level: numMatch ? Number(numMatch[1]) : 10 };
    } else if (numMatch) {
      args = { action: 'set', level: Number(numMatch[1]) };
    }
    if (args) {
      const res = await executeTool('control_volume', args);
      actions.push({ tool: 'control_volume', args, result: res });
      return { reply: res.ok ? res.message : res.error, actions, mode: 'local-fallback' };
    }
  }

  // Time & System info
  if (lower.includes('mấy giờ') || lower.includes('hôm nay ngày') || lower.includes('thông tin máy') || lower.includes('pin')) {
    const res = await executeTool('system_action', { action: 'get_info' });
    actions.push({ tool: 'system_action', args: { action: 'get_info' }, result: res });
    return {
      reply: `Bây giờ là ${res.time}, ${res.date}. RAM: ${res.ram}. Pin: ${res.battery}.`,
      actions,
      mode: 'local-fallback',
    };
  }

  // Screenshot / Lock
  if (lower.includes('chụp màn hình') || lower.includes('chụp ảnh màn hình')) {
    const res = await executeTool('system_action', { action: 'take_screenshot' });
    actions.push({ tool: 'system_action', args: { action: 'take_screenshot' }, result: res });
    return { reply: res.ok ? 'Đã chụp ảnh màn hình và lưu vào thư mục Screenshots.' : res.error, actions, mode: 'local-fallback' };
  }
  if (lower.includes('khóa màn hình') || lower.includes('khóa máy')) {
    const res = await executeTool('system_action', { action: 'lock_screen' });
    actions.push({ tool: 'system_action', args: { action: 'lock_screen' }, result: res });
    return { reply: 'Đang khóa màn hình máy tính.', actions, mode: 'local-fallback' };
  }

  // Weather
  if (lower.includes('thời tiết')) {
    const cityMatch = text.match(/(?:ở|tại)\s+([^\d?!.,]+)/i);
    const city = cityMatch ? cityMatch[1].trim() : undefined;
    const res = await executeTool('get_weather', { city });
    actions.push({ tool: 'get_weather', args: { city }, result: res });
    if (res.ok) {
      return {
        reply: `Thời tiết tại ${res.city} hiện là ${res.description}, nhiệt độ ${res.temperature_c} độ C, độ ẩm ${res.humidity_percent}%, gió ${res.wind_kmh} km/h.`,
        actions,
        mode: 'local-fallback',
      };
    }
    return { reply: res.error, actions, mode: 'local-fallback' };
  }

  // News
  if (lower.includes('tin tức') || lower.includes('đọc báo') || lower.includes('tin mới')) {
    let category = 'moi-nhat';
    if (lower.includes('công nghệ')) category = 'cong-nghe';
    else if (lower.includes('kinh doanh')) category = 'kinh-doanh';
    else if (lower.includes('thể thao')) category = 'the-thao';
    else if (lower.includes('thế giới')) category = 'the-gioi';
    const res = await executeTool('get_news', { category });
    actions.push({ tool: 'get_news', args: { category }, result: res });
    if (res.ok && res.headlines.length > 0) {
      const list = res.headlines.map((h, i) => `${i + 1}. ${h.title}`).join('. ');
      return { reply: `Các tin nổi bật hôm nay: ${list}`, actions, mode: 'local-fallback' };
    }
    return { reply: res.error || 'Không tải được tin tức lúc này.', actions, mode: 'local-fallback' };
  }

  // Search files
  const fileMatch = text.match(/tìm\s+(?:file|tệp|tài liệu)\s+(.+)/i);
  if (fileMatch) {
    const query = fileMatch[1].trim();
    const res = await executeTool('search_files', { query });
    actions.push({ tool: 'search_files', args: { query }, result: res });
    if (res.ok && res.count > 0) {
      const names = res.files.slice(0, 3).map((f) => f.name).join(', ');
      return { reply: `Tôi tìm thấy ${res.count} kết quả cho "${query}", gồm: ${names}.`, actions, mode: 'local-fallback' };
    }
    return { reply: `Không tìm thấy file nào khớp với "${query}".`, actions, mode: 'local-fallback' };
  }

  // Create reminder
  const remMatch = text.match(/nhắc(?:\s+tôi)?\s+(?:sau\s+)?(\d+)\s*phút(?:\s+nữa)?\s+(.+)/i);
  if (remMatch) {
    const in_minutes = Number(remMatch[1]);
    const title = remMatch[2].trim();
    const res = await executeTool('create_reminder', { title, in_minutes });
    actions.push({ tool: 'create_reminder', args: { title, in_minutes }, result: res });
    return {
      reply: `Đã đặt nhắc nhở "${title}" sau ${in_minutes} phút, lúc ${res.formattedTime}.`,
      actions,
      mode: 'local-fallback',
    };
  }

  // Type text
  const typeMatch = text.match(/^(?:gõ|nhập)\s+(.+)$/i);
  if (typeMatch) {
    const content = typeMatch[1].trim();
    const res = await executeTool('type_text', { text: content });
    actions.push({ tool: 'type_text', args: { text: content }, result: res });
    return { reply: res.ok ? `Đã gõ: "${content}".` : res.error, actions, mode: 'local-fallback' };
  }

  // Search web
  const searchMatch = text.match(/^(?:tìm kiếm|tra cứu|google)\s+(.+)$/i);
  if (searchMatch) {
    const query = searchMatch[1].trim();
    const res = await executeTool('search_web', { query });
    actions.push({ tool: 'search_web', args: { query }, result: res });
    return {
      reply: res.summary ? `${res.title}: ${res.summary}` : res.message || `Đã tra cứu "${query}".`,
      actions,
      mode: 'local-fallback',
    };
  }

  return {
    reply:
      'Dạ, em đang ở chế độ cơ bản nha. Bạn cứ nói "Gọi team thiết kế", "Kiểm tra phiếu duyệt LOORAN", "Mở Chrome", "Thời tiết hôm nay" hoặc vào Cài đặt thêm API Key để nói chuyện với em tự nhiên hơn nè!',
    actions,
    mode: 'local-fallback',
  };
}
