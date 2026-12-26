import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MEDIA_ARCHIVE } from './media_data.js';
import { getAllLarkReports } from './lark_report.js';
import { DEPARTMENT_DRIVE_DATA, DRIVE_SYNC_META } from './drive_data.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const QA_FILE = path.join(DATA_DIR, 'design_qa.json');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export const LOORAN_HANDOFF = {
  documentTitle: 'LOORAN / BÀN GIAO THIẾT KẾ',
  author: 'Hiếu Thiết Kế',
  version: 'Bản Rà Soát · 12.12.2026',
  brand: {
    name: 'LOORAN',
    positioning:
      'Thương hiệu chăm sóc da Việt dành cho người muốn hiểu mình đang dùng gì. Hình ảnh giúp người xem nhận ra sản phẩm và biết nên tìm hiểu điều gì tiếp theo.',
    values: ['Thấu hiểu', 'Khoa học', 'Minh bạch', 'An tâm', 'Đại chúng'],
    targetAudience: 'Nữ trẻ 20–30 tuổi, bắt đầu từ tình huống quen thuộc đời sống.',
    expressionRules: [
      'Bắt đầu từ tình huống quen thuộc với nữ trẻ 20–30 tuổi.',
      'Lời dễ hiểu, mỗi ảnh nêu đúng 1 ý chính.',
      'Đọc rõ nhãn sản phẩm ngay cả trên màn hình điện thoại.',
    ],
    tagline: 'RÕ TRONG TỪNG CHẤT. YÊN TRONG TỪNG CHẠM.',
    taglineRule: 'Chỉ đặt khi bố cục cần lời kết.',
    scopeNote:
      '6 hình trong tài liệu là ví dụ từ thiết kế cũ, chưa xác nhận bản chuẩn lấy nhãn, màu sắc hay nội dung quảng cáo.',
  },
  products: {
    heroIngredient: {
      name: 'Diếp cá',
      rule: 'Chỉ đưa lá diếp cá vào hình khi phù hợp công thức và thông điệp của sản phẩm cụ thể.',
    },
    groups: [
      {
        code: '01',
        name: 'Mặt nạ (Mask Collection)',
        items: ['Soothing Mask (chủ lực gắn với diếp cá)', 'Hydrating Mask', 'Radiance Mask', 'Comfort Mask', 'Nutritive Mask'],
        packaging: 'Hộp 10 gói LOORAN Mask Collection',
        note: 'Clarifying Mask từng trao đổi — cần đối chiếu nhãn trước khi xếp vào bộ.',
      },
      {
        code: '02',
        name: 'Serum và Kem dưỡng',
        items: ['Hydrating Serum', 'Brightening Serum', 'Brightening Cream'],
        packaging: 'Chai serum & tuýp kem dưỡng (nắp xanh)',
        note: 'Serum thể hiện theo độ trong và độ sánh mẫu thật; Kem dùng vệt kem mịn nếu đúng chất. Không lấy giọt nước thay cho mọi kết cấu.',
      },
      {
        code: '03',
        name: 'Nhóm từng trao đổi (Tra cứu)',
        items: ['Clarifying Cleanser', 'Clarifying Gel', 'Chống nắng', 'Toner pad Pore-Calm Skin Prep', 'Gel tẩy da chết'],
        packaging: 'Cần xác nhận trước khi sản xuất hình',
        note: 'Kiểm tra tên thương mại và tình trạng ra mắt trước khi lên sàn.',
      },
    ],
    pipeline: {
      steps: ['Thấu hiểu', 'Nghiên cứu', 'Phát triển', 'Hoàn thiện'],
      partners: [
        { name: 'IPCR', role: 'Phụ trách nghiên cứu' },
        { name: 'KEHETO & KANNA', role: 'Gắn với sản xuất — xác minh đúng nhà máy từng sản phẩm trước khi ghi tên lên hình' },
      ],
    },
    storytellingRules: [
      'Mặt nạ chỉ giải thích cấu trúc 3 lớp khi có sơ đồ đúng mẫu.',
      'Độ ôm và độ lỏng tinh chất là dữ liệu thử nghiệm nội bộ — tránh chuyển thành lời hứa "ôm khít tuyệt đối".',
    ],
  },
  layouts: [
    {
      id: 'card-4',
      group: 'Bộ lá bài (3 vai trò)',
      title: 'Ảnh mở đầu / Lá bài +4',
      summary: '4 sản phẩm đặt trên 1 lá bài lớn, các lá xếp lệch phía sau tạo chiều sâu.',
      rules: 'Giới thiệu cả bộ sản phẩm, dành phần giải thích chi tiết cho các ảnh sau.',
    },
    {
      id: 'serum-02',
      group: 'Bộ lá bài (3 vai trò)',
      title: 'Ảnh chi tiết / Serum (Bước 02)',
      summary: 'Chai nghiêng theo cạnh lá bài, bọt nước và vệt tinh chất trong gợi cảm giác ẩm.',
      rules: 'Giữ khoảng trống quanh nhãn, kiểm tra kỹ bóng tiếp xúc.',
    },
    {
      id: 'cream-03',
      group: 'Bộ lá bài (3 vai trò)',
      title: 'Ảnh chi tiết / Kem dưỡng (Bước 03)',
      summary: 'Nền hồng cam để phân biệt với serum, vệt kem trắng chạy dọc cạnh tuýp.',
      rules: 'Giữ trọn cả phần nắp xanh khi đổi khung hình.',
    },
    {
      id: 'pastel-basket',
      group: 'Khi có nhiều sản phẩm',
      title: 'Giỏ hàng Pastel',
      summary: 'Giỏ hồng gom các sản phẩm trên nền xanh nhạt, đường dẫn mảnh nối chú thích với đúng sản phẩm.',
      rules: 'Khi thu nhỏ phải kiểm tra quai giỏ không cắt ngang tên sản phẩm.',
    },
    {
      id: 'campaign-1212',
      group: 'Khi có nhiều sản phẩm',
      title: 'Chiến dịch 12.12',
      summary: 'Tông màu xanh đậm kết hợp tuyết (Noel), bố cục 2 tầng tách biệt 2 ưu đãi.',
      rules: 'Giữ chữ "đến" đi cùng mức giảm. Giá, quà tặng và điều kiện cũ chỉ là ví dụ.',
    },
  ],
  priorityOrder: [
    'Yêu cầu mới nhất',
    'Bản gốc đã duyệt',
    'Tài liệu thương hiệu',
    'Ảnh tham khảo bố cục',
    'Mặc định',
  ],
  lockRules: [
    {
      id: 'product-shape',
      title: 'Ảnh sản phẩm / Khóa hình dáng',
      summary: 'Chỉ xoay và co giãn đồng đều toàn bộ sản phẩm; không kéo thân, thu nắp hay sửa vai tuýp.',
      checks: ['Tỷ lệ cao / rộng tổng thể', 'Chiều cao nắp / tổng chiều cao', 'Độ rộng nắp / thân', 'Vị trí nhãn nguyên bản'],
    },
    {
      id: 'model-identity',
      title: 'Ảnh người mẫu / Khóa nhận diện',
      summary: 'Nữ trẻ, tóc đen dài gợn nhẹ có mái, trang điểm tự nhiên, áo len kem trễ vai, đồ dưới trắng, túi canvas kem.',
      checks: ['Giữ nguyên khuôn mặt, độ tuổi', 'Giữ đúng dáng và biểu cảm theo ảnh gốc'],
    },
    {
      id: 'reference-role',
      title: 'Ảnh tham khảo / Tách vai trò',
      summary: 'Ảnh 1 quy định khung cảnh & ánh sáng (giữ mẫu & đạo cụ); ảnh 2 cung cấp tuýp sản phẩm thật.',
      checks: ['Không sao chép chữ/logo hãng khác', 'Xin ảnh góc bên nếu góc máy làm lộ phần nhãn chưa thấy'],
    },
    {
      id: 'background-removal',
      title: 'Tách nền / Giới hạn vùng sửa',
      summary: 'Giữ nguyên viền bệ, phối cảnh, đạo cụ; chỉ phục dựng vùng khuất và bóng vật bị xóa.',
      checks: ['Ảnh không chữ vẫn phải giữ nguyên chữ in trên bao bì sản phẩm'],
    },
    {
      id: 'copy-lock',
      title: 'Nội dung / Khóa chữ tuyệt đối',
      summary: 'Giữ nguyên chữ, dấu, số, điều kiện đã duyệt. Không tự thêm nồng độ, SPF, chứng nhận hay cam kết điều trị.',
      checks: ['Nếu chưa có lời cố định: tiêu đề 4–8 từ', '1 dòng phụ + 1 lời kêu gọi hành động', 'Xưng hô "bạn" xuyên suốt'],
    },
  ],
  delivery: {
    formats: [
      { label: 'Feed dọc', ratio: '4:5', size: '1080 × 1350 px', note: 'Định dạng làm việc chuẩn cho bài đăng' },
      { label: 'Story / Reels / TikTok', ratio: '9:16', size: '1080 × 1920 px', note: 'Khung hình dọc toàn màn hình' },
      { label: 'Bộ 1 dọc + 2 vuông', ratio: '3 file riêng', size: 'Xuất tách từng ảnh', note: 'Brief phải ghi rõ từng ảnh, chữ trên ảnh và cách dựng' },
    ],
    fourImageFlow: [
      'Ảnh 1: Da khô trước trang điểm',
      'Ảnh 2: Nhu cầu chuẩn bị nền da',
      'Ảnh 3: Sản phẩm trong bước chăm da đã xác nhận',
      'Ảnh 4: Lời mời xem chi tiết (giữ hướng sáng, kiểu chữ, vị trí logo xuyên suốt)',
    ],
    defaultChecklist: [
      { id: 'qa-1', text: 'Đúng mã sản phẩm, màu, tỷ lệ thân và nắp, logo và toàn bộ chữ trên nhãn.', checked: false },
      { id: 'qa-2', text: 'Đúng người mẫu, trang phục và vùng được phép thay đổi.', checked: false },
      { id: 'qa-3', text: 'Đúng chất kem, tinh chất, chiều sáng, bóng đổ và phối cảnh.', checked: false },
      { id: 'qa-4', text: 'Đúng dấu tiếng Việt, số lượng, quà tặng, thời hạn và điều kiện áp dụng.', checked: false },
      { id: 'qa-5', text: 'Đã mở lại từng file sau khi sửa và kiểm tra kích thước xuất thực tế.', checked: false },
    ],
    pendingConfirmations: [
      'Logo gốc bản chuẩn',
      'Font chữ & mã màu chính thức (xanh thực vật, xanh nước, hồng kem hiện chỉ là lựa chọn theo chủ đề)',
      'Ảnh gốc từng mã sản phẩm',
      'Chân dung & trang phục người mẫu chuẩn',
      'Hồ sơ công dụng chính thức',
    ],
  },
};

export function getDesignChecklist() {
  ensureDataDir();
  const base = LOORAN_HANDOFF.delivery.defaultChecklist;
  if (!fs.existsSync(QA_FILE)) {
    return base.map((item) => ({ ...item }));
  }
  try {
    const saved = JSON.parse(fs.readFileSync(QA_FILE, 'utf8'));
    return base.map((item) => ({
      ...item,
      checked: Boolean(saved[item.id]),
    }));
  } catch {
    return base.map((item) => ({ ...item }));
  }
}

export function updateDesignChecklist(id, checked) {
  ensureDataDir();
  const list = getDesignChecklist();
  const map = {};
  for (const item of list) {
    if (id === 'reset_all') {
      map[item.id] = false;
    } else if (id === 'check_all') {
      map[item.id] = true;
    } else if (item.id === id) {
      map[item.id] = Boolean(checked);
    } else {
      map[item.id] = item.checked;
    }
  }
  fs.writeFileSync(QA_FILE, JSON.stringify(map, null, 2), 'utf8');
  return getDesignChecklist();
}

export const DEPARTMENTS = [
  {
    id: 'marketing',
    name: 'Marketing',
    subtitle: 'Spark Ads T12 · SEO · Báo chí & Nghiên cứu thị trường',
    badge: 'Đã đồng bộ Drive · 14/12',
    ready: true,
    status: 'Ads T11–T12 · SWOT 6 Đối thủ · Bộ từ khóa SEO',
    description: 'Báo cáo hiệu quả Ads T11 (2,58 Tr, CPC ảnh 206đ), Kế hoạch Spark Ads T12 (Gói 5 Tr mục tiêu +105% Follower), SWOT 6 đối thủ (Colorkey, Cây Rơm, Lucenbase, Seimy, The Cafuné, Wonjin), PR Báo chí và Bộ từ khóa SEO LOORAN.',
    quickPrompts: [
      'Tóm tắt báo cáo Ads tháng 11 và lộ trình Spark Ads tháng 12 của LOORAN',
      'Phân tích SWOT 6 đối thủ mỹ phẩm trên Drive',
      'Quy chuẩn đặt tiêu đề SEO sản phẩm và blog LOORAN',
    ],
  },
  {
    id: 'sales',
    name: 'Kinh doanh',
    subtitle: 'E-com Shopee/TikTok · Booking KOL/KOC & Kênh CTV',
    badge: 'Đã đồng bộ Drive · 14/12',
    ready: true,
    status: 'Đối soát 19 CTV Kỳ 11 · 215 KOC · E-com',
    description: 'Quản lý kênh E-com (Order, Thủy, Trà, Demo Shopee), hệ thống Booking KOL/KOC (Đức Anh, Linh, Trâm, Hiểu), nghiệm thu Skincare Cùng Quin (14/12) và đối soát thù lao 19 CTV kỳ 11.',
    quickPrompts: [
      'Tình hình đối soát CTV kỳ 11 và nghiệm thu KOC mới nhất trên Drive',
      'Xem danh sách tài liệu Booking KOL KOC và thưởng Seeding',
    ],
  },
  {
    id: 'design',
    name: 'Thiết kế',
    subtitle: 'LOORAN Handoff · Drive THIẾT KẾ (Hương Ly · Hiếu Lê · DS343)',
    badge: 'Đã đồng bộ Drive · 14/12',
    ready: true,
    status: '99 bài Lark · DS343 mới nộp 14/12 · 6 trang Handoff',
    description: 'Quy chuẩn thiết kế LOORAN 6 trang, báo cáo tiến độ 99 ấn phẩm Lark, thư mục Drive THIẾT KẾ (Hương Ly, Hiếu Lê, Demo Shopee 24 trang, DS343 mới tải lên 14/12) và Quy trình 5 bước Content - Design.',
    quickPrompts: [
      'Báo cáo các ấn phẩm Thiết kế chưa hoàn thành trên Lark',
      'Quy trình phối hợp Content và Design 5 bước trên Drive',
      'Kiểm tra quy tắc khóa chữ và khóa hình dáng LOORAN',
    ],
  },
  {
    id: 'media',
    name: 'Media',
    subtitle: 'Drive Media · MD1445 Chuyến bay da lên mây · AI Video Editor',
    badge: 'Đã đồng bộ Drive · 14/12',
    ready: true,
    status: '162 bài Lark · 80+ Video · AI Auto Editor G0',
    description: 'Kho video đã sản xuất từ Google Drive Media (Hiếu, Quang Anh, Thành Ánh), video mới xuất 14/12 (Chuyến bay da lên mây, 12_12), 15 kịch bản gốc và dự án phần mềm LOORAN AI Auto Video Editor (G0).',
    quickPrompts: [
      'Báo cáo tiến độ ấn phẩm Media trên Lark',
      'Tóm tắt dự án phần mềm LOORAN AI Auto Video Editor trên Drive',
      'Các video mới tải lên Drive ngày 14/12',
    ],
  },
  {
    id: 'warehouse',
    name: 'Kho vận',
    subtitle: 'Bao bì in chốt · Mã số mã vạch (MSMV) · Công bố & Vật tư',
    badge: 'Đã đồng bộ Drive · 14/12',
    ready: true,
    status: 'Bao bì Mask/Serum/Toner · Hồ sơ Công bố · MSMV',
    description: 'Quản lý file bao bì in chốt (Soothing Mask, Radiance Mask BBC2, Túi bóng mix 5/10/20, Brightening Toner, Serum mụn), Hồ sơ công bố & kiểm nghiệm, Mã số mã vạch (MSMV) và Phiếu đề xuất vật tư.',
    quickPrompts: [
      'Danh sách bao bì sản phẩm và quy cách túi mix trên Drive Kho vận',
      'Kiểm tra hồ sơ công bố và mã số mã vạch MSMV LOORAN',
    ],
  },
  {
    id: 'operations',
    name: 'Vận hành',
    subtitle: 'SOP 5 Bước · Biên bản họp · AI Video Editor & Hệ thống Windows',
    badge: 'Đã đồng bộ Drive · 14/12',
    ready: true,
    status: '12 Biên bản họp · SOP SLA · Điều khiển Windows',
    description: 'Giám sát quy trình phối hợp liên phòng ban (Feedback 1 chạm, SLA đủ 3 nguyên liệu), 12 biên bản họp sản phẩm & Marketing Plan, bàn giao kỹ thuật LOORAN AI Auto Video Editor và điều khiển máy tính Windows.',
    quickPrompts: [
      'Tóm tắt quy tắc Feedback 1 chạm và SLA trong quy trình 5 bước',
      'Xem thông tin máy tính và pin',
      'Thời tiết hôm nay ở TP. Hồ Chí Minh',
    ],
  },
  {
    id: 'accounting',
    name: 'Kế toán',
    subtitle: 'CTCP SOLMIRA · ĐNTT CTV Kỳ 11 (21,17 Tr) · Hợp đồng & BBNT',
    badge: 'Đã đồng bộ Drive · 14/12',
    ready: true,
    status: '3 bộ chứng từ mới 14/12 · Pháp nhân SOLMIRA',
    description: 'Quản lý Đề nghị thanh toán biểu mẫu ĐNTT-003 (Công ty Cổ phần SOLMIRA): Thù lao 19 CTV kỳ 11 (21.172.500 ₫ trình ngày 14/12), ĐNTT 5 sim Zalo Booking, Hợp đồng & BBNT Skincare Cùng Quin và chi phí điểm trường BAV.',
    quickPrompts: [
      'Chi tiết giấy đề nghị thanh toán thù lao CTV kỳ 11 ngày 14/12',
      'Các chứng từ và biên bản nghiệm thu mới trình Kế toán hôm nay',
    ],
  },
  {
    id: 'hr',
    name: 'Nhân sự',
    subtitle: 'AI Chấm điểm CV · Cơ cấu Tổ chức · MTCV & 11 Tài liệu Đào tạo',
    badge: 'Đã đồng bộ Drive · 14/12',
    ready: true,
    status: 'HR Multi-Job CV Scoring · 11 Học liệu Đào tạo',
    description: 'Hệ thống chấm điểm và lọc CV ứng viên tự động (HR Multi-Job CV Scoring), Mô tả công việc (MTCV Thiết kế), Cơ cấu team, hồ sơ CV và 11 tài liệu đào tạo sản phẩm LOORAN.',
    quickPrompts: [
      'Hệ thống chấm điểm CV và tài liệu đào tạo nội bộ trên Drive Nhân sự',
      'Kiểm tra cơ cấu nhân sự Thiết kế và Media hiện tại',
    ],
  },
];

export function getDepartmentsPayload() {
  return {
    departments: DEPARTMENTS,
    looran: {
      ...LOORAN_HANDOFF,
      checklist: getDesignChecklist(),
    },
    media: MEDIA_ARCHIVE,
    larkReports: getAllLarkReports(),
    driveData: DEPARTMENT_DRIVE_DATA,
    driveMeta: DRIVE_SYNC_META,
  };
}

export function detectDepartmentIntent(rawText) {
  const lower = String(rawText || '').toLowerCase().trim();

  if (
    lower.includes('về trung tâm') ||
    lower.includes('quay lại trung tâm') ||
    lower.includes('màn hình chính') ||
    lower.includes('trang chính') ||
    lower === 'trung tâm' ||
    lower === 'hub'
  ) {
    return { target: 'hub', explicit: true };
  }

  if (
    lower.includes('thiết kế') ||
    lower.includes('design') ||
    lower.includes('looran') ||
    lower.includes('lô rừn') ||
    lower.includes('phiếu duyệt') ||
    lower.includes('khóa hình dáng') ||
    lower.includes('khóa chữ') ||
    lower.includes('khóa nhận diện') ||
    lower.includes('lá bài')
  ) {
    return { target: 'design', explicit: true };
  }

  if (lower.includes('marketing') || lower.includes('tiếp thị') || lower.includes('truyền thông')) {
    return { target: 'marketing', explicit: true };
  }
  if (lower.includes('kinh doanh') || lower.includes('phòng sale') || lower.includes('team sale') || lower.includes('bán hàng')) {
    return { target: 'sales', explicit: true };
  }
  if (
    lower.includes('media') ||
    lower.includes('quay dựng') ||
    lower.includes('quang anh') ||
    lower.includes('thành ánh') ||
    lower.includes('kenaa') ||
    lower.includes('hvnh') ||
    lower.includes('bài đã làm') ||
    lower.includes('video đã làm')
  ) {
    return { target: 'media', explicit: true };
  }
  if (lower.includes('kho vận') || lower.includes('phòng kho') || lower.includes('team kho') || lower.includes('logistics')) {
    return { target: 'warehouse', explicit: true };
  }
  if (lower.includes('vận hành') || lower.includes('hệ thống') || lower.includes('phòng tra cứu') || lower.includes('điều khiển máy')) {
    return { target: 'operations', explicit: true };
  }
  if (lower.includes('kế toán') || lower.includes('tài chính')) {
    return { target: 'accounting', explicit: true };
  }
  if (lower.includes('nhân sự') || lower.includes('phòng hr') || lower.includes('team hr')) {
    return { target: 'hr', explicit: true };
  }

  return null;
}

export function queryLooranDesign(topic = 'overview') {
  const q = String(topic || 'overview').toLowerCase();
  const checklist = getDesignChecklist();

  if (q.includes('giá trị') || q.includes('thương hiệu') || q.includes('tagline') || q.includes('tổng quan') || q.includes('overview')) {
    return {
      ok: true,
      section: 'Tổng quan thương hiệu LOORAN',
      reply: `LOORAN là thương hiệu chăm sóc da Việt cho người muốn hiểu mình đang dùng gì, hướng tới nữ trẻ 20 đến 30 tuổi. 5 giá trị cốt lõi gồm: ${LOORAN_HANDOFF.brand.values.join(', ')}. Câu thương hiệu là "${LOORAN_HANDOFF.brand.tagline}", chỉ đặt khi bố cục cần lời kết. Mỗi ảnh nêu 1 ý chính và phải đọc rõ nhãn trên điện thoại.`,
      data: LOORAN_HANDOFF.brand,
    };
  }

  if (q.includes('sản phẩm') || q.includes('diếp cá') || q.includes('mask') || q.includes('mặt nạ') || q.includes('serum') || q.includes('kem') || q.includes('ipcr') || q.includes('keheto') || q.includes('kanna')) {
    return {
      ok: true,
      section: 'Sản phẩm & Thành phần LOORAN',
      reply: `Thành phần chủ đạo là diếp cá, chỉ đưa vào hình khi đúng công thức và thông điệp sản phẩm. Nhóm mặt nạ gồm bộ 5: Soothing (chủ lực diếp cá), Hydrating, Radiance, Comfort, Nutritive (hộp 10 gói). Nhóm serum và kem gồm Hydrating Serum, Brightening Serum và Brightening Cream — giữ đúng kết cấu mẫu thật, không dùng giọt nước thay cho mọi chất. IPCR phụ trách nghiên cứu; KEHETO và KANNA gắn với sản xuất, cần xác minh đúng nhà máy từng sản phẩm trước khi ghi lên hình.`,
      data: LOORAN_HANDOFF.products,
    };
  }

  if (q.includes('bố cục') || q.includes('lá bài') || q.includes('giỏ hàng') || q.includes('12.12') || q.includes('layout')) {
    return {
      ok: true,
      section: 'Bố cục & Vai trò ảnh',
      reply: `Bộ lá bài có 3 vai trò: Ảnh mở đầu Lá bài +4 giới thiệu cả bộ; Ảnh Serum bước 02 nghiêng theo cạnh lá bài, giữ khoảng trống quanh nhãn và kiểm tra bóng tiếp xúc; Ảnh Kem bước 03 dùng nền hồng cam, vệt kem trắng và giữ nguyên nắp xanh. Với nhiều sản phẩm có mẫu Giỏ hàng pastel (kiểm tra quai giỏ không cắt ngang tên) và Chiến dịch 12.12 (xanh đậm, tuyết, 2 tầng ưu đãi, luôn giữ chữ "đến" trước mức giảm).`,
      data: LOORAN_HANDOFF.layouts,
    };
  }

  if (q.includes('khóa') || q.includes('nguyên bản') || q.includes('người mẫu') || q.includes('tách nền') || q.includes('chữ') || q.includes('ưu tiên') || q.includes('hình dáng')) {
    return {
      ok: true,
      section: 'Quy tắc khóa nguyên bản',
      reply: `Thứ tự ưu tiên: Yêu cầu mới nhất, Bản gốc đã duyệt, Tài liệu thương hiệu, Ảnh tham khảo bố cục, Mặc định. 5 điểm phải giữ nguyên: Khóa hình dáng sản phẩm (chỉ xoay và co giãn đều, không kéo thân hay thu nắp); Khóa nhận diện người mẫu (nữ trẻ tóc đen dài gợn nhẹ có mái, áo len kem trễ vai, đồ dưới trắng, túi canvas kem); Tách vai trò ảnh tham khảo; Giới hạn tách nền (vẫn giữ chữ in trên bao bì); và Khóa chữ tuyệt đối (nếu viết mới thì tiêu đề 4 đến 8 từ, 1 dòng phụ, 1 lời kêu gọi, xưng "bạn", không tự thêm SPF hay cam kết điều trị).`,
      data: { priorityOrder: LOORAN_HANDOFF.priorityOrder, lockRules: LOORAN_HANDOFF.lockRules },
    };
  }

  if (q.includes('phiếu duyệt') || q.includes('qa') || q.includes('duyệt') || q.includes('kích thước') || q.includes('tỷ lệ') || q.includes('4:5') || q.includes('9:16') || q.includes('xuất')) {
    const doneCount = checklist.filter((i) => i.checked).length;
    return {
      ok: true,
      section: 'Phiếu duyệt & Định dạng giao file',
      reply: `Định dạng xuất chuẩn gồm Feed dọc 4:5 kích thước 1080 nhân 1350 pixel, Story Reels TikTok tỷ lệ 9:16, và bộ 1 dọc 2 vuông phải xuất thành 3 file riêng. Phiếu duyệt trước khi giao có 5 mục (hiện đã hoàn thành ${doneCount} trên 5): 1. Đúng mã, màu, tỷ lệ thân nắp, logo và chữ nhãn; 2. Đúng người mẫu, trang phục và vùng sửa; 3. Đúng chất kem, tinh chất, ánh sáng, bóng đổ; 4. Đúng dấu tiếng Việt, quà tặng, thời hạn và điều kiện; 5. Đã mở lại từng file kiểm tra kích thước xuất thực tế.`,
      data: { ...LOORAN_HANDOFF.delivery, checklist },
    };
  }

  return {
    ok: true,
    section: 'Tài liệu Bàn Giao Thiết Kế LOORAN',
    reply: `Đã mở tài liệu Bàn Giao Thiết Kế LOORAN gồm 6 trang: Tổng quan thương hiệu và 5 giá trị, Danh mục sản phẩm và diếp cá, Bộ bố cục lá bài và chiến dịch 12.12, 5 quy tắc khóa nguyên bản, và Phiếu duyệt giao file 5 mục. Bạn muốn tôi kiểm tra mục nào?`,
    data: LOORAN_HANDOFF,
  };
}

export function getLooranPromptSummary() {
  return `
Kiến thức phòng ban đầu tiên — TEAM THIẾT KẾ (LOORAN / Bàn Giao Thiết Kế, 6 trang, bản rà soát 12.12.2026):
- Thương hiệu: LOORAN — chăm sóc da Việt cho nữ trẻ 20–30 tuổi muốn hiểu mình đang dùng gì. 5 giá trị: Thấu hiểu, Khoa học, Minh bạch, An tâm, Đại chúng. Tagline: "RÕ TRONG TỪNG CHẤT. YÊN TRONG TỪNG CHẠM." (chỉ đặt khi bố cục cần lời kết). Mỗi ảnh 1 ý chính, đọc rõ nhãn trên điện thoại.
- Sản phẩm: Thành phần chủ đạo Diếp cá (chỉ đưa vào khi hợp công thức/thông điệp). Mặt nạ bộ 5 (hộp 10 gói): Soothing (chủ lực diếp cá), Hydrating, Radiance, Comfort, Nutritive (Clarifying Mask cần đối chiếu nhãn). Serum & Kem: Hydrating Serum, Brightening Serum, Brightening Cream (giữ đúng kết cấu thật, không dùng giọt nước thay cho mọi chất). Nghiên cứu: IPCR; Sản xuất: KEHETO & KANNA (xác minh đúng nhà máy từng SP). Không hứa "ôm khít tuyệt đối".
- Bố cục: Lá bài +4 (mở đầu), Serum bước 02 (nghiêng theo cạnh lá bài, giữ khoảng trống quanh nhãn, kiểm tra bóng tiếp xúc), Kem bước 03 (nền hồng cam, vệt kem trắng, giữ nắp xanh). Nhiều SP: Giỏ hàng pastel (quai không cắt ngang tên), Chiến dịch 12.12 (xanh đậm + tuyết, 2 tầng ưu đãi, giữ chữ "đến").
- 5 quy tắc khóa nguyên bản (Ưu tiên: Yêu cầu mới nhất -> Bản gốc đã duyệt -> Tài liệu thương hiệu -> Ảnh tham khảo -> Mặc định): (1) Khóa hình dáng SP (chỉ xoay/co giãn đều); (2) Khóa nhận diện người mẫu (nữ trẻ, tóc đen dài gợn nhẹ có mái, áo len kem trễ vai, đồ dưới trắng, túi canvas kem); (3) Tách vai trò ảnh tham khảo; (4) Tách nền giữ viền bệ/chữ trên bao bì; (5) Khóa chữ tuyệt đối (nếu viết mới: tiêu đề 4–8 từ, 1 dòng phụ, 1 CTA, xưng "bạn", không tự thêm nồng độ/SPF/cam kết điều trị).
- Phiếu duyệt giao file: Feed 4:5 (1080×1350px), Story/Reels/TikTok 9:16, bộ 1 dọc + 2 vuông xuất 3 file riêng. 5 mục kiểm duyệt: (1) mã/màu/tỷ lệ thân nắp/logo/chữ nhãn; (2) người mẫu/trang phục/vùng sửa; (3) chất kem/tinh chất/ánh sáng/bóng đổ; (4) dấu tiếng Việt/số lượng/quà/thời hạn/điều kiện; (5) mở lại từng file kiểm tra kích thước thực tế.`;
}
