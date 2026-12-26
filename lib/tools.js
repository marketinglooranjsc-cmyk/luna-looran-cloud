import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { addReminder, deleteReminder, getReminders, getSettings } from './storage.js';
import { DEPARTMENTS, queryLooranDesign } from './departments.js';
import { buildLooranDesignPrompt, dispatchToWebAI, generateImageViaApi } from './design_ai.js';
import { queryMediaArchive } from './media_data.js';
import { extractLarkTaskCode, getAllLarkReports, getLarkTaskByCode, queryLarkReport } from './lark_report.js';
import { syncLarkDataNow } from './lark_sync.js';
import { voiceCreateContent, voiceCreateOrder, voiceUpdateOrder } from './order_hub.js';
import { getTikTokDashboardData, syncTikTokStudioNow } from './tiktok_sync.js';
import { queryZaloUpdates, syncZaloGroupsNow } from './zalo_sync.js';
import { DEPARTMENT_DRIVE_DATA, queryGoogleDrive } from './drive_data.js';

function runPowerShell(script, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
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

function psEscape(str) {
  return String(str).replace(/'/g, "''");
}

const APP_MAP = {
  chrome: 'chrome',
  'google chrome': 'chrome',
  edge: 'msedge',
  'microsoft edge': 'msedge',
  notepad: 'notepad',
  'ghi chú': 'notepad',
  calculator: 'calc',
  calc: 'calc',
  'máy tính': 'calc',
  explorer: 'explorer',
  'file explorer': 'explorer',
  'thư mục': 'explorer',
  paint: 'mspaint',
  cmd: 'cmd',
  terminal: 'wt',
  powershell: 'powershell',
  'task manager': 'taskmgr',
  settings: 'ms-settings:',
  'cài đặt': 'ms-settings:',
  vscode: 'code',
  'vs code': 'code',
  'visual studio code': 'code',
  word: 'winword',
  excel: 'excel',
  powerpoint: 'powerpnt',
  spotify: 'spotify:',
  store: 'ms-windows-store:',
  snipping: 'ms-screenclip:',
  youtube: 'https://www.youtube.com',
  facebook: 'https://www.facebook.com',
  google: 'https://www.google.com',
  gmail: 'https://mail.google.com',
  chatgpt: 'https://chatgpt.com',
  gemini: 'https://gemini.google.com',
};

const WEATHER_CODES_VI = {
  0: 'Trời quang đãng',
  1: 'Ít mây',
  2: 'Có mây rải rác',
  3: 'Nhiều mây',
  45: 'Có sương mù',
  48: 'Sương mù đóng băng',
  51: 'Mưa phùn nhẹ',
  53: 'Mưa phùn vừa',
  55: 'Mưa phùn dày',
  61: 'Mưa nhẹ',
  63: 'Mưa vừa',
  65: 'Mưa to',
  71: 'Tuyết rơi nhẹ',
  80: 'Mưa rào nhẹ',
  81: 'Mưa rào vừa',
  82: 'Mưa rào lớn',
  95: 'Có dông',
  96: 'Dông kèm mưa đá nhẹ',
  99: 'Dông kèm mưa đá lớn',
};

const NEWS_FEEDS = {
  'moi-nhat': 'https://vnexpress.net/rss/tin-moi-nhat.rss',
  'cong-nghe': 'https://vnexpress.net/rss/so-hoa.rss',
  'kinh-doanh': 'https://vnexpress.net/rss/kinh-doanh.rss',
  'the-gioi': 'https://vnexpress.net/rss/the-gioi.rss',
  'the-thao': 'https://vnexpress.net/rss/the-thao.rss',
  'giai-tri': 'https://vnexpress.net/rss/giai-tri.rss',
};

export const TOOL_DEFINITIONS = [
  {
    name: 'open_application',
    description:
      'Mở một ứng dụng trên máy tính Windows (Chrome, Notepad, Calculator, VS Code, Explorer, Word, Excel, Spotify, Settings...) hoặc mở một trang web/URL.',
    parameters: {
      type: 'object',
      properties: {
        target: {
          type: 'string',
          description: 'Tên ứng dụng (ví dụ: chrome, notepad, calculator, vscode, explorer, youtube) hoặc đường dẫn URL đầy đủ.',
        },
      },
      required: ['target'],
    },
  },
  {
    name: 'control_volume',
    description: 'Điều chỉnh âm lượng hệ thống Windows: tăng, giảm, tắt tiếng, bật tiếng hoặc đặt theo phần trăm (0-100).',
    parameters: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: ['up', 'down', 'mute', 'unmute', 'set'],
          description: 'Hành động điều chỉnh âm lượng.',
        },
        level: {
          type: 'number',
          description: 'Mức âm lượng (0-100) khi action là set, hoặc số bước (mặc định 5) khi up/down.',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'search_files',
    description: 'Tìm kiếm tệp tin trên máy tính trong các thư mục phổ biến (Desktop, Documents, Downloads, Pictures) hoặc một thư mục cụ thể.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Từ khóa tên file cần tìm (không phân biệt hoa thường).',
        },
        folder: {
          type: 'string',
          description: 'Thư mục cụ thể (desktop, documents, downloads, pictures hoặc đường dẫn đầy đủ). Bỏ trống để tìm trên các thư mục chính.',
        },
        open_first: {
          type: 'boolean',
          description: 'Nếu true, tự động mở file đầu tiên tìm thấy.',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'type_text',
    description: 'Gõ hoặc dán một đoạn văn bản (hỗ trợ tiếng Việt có dấu) vào cửa sổ đang mở trên máy tính.',
    parameters: {
      type: 'object',
      properties: {
        text: {
          type: 'string',
          description: 'Nội dung văn bản cần gõ.',
        },
        press_enter: {
          type: 'boolean',
          description: 'Có nhấn phím Enter sau khi gõ không.',
        },
      },
      required: ['text'],
    },
  },
  {
    name: 'press_shortcut',
    description: 'Nhấn tổ hợp phím tắt trên Windows (copy, paste, undo, save, close_window, switch_window, show_desktop, new_tab, close_tab, enter, escape).',
    parameters: {
      type: 'object',
      properties: {
        shortcut: {
          type: 'string',
          enum: [
            'copy',
            'paste',
            'undo',
            'save',
            'close_window',
            'switch_window',
            'show_desktop',
            'new_tab',
            'close_tab',
            'enter',
            'escape',
          ],
          description: 'Tên phím tắt cần thực hiện.',
        },
      },
      required: ['shortcut'],
    },
  },
  {
    name: 'system_action',
    description: 'Thực hiện thao tác hệ thống: xem thông tin máy (giờ, ngày, pin, RAM), chụp ảnh màn hình, hoặc khóa màn hình.',
    parameters: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: ['get_info', 'take_screenshot', 'lock_screen'],
          description: 'Thao tác hệ thống cần thực hiện.',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'get_weather',
    description: 'Tra cứu thời tiết hiện tại và dự báo trong ngày cho một thành phố.',
    parameters: {
      type: 'object',
      properties: {
        city: {
          type: 'string',
          description: 'Tên thành phố (ví dụ: Hà Nội, Hồ Chí Minh, Đà Nẵng). Bỏ trống để dùng thành phố mặc định.',
        },
      },
    },
  },
  {
    name: 'get_news',
    description: 'Lấy danh sách 5 tin tức mới nhất tiếng Việt theo chủ đề.',
    parameters: {
      type: 'object',
      properties: {
        category: {
          type: 'string',
          enum: ['moi-nhat', 'cong-nghe', 'kinh-doanh', 'the-gioi', 'the-thao', 'giai-tri'],
          description: 'Chủ đề tin tức (mặc định: moi-nhat).',
        },
      },
    },
  },
  {
    name: 'search_web',
    description: 'Tra cứu thông tin nhanh trên web (Wikipedia) hoặc mở tìm kiếm Google trên trình duyệt.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Từ khóa hoặc câu hỏi cần tìm.',
        },
        open_in_browser: {
          type: 'boolean',
          description: 'Nếu true, mở trực tiếp kết quả tìm kiếm Google trong trình duyệt.',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'create_reminder',
    description: 'Đặt lịch nhắc nhở mới cho người dùng. Có thể đặt theo số phút tới (in_minutes) hoặc thời gian ISO cụ thể (due_at).',
    parameters: {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          description: 'Nội dung cần nhắc nhở.',
        },
        in_minutes: {
          type: 'number',
          description: 'Số phút tính từ hiện tại (ví dụ: 10 nghĩa là 10 phút nữa).',
        },
        due_at: {
          type: 'string',
          description: 'Thời gian nhắc nhở định dạng ISO 8601 (ví dụ: 2026-12-12T15:30:00+07:00).',
        },
      },
      required: ['title'],
    },
  },
  {
    name: 'list_reminders',
    description: 'Xem danh sách các lịch nhắc nhở hiện có.',
    parameters: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'delete_reminder',
    description: 'Xóa một lịch nhắc nhở theo ID.',
    parameters: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          description: 'ID của lịch nhắc nhở cần xóa.',
        },
      },
      required: ['id'],
    },
  },
  {
    name: 'switch_department',
    description:
      'Di chuyển giao diện Luna từ trung tâm tới một trong 8 phòng ban (Marketing, Kinh doanh, Thiết kế, Media, Kho vận, Vận hành, Kế toán, Nhân sự) hoặc quay về trung tâm Luna.',
    parameters: {
      type: 'object',
      properties: {
        department: {
          type: 'string',
          enum: ['hub', 'marketing', 'sales', 'design', 'media', 'warehouse', 'operations', 'accounting', 'hr'],
          description: 'Mã phòng ban cần chuyển tới.',
        },
      },
      required: ['department'],
    },
  },
  {
    name: 'query_looran_design',
    description:
      'Tra cứu quy chuẩn trong tài liệu Bàn Giao Thiết Kế LOORAN (6 trang): tổng quan & 5 giá trị, sản phẩm & diếp cá, bố cục lá bài/12.12, 5 quy tắc khóa nguyên bản, định dạng 4:5 & 9:16, và phiếu duyệt giao file 5 mục.',
    parameters: {
      type: 'object',
      properties: {
        topic: {
          type: 'string',
          description: 'Chủ đề cần tra cứu (ví dụ: tổng quan, sản phẩm, diếp cá, bố cục, khóa chữ, khóa hình dáng, phiếu duyệt, tỷ lệ).',
        },
      },
      required: ['topic'],
    },
  },
  {
    name: 'query_media_archive',
    description:
      'Tra cứu danh sách các bài video, TVC, motion, kịch bản ORDER - MEDIA và tư liệu sự kiện đã làm của Phòng Media (Hiếu, Quang Anh, Thành Ánh, Kenaa, AI, HVNH, IPCR) từ Google Drive.',
    parameters: {
      type: 'object',
      properties: {
        topic: {
          type: 'string',
          description: 'Chủ đề hoặc tên nhân sự cần tra cứu (ví dụ: tổng quan, order, kịch bản, Hiếu, Quang Anh, Thành Ánh, Kenaa, AI, sự kiện).',
        },
      },
      required: ['topic'],
    },
  },
  {
    name: 'sync_lark_data',
    description:
      'Đồng bộ và cập nhật lại toàn bộ dữ liệu tiến độ, mã bài, trạng thái hoàn thành / chờ duyệt / đang tiến hành / chưa bắt đầu mới nhất từ link Lark Task Management (cả Team Thiết Kế và Team Media). LUÔN GỌI công cụ này khi người dùng yêu cầu "cập nhật lại thông tin từ link Lark", "cập nhập Lark", "đồng bộ lại Lark", "làm mới dữ liệu Lark".',
    parameters: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'create_order',
    description:
      'Tạo order mới trong Order Hub (app quản lý order của Luna, thay thế Lark Base) cho phòng Thiết kế (design) hoặc Media (media). Dùng khi anh Hiếu nói "tạo order thiết kế...", "order cho Media làm video...", "giao bài cho Ly...". Deadline phải đổi sang dạng dd/mm/yyyy dựa trên ngày hiện tại.',
    parameters: {
      type: 'object',
      properties: {
        team: { type: 'string', enum: ['design', 'media'], description: 'design = Thiết kế (mã DS), media = Media (mã MD).' },
        title: { type: 'string', description: 'Tiêu đề / tên ấn phẩm cần làm.' },
        type: { type: 'string', description: 'Loại nội dung: Hình ảnh, Motion, Video, PDF, In ấn, Khác (có thể nhiều, cách nhau dấu phẩy).' },
        platform: { type: 'string', description: 'Nền tảng (chỉ Thiết kế): Facebook, TikTok, Instagram...' },
        size: { type: 'string', description: 'Kích thước (chỉ Thiết kế), ví dụ 4:5, 9:16.' },
        brief: { type: 'string', description: 'Nội dung brief / yêu cầu chi tiết (Thiết kế) hoặc link khịch bản order (Media).' },
        reference_link: { type: 'string', description: 'Link tham chiếu (chỉ Thiết kế).' },
        assignee: { type: 'string', description: 'Người nhận làm (Thiết kế: người nhận order; Media: người dựng). Có thể chỉ nói tên ngắn như "Ly", "Ánh", "Quang Anh".' },
        requester: { type: 'string', description: 'Người order (nếu khác anh Hiếu).' },
        deadline: { type: 'string', description: 'Hạn hoàn thành dạng dd/mm/yyyy.' },
      },
      required: ['team', 'title'],
    },
  },
  {
    name: 'create_content_order',
    description:
      'Tạo PHIẾU CONTENT trong Order Hub: team Content điền 1 lần và Luna TỰ ĐỘNG ĐẨY order sang Thiết kế và/hoặc Media (giống Base Assistant của Lark, mã CT###). Dùng khi nói "content order bài ... cần thiết kế và video", "Content gửi order". Bắt buộc có deadline cho mỗi bên cần làm (dd/mm/yyyy). Nếu chỉ giao 1 ấn phẩm lẻ thì dùng create_order.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Tiêu đề bài / chủ đề content.' },
        requester: { type: 'string', description: 'Người order (nhân sự Content).' },
        platform: { type: 'string', description: 'Nền tảng: Facebook, TikTok, Instagram...' },
        need_design: { type: 'boolean', description: 'Cần đẩy sang phòng Thiết kế.' },
        need_media: { type: 'boolean', description: 'Cần đẩy sang phòng Media.' },
        design_type: { type: 'string', description: 'Loại nội dung thiết kế: Hình ảnh, Motion, PDF, In ấn...' },
        size: { type: 'string', description: 'Kích thước thiết kế.' },
        brief: { type: 'string', description: 'Brief / nội dung cho Thiết kế.' },
        reference_link: { type: 'string', description: 'Link tham chiếu.' },
        design_assignee: { type: 'string', description: 'Người thiết kế nhận.' },
        design_deadline: { type: 'string', description: 'Deadline thiết kế dd/mm/yyyy.' },
        media_type: { type: 'string', description: 'Video hoặc Motion.' },
        kb_link: { type: 'string', description: 'Link kịch bản / KB order cho Media.' },
        media_assignee: { type: 'string', description: 'Người dựng media nhận.' },
        media_deadline: { type: 'string', description: 'Deadline media dd/mm/yyyy.' },
      },
      required: ['title'],
    },
  },
  {
    name: 'update_order',
    description:
      'Cập nhật order đã có trong Order Hub theo mã (DS### hoặc MD####): đổi trạng thái (Chưa bắt đầu / Đang tiến hành / Chờ duyệt / Xong), đổi người nhận, dời deadline, gắn link nghiệm thu. Ví dụ "DS390 xong rồi", "giao MD1462 cho Thành Ánh", "dời hạn DS388 sang 30/12".',
    parameters: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Mã order, ví dụ DS388 hoặc MD1461.' },
        status: { type: 'string', description: 'Trạng thái mới: Chưa bắt đầu, Đang tiến hành, Chờ duyệt, Xong.' },
        assignee: { type: 'string', description: 'Người nhận mới.' },
        deadline: { type: 'string', description: 'Deadline mới dạng dd/mm/yyyy.' },
        acceptance_link: { type: 'string', description: 'Link nghiệm thu (Drive).' },
      },
      required: ['id'],
    },
  },
  {
    name: 'open_order_hub',
    description:
      'Mở app Order Hub (quản lý order Thiết kế & Media thay Lark Base) với hiệu ứng Motion. Dùng khi anh Hiếu nói "mở app order", "mở Order Hub", "cho anh xem danh sách order", "xem bảng order thiết kế / media".',
    parameters: {
      type: 'object',
      properties: {
        team: { type: 'string', enum: ['design', 'media'], description: 'Bảng cần mở (mặc định design).' },
      },
    },
  },
  {
    name: 'sync_tiktok_studio',
    description:
      'Tự động mở trình duyệt phụ tá riêng của Luna vào thẳng TikTok Studio (@looran.official) để kéo và cập nhật lại toàn bộ số liệu báo cáo mới nhất (lượt xem, người xem, người theo dõi, lượt thích, chia sẻ, danh sách video mới đăng). LUÔN GỌI công cụ này khi người dùng yêu cầu "vào TikTok Studio cập nhật", "cập nhập TikTok", "đồng bộ lại TikTok Studio", "lấy dữ liệu mới từ TikTok Studio".',
    parameters: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'sync_zalo_groups',
    description:
      'Tự động vào Zalo Web trên máy chủ để đọc tin nhắn mới nhất từ các nhóm Zalo công việc đã được anh Hiếu cấp quyền (tuyệt đối không đọc tin nhắn cá nhân 1-1) và dùng AI tóm tắt báo cáo, link/file, đầu việc cần duyệt. LUÔN GỌI công cụ này khi người dùng nói "vào nhóm Zalo cập nhật", "cập nhập Zalo", "kiểm tra các nhóm Zalo hôm nay", "đồng bộ tin nhắn nhóm Zalo".',
    parameters: {
      type: 'object',
      properties: {
        department: {
          type: 'string',
          enum: ['all', 'design', 'media', 'marketing', 'sales', 'accounting', 'warehouse', 'operations', 'hr', 'general'],
          description: 'Phòng ban cần cập nhật nhóm Zalo (hoặc all cho tất cả nhóm đã bật).',
        },
      },
    },
  },
  {
    name: 'query_zalo_updates',
    description:
      'Xem lại bản tin tóm tắt gần nhất từ các nhóm Zalo công việc theo từng phòng ban.',
    parameters: {
      type: 'object',
      properties: {
        department: {
          type: 'string',
          enum: ['all', 'design', 'media', 'marketing', 'sales', 'accounting', 'warehouse', 'operations', 'hr', 'general'],
          description: 'Phòng ban cần xem bản tin Zalo (hoặc all).',
        },
      },
    },
  },
  {
    name: 'query_lark_report',
    description:
      'Xem báo cáo tiến độ các ấn phẩm đã hoàn thành và chưa hoàn thành (Chưa bắt đầu / Chờ duyệt) của Team Thiết Kế (99 bài) và Team Media (162 bài) đồng bộ từ Lark Task Management.',
    parameters: {
      type: 'object',
      properties: {
        team: {
          type: 'string',
          enum: ['design', 'media', 'both'],
          description: 'Team cần xem báo cáo: design (Thiết kế), media (Media), hoặc both (cả hai team).',
        },
        filter: {
          type: 'string',
          enum: ['all', 'incomplete', 'completed'],
          description: 'Bộ lọc trạng thái cần mở trên giao diện (incomplete = chưa hoàn thành, completed = đã hoàn thành, all = tất cả).',
        },
      },
      required: ['team'],
    },
  },
  {
    name: 'query_google_drive',
    description:
      'Tra cứu dữ liệu đã đồng bộ từ Google My Drive toàn công ty SOLMIRA / LOORAN (Marketing Spark Ads T11-T12 & SWOT 6 đối thủ, Kinh doanh E-com & Booking CTV/KOC, Kế toán ĐNTT CTV 21,17 triệu & Hợp đồng, Kho vận bao bì & MSMV, Vận hành quy trình 5 bước & AI Video Editor, Nhân sự chấm điểm CV & đào tạo, cùng file mới tải lên ngày 14/12).',
    parameters: {
      type: 'object',
      properties: {
        department: {
          type: 'string',
          enum: ['all', 'marketing', 'sales', 'design', 'media', 'warehouse', 'operations', 'accounting', 'hr'],
          description: 'Phòng ban cần tra cứu trên Google Drive (hoặc all để tìm toàn công ty).',
        },
        query: {
          type: 'string',
          description: 'Từ khóa tài liệu hoặc hạng mục cần tìm (tùy chọn).',
        },
      },
    },
  },
  {
    name: 'open_team_report_dashboard',
    description:
      'Mở giao diện Dashboard Báo cáo Chỉ số Chuyên nghiệp (Executive Analytics Dashboard) kèm hiệu ứng Motion 3D cho kênh TikTok @looran.official (tiktok), một phòng ban cụ thể (Thiết kế, Media, Marketing, Kinh doanh, Kế toán, Kho vận, Vận hành, Nhân sự), hoặc tổng hợp toàn bộ các team (all). Luôn gọi công cụ này khi anh Hiếu yêu cầu "báo cáo kênh TikTok", "tiến độ phát triển kênh TikTok", "báo cáo", "báo cáo chỉ số", "báo cáo của team...", "báo cáo các team".',
    parameters: {
      type: 'object',
      properties: {
        team: {
          type: 'string',
          enum: ['all', 'tiktok', 'design', 'media', 'marketing', 'sales', 'accounting', 'warehouse', 'operations', 'hr'],
          description: 'Mã mục báo cáo cần bật Dashboard (tiktok cho Kênh TikTok @looran.official, mã phòng ban, hoặc all cho toàn công ty).',
        },
        period: {
          type: 'string',
          enum: ['7d', '30d', 'q4'],
          description: 'Chu kỳ xem báo cáo (mặc định 30d: 30 ngày gần nhất 15/11 – 15/12).',
        },
      },
      required: ['team'],
    },
  },
  {
    name: 'design_image',
    description:
      'Lấy brief mã bài từ Lark (ví dụ DS352, DS357, DS359, MD1445, CT486...) hoặc từ yêu cầu của người dùng, tự động chèn quy chuẩn khóa nguyên bản LOORAN rồi bật thẳng sang ChatGPT Web, Gemini Web để thực hiện, hoặc tạo ảnh trực tiếp qua API. LUÔN GỌI công cụ này khi người dùng nói "vào Lark lấy DS... bỏ vào ChatGPT làm", "đưa bài DS... qua Gemini", "nhờ ChatGPT làm...", "thiết kế ảnh", "tạo ảnh", "làm ảnh", "vẽ ảnh".',
    parameters: {
      type: 'object',
      properties: {
        brief: {
          type: 'string',
          description: 'Mô tả ý tưởng, yêu cầu thực hiện, hoặc câu lệnh chứa mã bài Lark.',
        },
        lark_code: {
          type: 'string',
          description: 'Mã bài trên Lark nếu người dùng nhắc tới (ví dụ: DS352, DS357, MD1445, CT486).',
        },
        engine: {
          type: 'string',
          enum: ['chatgpt-web', 'gemini-web', 'api'],
          description: 'Công cụ thực hiện: chatgpt-web (mở & điều khiển ChatGPT), gemini-web (mở & điều khiển Gemini), hoặc api (tạo trực tiếp trong Luna).',
        },
        ratio: {
          type: 'string',
          enum: ['4:5', '9:16', '1:1'],
          description: 'Tỷ lệ ảnh (mặc định 4:5 Feed dọc LOORAN, hoặc tự động lấy theo brief trên Lark).',
        },
        auto_submit: {
          type: 'boolean',
          description: 'Tự động nạp và gửi prompt trên ChatGPT/Gemini Web (mặc định true).',
        },
      },
    },
  },
];

export async function executeTool(name, args = {}, context = {}) {
  // Thiết bị từ xa không được điều khiển máy tính của anh Hiếu (mở ứng dụng, gõ phím, tìm file, chụp màn hình...)
  if (context.isRemoteClient && ['open_application', 'control_volume', 'search_files', 'type_text', 'press_shortcut', 'system_action'].includes(name)) {
    return { ok: false, error: 'Lệnh điều khiển máy tính chỉ dùng được trên máy của anh Hiếu.' };
  }
  switch (name) {
    case 'open_application':
      return handleOpenApplication(args);
    case 'control_volume':
      return handleControlVolume(args);
    case 'search_files':
      return handleSearchFiles(args);
    case 'type_text':
      return handleTypeText(args);
    case 'press_shortcut':
      return handlePressShortcut(args);
    case 'system_action':
      return handleSystemAction(args);
    case 'get_weather':
      return handleGetWeather(args);
    case 'get_news':
      return handleGetNews(args);
    case 'search_web':
      return handleSearchWeb(args);
    case 'create_reminder':
      return handleCreateReminder(args);
    case 'list_reminders':
      return handleListReminders();
    case 'delete_reminder':
      return handleDeleteReminder(args);
    case 'switch_department':
      return handleSwitchDepartment(args);
    case 'query_looran_design':
      return handleQueryLooranDesign(args);
    case 'query_media_archive':
      return handleQueryMediaArchive(args);
    case 'sync_lark_data':
      return syncLarkDataNow();
    case 'create_order':
      try {
        return voiceCreateOrder(args);
      } catch (err) {
        return { ok: false, error: err.message };
      }
    case 'create_content_order':
      return voiceCreateContent(args);
    case 'update_order':
      return voiceUpdateOrder(args);
    case 'open_order_hub':
      return { ok: true, openOrderHub: args.team === 'media' ? 'media' : 'design', reply: 'Em mở Order Hub cho anh Hiếu ngay ạ.' };
    case 'sync_tiktok_studio':
      return syncTikTokStudioNow();
    case 'sync_zalo_groups':
      if (context.isRemoteClient) return { ok: false, error: 'Nhóm Zalo chỉ xem được trên máy của anh Hiếu.' };
      return syncZaloGroupsNow(args);
    case 'query_zalo_updates':
      if (context.isRemoteClient) return { ok: false, error: 'Nhóm Zalo chỉ xem được trên máy của anh Hiếu.' };
      return queryZaloUpdates(args);
    case 'query_lark_report':
      return queryLarkReport(args);
    case 'query_google_drive':
      return queryGoogleDrive(args);
    case 'open_team_report_dashboard':
      return handleOpenTeamReportDashboard(args);
    case 'design_image':
      return handleDesignImage(args, context);
    default:
      return { ok: false, error: `Công cụ không tồn tại: ${name}` };
  }
}

async function handleOpenApplication({ target }) {
  if (!target) return { ok: false, error: 'Thiếu tên ứng dụng hoặc URL.' };
  const normalized = String(target).trim().toLowerCase();
  const mapped = APP_MAP[normalized] || target.trim();

  try {
    await runPowerShell(`Start-Process '${psEscape(mapped)}'`);
    return { ok: true, message: `Đã mở ${target}.`, opened: mapped };
  } catch (err) {
    return { ok: false, error: `Không thể mở "${target}": ${err.message}` };
  }
}

async function handleControlVolume({ action, level }) {
  try {
    if (action === 'set' && typeof level === 'number') {
      const clamped = Math.max(0, Math.min(100, Math.round(level)));
      const steps = Math.round(clamped / 2);
      const script = `
        $ws = New-Object -ComObject WScript.Shell
        for ($i = 0; $i -lt 50; $i++) { $ws.SendKeys([char]174) }
        for ($i = 0; $i -lt ${steps}; $i++) { $ws.SendKeys([char]175) }
      `;
      await runPowerShell(script);
      return { ok: true, message: `Đã đặt âm lượng khoảng ${clamped}%.` };
    }

    if (action === 'mute' || action === 'unmute') {
      await runPowerShell(`(New-Object -ComObject WScript.Shell).SendKeys([char]173)`);
      return { ok: true, message: action === 'mute' ? 'Đã tắt/chuyển trạng thái tiếng.' : 'Đã bật/chuyển trạng thái tiếng.' };
    }

    const count = Math.max(1, Math.min(25, Math.round((level || 10) / 2)));
    const key = action === 'up' ? 175 : 174;
    await runPowerShell(`
      $ws = New-Object -ComObject WScript.Shell
      for ($i = 0; $i -lt ${count}; $i++) { $ws.SendKeys([char]${key}) }
    `);
    return { ok: true, message: action === 'up' ? 'Đã tăng âm lượng.' : 'Đã giảm âm lượng.' };
  } catch (err) {
    return { ok: false, error: `Lỗi chỉnh âm lượng: ${err.message}` };
  }
}

function searchDirRecursive(dir, queryLower, results, maxResults = 10, depth = 0) {
  if (results.length >= maxResults || depth > 3) return;
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (results.length >= maxResults) return;
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.name.toLowerCase().includes(queryLower)) {
      let size = null;
      try {
        if (entry.isFile()) size = fs.statSync(fullPath).size;
      } catch {
        // ignore
      }
      results.push({
        name: entry.name,
        path: fullPath,
        type: entry.isDirectory() ? 'folder' : 'file',
        size,
      });
    }
    if (entry.isDirectory()) {
      searchDirRecursive(fullPath, queryLower, results, maxResults, depth + 1);
    }
  }
}

async function handleSearchFiles({ query, folder, open_first }) {
  if (!query) return { ok: false, error: 'Thiếu từ khóa tìm kiếm file.' };
  const home = os.homedir();
  const folderMap = {
    desktop: path.join(home, 'Desktop'),
    documents: path.join(home, 'Documents'),
    downloads: path.join(home, 'Downloads'),
    pictures: path.join(home, 'Pictures'),
  };

  let dirs = [folderMap.desktop, folderMap.documents, folderMap.downloads, folderMap.pictures];
  if (folder) {
    const mapped = folderMap[folder.toLowerCase()] || folder;
    dirs = [mapped];
  }

  const results = [];
  const q = query.toLowerCase();
  for (const d of dirs) {
    if (fs.existsSync(d)) {
      searchDirRecursive(d, q, results, 10, 0);
    }
    if (results.length >= 10) break;
  }

  if (open_first && results.length > 0) {
    try {
      await runPowerShell(`Start-Process '${psEscape(results[0].path)}'`);
    } catch {
      // ignore open error
    }
  }

  return {
    ok: true,
    count: results.length,
    files: results,
    opened: open_first && results.length > 0 ? results[0].path : null,
  };
}

async function handleTypeText({ text, press_enter }) {
  if (!text) return { ok: false, error: 'Thiếu văn bản cần gõ.' };
  try {
    const enterCmd = press_enter ? `$ws.SendKeys('{ENTER}')` : '';
    const script = `
      Set-Clipboard -Value '${psEscape(text)}'
      Start-Sleep -Milliseconds 120
      $ws = New-Object -ComObject WScript.Shell
      $ws.SendKeys('^v')
      ${enterCmd}
    `;
    await runPowerShell(script);
    return { ok: true, message: `Đã gõ nội dung: "${text}"` };
  } catch (err) {
    return { ok: false, error: `Lỗi gõ văn bản: ${err.message}` };
  }
}

async function handlePressShortcut({ shortcut }) {
  const keysMap = {
    copy: '^c',
    paste: '^v',
    undo: '^z',
    save: '^s',
    close_window: '%{F4}',
    switch_window: '%{TAB}',
    new_tab: '^t',
    close_tab: '^w',
    enter: '{ENTER}',
    escape: '{ESC}',
  };

  try {
    if (shortcut === 'show_desktop') {
      await runPowerShell(`(New-Object -ComObject Shell.Application).MinimizeAll()`);
      return { ok: true, message: 'Đã thu nhỏ tất cả cửa sổ về màn hình chính.' };
    }
    const seq = keysMap[shortcut];
    if (!seq) return { ok: false, error: `Không hỗ trợ phím tắt: ${shortcut}` };
    await runPowerShell(`(New-Object -ComObject WScript.Shell).SendKeys('${seq}')`);
    return { ok: true, message: `Đã thực hiện phím tắt ${shortcut}.` };
  } catch (err) {
    return { ok: false, error: `Lỗi thực hiện phím tắt: ${err.message}` };
  }
}

async function handleSystemAction({ action }) {
  if (action === 'get_info') {
    const now = new Date();
    const totalMemGB = (os.totalmem() / 1024 ** 3).toFixed(1);
    const freeMemGB = (os.freemem() / 1024 ** 3).toFixed(1);
    const usedMemGB = (totalMemGB - freeMemGB).toFixed(1);
    let battery = null;
    try {
      const batOut = await runPowerShell(
        `(Get-CimInstance Win32_Battery -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty EstimatedChargeRemaining)`
      );
      if (batOut) battery = `${batOut}%`;
    } catch {
      // Desktop PC without battery
    }
    return {
      ok: true,
      time: now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      date: now.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }),
      hostname: os.hostname(),
      ram: `${usedMemGB} GB / ${totalMemGB} GB đang sử dụng`,
      battery: battery || 'Không có pin (máy bàn)',
    };
  }

  if (action === 'lock_screen') {
    await runPowerShell(`rundll32.exe user32.dll,LockWorkStation`);
    return { ok: true, message: 'Đã khóa màn hình.' };
  }

  if (action === 'take_screenshot') {
    const dir = path.join(os.homedir(), 'Pictures', 'Screenshots');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `jarvis_${Date.now()}.png`);
    const script = `
      Add-Type -AssemblyName System.Windows.Forms
      Add-Type -AssemblyName System.Drawing
      $bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
      $bitmap = New-Object System.Drawing.Bitmap($bounds.Width, $bounds.Height)
      $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
      $graphics.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)
      $bitmap.Save('${psEscape(file)}', [System.Drawing.Imaging.ImageFormat]::Png)
      $graphics.Dispose()
      $bitmap.Dispose()
    `;
    await runPowerShell(script);
    return { ok: true, message: `Đã chụp ảnh màn hình và lưu tại ${file}`, path: file };
  }

  return { ok: false, error: `Thao tác không hỗ trợ: ${action}` };
}

async function handleGetWeather({ city }) {
  const settings = getSettings();
  const targetCity = (city || settings.defaultCity || 'Hà Nội').trim();
  try {
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(targetCity)}&count=1&language=vi&format=json`
    );
    const geoData = await geoRes.json();
    const loc = geoData?.results?.[0];
    if (!loc) return { ok: false, error: `Không tìm thấy thành phố "${targetCity}".` };

    const wxRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`
    );
    const wx = await wxRes.json();
    const cur = wx.current;
    const desc = WEATHER_CODES_VI[cur.weather_code] || 'Thời tiết ổn định';
    return {
      ok: true,
      city: loc.name,
      country: loc.country,
      description: desc,
      temperature_c: cur.temperature_2m,
      feels_like_c: cur.apparent_temperature,
      humidity_percent: cur.relative_humidity_2m,
      wind_kmh: cur.wind_speed_10m,
      max_c: wx.daily?.temperature_2m_max?.[0],
      min_c: wx.daily?.temperature_2m_min?.[0],
    };
  } catch (err) {
    return { ok: false, error: `Không thể lấy dữ liệu thời tiết: ${err.message}` };
  }
}

async function handleGetNews({ category = 'moi-nhat' }) {
  const feedUrl = NEWS_FEEDS[category] || NEWS_FEEDS['moi-nhat'];
  try {
    const res = await fetch(feedUrl, { headers: { 'User-Agent': 'JarvisAssistant/1.0' } });
    const xml = await res.text();
    const items = [];
    const itemRegex = /<item>([\s\S]*?)<\/item>/g;
    let match;
    while ((match = itemRegex.exec(xml)) !== null && items.length < 5) {
      const block = match[1];
      const titleMatch = block.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/);
      const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/);
      if (titleMatch) {
        items.push({
          title: titleMatch[1].trim().replace(/&quot;/g, '"').replace(/&amp;/g, '&'),
          link: linkMatch ? linkMatch[1].trim() : '',
        });
      }
    }
    return { ok: true, category, count: items.length, headlines: items };
  } catch (err) {
    return { ok: false, error: `Không thể tải tin tức: ${err.message}` };
  }
}

async function handleSearchWeb({ query, open_in_browser }) {
  if (!query) return { ok: false, error: 'Thiếu từ khóa tìm kiếm.' };
  const googleUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}`;

  if (open_in_browser) {
    await runPowerShell(`Start-Process '${psEscape(googleUrl)}'`);
    return { ok: true, message: `Đã mở kết quả tìm kiếm "${query}" trên trình duyệt.`, url: googleUrl };
  }

  try {
    const wikiSearch = await fetch(
      `https://vi.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(query)}&limit=1&format=json`
    );
    const [, titles, , urls] = await wikiSearch.json();
    if (titles?.[0]) {
      const sumRes = await fetch(
        `https://vi.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(titles[0])}`
      );
      const sum = await sumRes.json();
      if (sum?.extract) {
        return {
          ok: true,
          source: 'Wikipedia',
          title: sum.title,
          summary: sum.extract,
          url: urls?.[0] || googleUrl,
        };
      }
    }
  } catch {
    // fallback to browser search
  }

  await runPowerShell(`Start-Process '${psEscape(googleUrl)}'`);
  return { ok: true, message: `Đã mở tìm kiếm Google cho "${query}".`, url: googleUrl };
}

function handleCreateReminder({ title, in_minutes, due_at }) {
  if (!title) return { ok: false, error: 'Thiếu nội dung nhắc nhở.' };
  let dueDate;
  if (due_at) {
    dueDate = new Date(due_at);
  } else {
    const mins = typeof in_minutes === 'number' && in_minutes > 0 ? in_minutes : 5;
    dueDate = new Date(Date.now() + mins * 60 * 1000);
  }
  if (Number.isNaN(dueDate.getTime())) {
    dueDate = new Date(Date.now() + 5 * 60 * 1000);
  }
  const item = addReminder({ title, dueAt: dueDate.toISOString() });
  return {
    ok: true,
    reminder: item,
    formattedTime: dueDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
  };
}

function handleListReminders() {
  const list = getReminders().filter((r) => !r.done);
  return { ok: true, count: list.length, reminders: list };
}

function handleDeleteReminder({ id }) {
  const ok = deleteReminder(id);
  return ok ? { ok: true, message: `Đã xóa nhắc nhở ${id}.` } : { ok: false, error: 'Không tìm thấy nhắc nhở.' };
}

const DEPT_OPEN_LABELS = {
  design: 'Phòng thiết kế',
  media: 'Phòng Media',
  marketing: 'Phòng Marketing',
  sales: 'Phòng Kinh doanh',
  warehouse: 'Phòng Kho vận',
  operations: 'Phòng Vận hành',
  accounting: 'Phòng Kế toán',
  hr: 'Phòng Nhân sự',
};

export function getDepartmentOpenAnnouncement(deptId) {
  const roomLabel = DEPT_OPEN_LABELS[deptId] || `Phòng ${deptId}`;
  return `Đã mở ${roomLabel}. Em gửi anh báo cáo Deadline của phòng.`;
}

function handleSwitchDepartment({ department }) {
  if (department === 'hub') {
    return {
      ok: true,
      navigateTo: 'hub',
      message: 'Dạ, em đưa anh Hiếu trở về Trang chủ trung tâm rồi nghen.',
    };
  }
  const dept = DEPARTMENTS.find((d) => d.id === department);
  if (!dept) {
    return { ok: false, error: `Không tìm thấy phòng ban: ${department}` };
  }
  const exactAnnouncement = getDepartmentOpenAnnouncement(dept.id);
  return {
    ok: true,
    navigateTo: dept.id,
    department: dept,
    exactAnnouncement,
    message: exactAnnouncement,
  };
}

function handleQueryLooranDesign({ topic }) {
  const res = queryLooranDesign(topic);
  return {
    ...res,
    navigateTo: 'design',
  };
}

function handleQueryMediaArchive({ topic }) {
  const res = queryMediaArchive(topic);
  return {
    ...res,
    navigateTo: 'media',
    openMediaTab: res.tab || 'overview',
    mediaCreatorFilter: res.creatorFilter || null,
  };
}

async function handleDesignImage(
  { brief = '', lark_code = '', engine = 'chatgpt-web', ratio, auto_submit = true } = {},
  context = {}
) {
  const detectedCode = extractLarkTaskCode(lark_code || brief);
  const larkTask = detectedCode ? getLarkTaskByCode(detectedCode) : null;

  if (detectedCode && !larkTask && !String(brief || '').trim()) {
    return {
      ok: false,
      error: `Em chưa tìm thấy mã bài ${detectedCode} trong bảng dữ liệu Lark Thiết kế & Media hiện tại ạ.`,
    };
  }

  let effectiveBrief = String(brief || '').trim();
  if (larkTask) {
    // Strip the wrapper command ("Em vào Lark lấy DS352 rồi bỏ vào chat GPT làm nhé") if there are no extra creative notes
    const strippedNote = effectiveBrief
      .replace(/.*?(?:lấy|mã|bài)\s*(?:DS|MD|CT)\s*[-_.]?\s*\d{2,5}/i, '')
      .replace(/(?:rồi\s*)?(?:bỏ|đưa|quăng|gửi|ném|cho)?\s*(?:vào|qua|sang|lên)?\s*(?:chat\s*gpt|chatgpt|gpt|gemini)\s*(?:làm|thiết kế|tạo|vẽ|chạy|xử lý|giúp|nhé|nha|đi|cho anh|cho t|nhé anh)?[.!?\s]*/gi, '')
      .trim();
    effectiveBrief = strippedNote
      ? `${larkTask.fullBrief}\n\nGhi chú bổ sung của anh Hiếu: ${strippedNote}`
      : larkTask.fullBrief;
  }

  if (!effectiveBrief) {
    return { ok: false, error: 'Thiếu nội dung hoặc mã bài Lark cần thiết kế.' };
  }

  const effectiveRatio = ratio || larkTask?.ratio || '4:5';
  const prompt =
    larkTask?.team === 'media'
      ? `Hãy triển khai kịch bản chi tiết, storyboard khung dọc 9:16 và hướng dẫn dựng Motion/Video cho thương hiệu chăm sóc da Việt LOORAN theo đúng yêu cầu từ Lark sau đây:\n\n${effectiveBrief}`
      : buildLooranDesignPrompt({ brief: effectiveBrief, ratio: effectiveRatio, applyLooranRules: true });

  const targetDept = larkTask?.team === 'media' ? 'media' : 'design';

  if (engine === 'api') {
    const res = await generateImageViaApi({ prompt, ratio: effectiveRatio });
    return {
      ...res,
      brief: effectiveBrief,
      ratio: effectiveRatio,
      prompt,
      larkCode: larkTask?.code || null,
      navigateTo: targetDept,
      openDesignTab: 'library',
    };
  }

  const target = engine === 'gemini-web' ? 'gemini' : 'chatgpt';
  const res = await dispatchToWebAI({
    target,
    prompt,
    autoSubmit: auto_submit !== false,
    skipLocalLaunch: Boolean(context.isRemoteClient),
    larkTask,
  });
  return {
    ...res,
    brief: effectiveBrief,
    ratio: effectiveRatio,
    prompt,
    navigateTo: targetDept,
    openDesignTab: 'library',
  };
}

export function handleOpenTeamReportDashboard({ team = 'all', period = '30d' } = {}) {
  const normalized = String(team || 'all').toLowerCase().trim();
  const lark = getAllLarkReports();
  const ds = lark.design.stats;
  const ms = lark.media.stats;
  const totalDone = ds.completed + ms.completed;
  const totalItems = ds.total + ms.total;
  const totalRate = totalItems ? ((totalDone / totalItems) * 100).toFixed(1).replace('.', ',') : '0';

  const tkLive = getTikTokDashboardData();
  const summaries = {
    all: `Dạ anh Hiếu, em mở Dashboard báo cáo chỉ số tổng hợp của toàn bộ 8 phòng ban LOORAN nhé. Theo dữ liệu Lark mới nhất, tổng sản lượng Thiết kế và Media đạt ${totalDone} trên ${totalItems} ấn phẩm, tỷ lệ hoàn thành ${totalRate} phần trăm; đối soát cộng tác viên kỳ 11 đạt 21 triệu 172 nghìn đồng và chiến dịch Spark Ads tháng 12 đang bám sát kế hoạch ạ.`,
    tiktok: tkLive.spokenSummary,
    design: `Dạ anh Hiếu, em bật báo cáo chỉ số chuyên sâu của Phòng Thiết kế ngay đây ạ. Tổng ${ds.total} ấn phẩm trên Lark đã hoàn thành ${ds.completed} bài, đạt ${String(ds.completionRate).replace('.', ',')} phần trăm, còn ${ds.incomplete} bài gồm ${ds.pendingApproval} chờ duyệt, ${ds.inProgress} đang tiến hành và ${ds.notStarted} chưa bắt đầu ạ.`,
    media: `Dạ anh Hiếu, em gửi anh Dashboard báo cáo chỉ số của Phòng Media ạ. Toàn team đã dựng hoàn tất ${ms.completed} trên ${ms.total} video, đạt tỷ lệ ${String(ms.completionRate).replace('.', ',')} phần trăm, hiện còn ${ms.incomplete} đầu việc gồm ${ms.pendingApproval} bài chờ duyệt và ${ms.notStarted} bài chưa bắt đầu ạ.`,
    marketing: `Dạ anh Hiếu, em mở Dashboard chỉ số của Phòng Marketing ạ. Chiến dịch tháng 11 thu về 6.868 lượt click với chi phí mỗi click nhóm ảnh chỉ 206 đồng, rẻ hơn 2,9 lần video; tháng 12 đang chạy gói Spark Ads 5 triệu đồng hướng tới mục tiêu tăng trưởng 105 phần trăm lượt theo dõi.`,
    sales: `Dạ anh Hiếu, đây là báo cáo chỉ số của Phòng Kinh doanh và Booking ạ. Kênh cộng tác viên kỳ 11 đã chốt đối soát 19 nhân sự với doanh số thù lao 21 triệu 172 nghìn đồng, đồng thời hoàn tất nghiệm thu 215 KOC cùng hợp đồng Skincare Cùng Quin.`,
    accounting: `Dạ anh Hiếu, em mở báo cáo chỉ số tài chính của Phòng Kế toán SOLMIRA ạ. Hiện có 3 bộ hồ sơ thanh toán trọng tâm ngày 14 tháng 12 gồm đề nghị thanh toán thù lao 19 cộng tác viên 21 triệu 172 nghìn đồng, chi phí sim Zalo Booking và biên bản nghiệm thu KOC.`,
    warehouse: `Dạ anh Hiếu, em bật báo cáo chỉ số của Phòng Kho vận ạ. Toàn bộ file bao bì chuẩn của Soothing Mask, Radiance Mask BBC2, Toner, Serum cùng quy cách túi đóng gói mix 5, 10, 20 và hồ sơ mã số mã vạch đều đã đồng bộ đầy đủ.`,
    operations: `Dạ anh Hiếu, đây là Dashboard chỉ số của Phòng Vận hành ạ. Quy trình phối hợp 5 bước Content Design đang vận hành chuẩn SLA một chạm, dự án phần mềm AI Auto Video Editor đang tiến lên giai đoạn kiểm thử G1 và 12 biên bản họp đã được lưu trữ.`,
    hr: `Dạ anh Hiếu, em gửi anh báo cáo chỉ số của Phòng Nhân sự ạ. Hệ thống AI chấm điểm CV tự động và 11 tài liệu đào tạo sản phẩm đã đi vào vận hành, hiện đang phối hợp phân công 20 đầu việc mới trên Lark cho Thiết kế và Media.`,
  };

  const chosenTeam = summaries[normalized] ? normalized : 'all';
  return {
    ok: true,
    openAnalyticsDashboard: chosenTeam,
    analyticsPeriod: period || '30d',
    reply: summaries[chosenTeam],
    departmentData: DEPARTMENT_DRIVE_DATA[chosenTeam] || null,
  };
}
