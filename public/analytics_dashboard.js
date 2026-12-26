/* =========================================================================
   LUNA EXECUTIVE ANALYTICS REPORT DASHBOARD (3D MOTION + FROSTED GLASS UI)
   Tone: Luna Porcelain White (#ffffff / #f7f8fb) + Warm Glowing Orange (#f97316)
========================================================================= */
(function () {
  const TEAM_META = {
    all: { id: 'all', icon: '🌐', name: 'Tổng hợp 8 Phòng ban', shortName: 'Toàn Công ty LOORAN' },
    tiktok: { id: 'tiktok', icon: '🎵', name: 'Kênh TikTok @looran.official', shortName: 'TikTok LOORAN' },
    design: { id: 'design', icon: '🎨', name: 'Phòng Thiết kế', shortName: 'Team Thiết kế' },
    media: { id: 'media', icon: '🎬', name: 'Phòng Media', shortName: 'Team Media' },
    marketing: { id: 'marketing', icon: '📣', name: 'Phòng Marketing', shortName: 'Team Marketing' },
    sales: { id: 'sales', icon: '📈', name: 'Phòng Kinh doanh', shortName: 'Team Kinh doanh' },
    accounting: { id: 'accounting', icon: '🧮', name: 'Phòng Kế toán', shortName: 'Kế toán SOLMIRA' },
    warehouse: { id: 'warehouse', icon: '📦', name: 'Phòng Kho vận', shortName: 'Team Kho vận' },
    operations: { id: 'operations', icon: '⚙️', name: 'Phòng Vận hành', shortName: 'Team Vận hành' },
    hr: { id: 'hr', icon: '👥', name: 'Phòng Nhân sự', shortName: 'Team Nhân sự' },
  };

  // Live TikTok Studio Dataset: @looran.official (LOORAN | Skincare khoa học) — Loaded dynamically from /api/tiktok/report
  let TIKTOK_CHANNEL_DATA = {
    channel: '@looran.official',
    weekLabel: '7 ngày qua: 10/12 – 16/12/2026 · Đồng bộ TikTok Studio 18/12',
    sourceNote: 'Nguồn: TikTok Studio @looran.official (181 bài đăng · 3,2K thích · lấy trực tiếp ngày 18/12/2026)',
    spokenSummary:
      'Dạ anh Hiếu, em vừa cập nhật trực tiếp số liệu từ TikTok Studio của kênh LOORAN official ngày 18 tháng 12 ạ. Trong 7 ngày qua, toàn kênh bùng nổ đạt 545.100 lượt xem, tăng hơn 16.900 phần trăm, tiếp cận 330.300 người xem với 299.400 người xem mới, thu về 1.000 lượt thích, 1.046 lượt ghé hồ sơ và 93 lượt chia sẻ. Tổng người theo dõi đạt 1.447 người, hiển thị 1,5 nghìn trên kênh, tăng ròng 71 follow trong 7 ngày và 163 follow trong 28 ngày. Khung giờ follower online đông nhất đã lên tới 606 người lúc 20 giờ và 604 người lúc 21 giờ tối. Đặc biệt video Giáng sinh dẫn đầu với 180.000 view, bài Da không đều màu dẫn đầu tương tác với 189 tim và 7 follow mới, còn video cũ Đắp mặt nạ sai cách tự sống lại thêm 27.000 view và 77 tim mới ạ.',
    kpis: [
      {
        num: 545100,
        suffix: '',
        title: 'Lượt xem video (7 ngày)',
        delta: '↗ +541,9K (+16.935,8%)',
        sub: '28 ngày qua: 557,7K view · 2 đợt bùng nổ 11–12/12 (282K) & 14–16/12 (242,8K)',
      },
      {
        num: 330300,
        suffix: '',
        title: 'Tổng người xem (7 ngày)',
        delta: '90,6% người xem mới',
        sub: '299,4K người mới (+21.283,8%) · ~30,9K quay lại (Nữ 65% · 18–24t: 60,5%)',
      },
      {
        num: 1447,
        prefix: '',
        suffix: ' Flw',
        title: 'Tổng Follower (Kênh: 1,5K)',
        delta: '↗ +71 Flw 7d (+77,5%)',
        sub: '28 ngày: +163 Flw · 1.141/1.447 (79%) online mỗi ngày · Tổng 181 bài đăng',
      },
      {
        rawVal: '1.000 Tim',
        title: 'Tương tác & Ghé Hồ sơ (7d)',
        delta: '↗ +3.471% lượt thích',
        sub: '1.046 xem hồ sơ (+239,6%) · 93 chia sẻ (+3.000%) · 7 bình luận (28d: 1,3K tim)',
      },
    ],
    coreInsights: [
      {
        badge: '01 · Đợt sóng View & Share thứ 2 (14–16/12)',
        title: 'View 7 ngày vọt lên 545,1K · Lượt Chia sẻ bùng nổ 93 share (+3.000%)',
        desc: 'Sau đỉnh 11–12/12 (282K view), đợt 14–16/12 tiếp tục kéo thêm 242,8K view. Đáng chú ý ngày 15–16/12 thu về 73 lượt chia sẻ và riêng 16/12 đạt 227 tim trên 33,8K view (tỷ lệ tim cao gấp 5x ngày 11/12).',
      },
      {
        badge: '02 · Hiệu ứng Evergreen "Giải oan lỗi chăm da"',
        title: 'Video cũ 2 tháng tự sống lại +27K view & +77 tim trong 7 ngày qua',
        desc: 'Bài "Đắp mặt nạ đều đều mà chả có tác dụng?" tự kéo +27K view mới (tổng 50K), +77 tim & +4 follow; bài "Tưởng mặt nạ bị mốc" đạt 26K view & +39 tim; trong khi bài "Da không đều màu" giữ Top 1 chuyển đổi (+189 tim, +7 follow).',
      },
      {
        badge: '03 · Lệch nhịp Bài mới Tự nhiên (13–18/12) & Đỉnh 20h–21h',
        title: 'Bài mới tự nhiên 91–246 view · Đỉnh Follower online lên 606 người (20h)',
        desc: 'Kênh đăng rất đều 2 bài/ngày tới sáng 18/12 (tổng 181 bài), nhưng bài mới không đẩy Ads đang neo ở 91–246 view và đăng lúc 11h00 & 18h30, sớm hơn vùng đỉnh vàng 20h00 (606 người) – 21h00 (604 người).',
      },
    ],
    demographics: {
      activeDailyPct: 79,
      activeDailyText: '1.141 / 1.447 follower mở TikTok mỗi ngày (17/12 · Đỉnh 14/12: 1.144 người)',
      gender: [
        { label: 'Nữ', pct: 60, color: '#f97316' },
        { label: 'Nam', pct: 39, color: '#fdba74' },
        { label: 'Khác', pct: 1, color: '#cbd5e1' },
      ],
      age: [
        { label: '25–34 tuổi (Chủ lực Flw)', pct: 49.1 },
        { label: '18–24 tuổi (60,5% Viewers)', pct: 32.5 },
        { label: '35–44 tuổi', pct: 9.5 },
        { label: '45+ tuổi', pct: 8.9 },
      ],
      cities: [
        { label: 'Việt Nam (99,9% Viewers)', pct: 95.2 },
        { label: 'TP. Hồ Chí Minh', pct: 27.5 },
        { label: 'Hà Nội', pct: 19.7 },
        { label: 'Quốc tế & Khu vực khác', pct: 4.8 },
      ],
    },
    trafficSources: [
      {
        group: 'Tổng lưu lượng 7 ngày qua (545,1K lượt xem)',
        note: 'Đề xuất For You chiếm 94,3% · Trang hồ sơ mang về ~26.165 view & 1.046 lượt ghé kênh',
        segments: [
          { label: 'For You', pct: 94.3, color: '#f97316' },
          { label: 'Trang hồ sơ', pct: 4.8, color: '#fb923c' },
          { label: 'Tìm kiếm', pct: 0.6, color: '#10b981' },
          { label: 'Đang Follow', pct: 0.3, color: '#cbd5e1' },
        ],
      },
      {
        group: 'Cơ cấu 330,3K Người xem video (7 ngày qua)',
        note: '299,4K người mới tiếp cận thương hiệu LOORAN lần đầu (+21.283,8%) · Nữ chiếm 65%',
        segments: [
          { label: 'Người xem mới (299,4K)', pct: 90.6, color: '#f97316' },
          { label: 'Người xem quay lại (30,9K)', pct: 9.4, color: '#10b981' },
        ],
      },
      {
        group: 'Nền tảng Nhóm Video Tự nhiên (Không chạy Ads)',
        note: 'Tệp tự nhiên có tỷ trọng Trang hồ sơ (22,1%) & Tìm kiếm SEO (19,8%) rất chất lượng',
        segments: [
          { label: 'For You', pct: 56.2, color: '#f97316' },
          { label: 'Trang hồ sơ', pct: 22.1, color: '#fb923c' },
          { label: 'Tìm kiếm', pct: 19.8, color: '#10b981' },
          { label: 'Nguồn khác', pct: 1.9, color: '#94a3b8' },
        ],
      },
    ],
    hourlyFollowers: [
      { h: '0h', v: 163 }, { h: '1h', v: 96 }, { h: '2h', v: 56 }, { h: '3h', v: 61 },
      { h: '4h', v: 58 }, { h: '5h', v: 158 }, { h: '6h', v: 292 }, { h: '7h', v: 294 },
      { h: '8h', v: 336 }, { h: '9h', v: 356 }, { h: '10h', v: 413 },
      { h: '11h', v: 507, tag: 'post', note: 'Khung giờ kênh đang đăng buổi trưa (11h00)' },
      { h: '12h', v: 528 }, { h: '13h', v: 443 }, { h: '14h', v: 375 }, { h: '15h', v: 420 },
      { h: '16h', v: 460 }, { h: '17h', v: 498 },
      { h: '18h', v: 541, tag: 'post', note: 'Khung giờ kênh đang đăng buổi chiều (18h30)' },
      { h: '19h', v: 588, tag: 'golden', note: 'Khung giờ vàng tối (588 follower online)' },
      { h: '20h', v: 606, tag: 'peak', note: 'ĐỈNH CAO NHẤT: 606 follower online lúc 20h00' },
      { h: '21h', v: 604, tag: 'golden', note: 'Sát đỉnh cao nhất: 604 follower online lúc 21h00' },
      { h: '22h', v: 451 }, { h: '23h', v: 289 },
    ],
    dailyRows: [
      { date: '10/12 (T5)', views: '606', profileViews: '72', visitRate: '11,9%', likes: '13', shares: '0', netFollow: '+4', followers: '1.376', viewers: '435', isAds: false },
      { date: '11/12 (T6)', views: '182.500', profileViews: '298', visitRate: '0,16%', likes: '237', shares: '5', netFollow: '+19', followers: '1.395', viewers: '160.586', isAds: true },
      { date: '12/12 (T7)', views: '99.500', profileViews: '156', visitRate: '0,16%', likes: '161', shares: '5', netFollow: '+25', followers: '1.420', viewers: '85.819', isAds: true },
      { date: '13/12 (CN)', views: '19.700', profileViews: '85', visitRate: '0,43%', likes: '90', shares: '1', netFollow: '+9', followers: '1.429', viewers: '17.677', isAds: true },
      { date: '14/12 (T2)', views: '135.800', profileViews: '185', visitRate: '0,14%', likes: '135', shares: '9', netFollow: '+11', followers: '1.440', viewers: '124.620', isAds: true },
      { date: '15/12 (T3)', views: '73.200', profileViews: '147', visitRate: '0,20%', likes: '137', shares: '34', netFollow: '+4', followers: '1.444', viewers: '67.721', isAds: true },
      { date: '16/12 (T4)', views: '33.800', profileViews: '103', visitRate: '0,30%', likes: '227', shares: '39', netFollow: '+3', followers: '1.447', viewers: '36.500+', isAds: true },
      { date: 'Tổng 7 ngày', views: '545.100', profileViews: '1.046 (~1K)', visitRate: '0,19% (TN 11,9%)', likes: '1.000 (1K)', shares: '93 (+3.000%)', netFollow: '+71 (+77,5%)', followers: '1.447 (1,5K)', viewers: '330.300 (299,4K mới)', isTotal: true },
    ],
    benchmarkRows: [
      { metric: 'Tổng lượt xem video', orgThis: '545.100 (+16.935,8%)', orgPrev: '557.700 (28 ngày qua)', adsThis: '~145 – 160 view/bài mới TN' },
      { metric: 'Lượt xem hồ sơ (Profile views)', orgThis: '1.046 (+239,6%)', orgPrev: '2.000 (28 ngày qua)', adsThis: '11,9% ghé hồ sơ ngày tự nhiên' },
      { metric: 'Lượt thích (Likes)', orgThis: '1.000 (+3.471,4%)', orgPrev: '1.300 (+16,4% / 28d)', adsThis: 'Tổng kênh tích lũy: 3.200 tim' },
      { metric: 'Lượt chia sẻ · Bình luận', orgThis: '93 share (+3.000%) · 7 cmt', orgPrev: '103 share (+53,7%) · 9 cmt', adsThis: 'Đỉnh share 15–16/12: 73 lượt' },
      { metric: 'Người xem kênh (Viewers)', orgThis: '330.300 (299,4K người mới)', orgPrev: 'Nữ 65% · 18–24 tuổi: 60,5%', adsThis: '99,9% tại Việt Nam' },
      { metric: 'Tăng trưởng Follower ròng', orgThis: '+71 Flw (+77,5% vs 7d trước)', orgPrev: '+163 Flw (28 ngày qua)', adsThis: 'Tổng 1.447 Flw (Hiển thị 1,5K)' },
    ],
    adsVideos: [
      { posted: '12/12 · 09h07', id: 'Top 1 View 7d', title: 'Da đẹp đón Giáng sinh cùng nhà LOORAN · Sale 12.12 ⭐', dur: '59s', views: 180000, avgWatch: '+180K (7d)', fullPct: '88K mới', likes: 26, saves: 3, follows: 0, tag: 'Top 1 View & Người mới', best: true },
      { posted: '11/12 · 18h30', id: 'Top 2 View 7d', title: 'Đừng nói tui không báo trước – 12.12 LOORAN tung deal 30%', dur: '63s', views: 89000, avgWatch: '+88K (7d)', fullPct: '66K mới', likes: 17, saves: 2, follows: 4, tag: 'Top 2 Người mới (+66K)' },
      { posted: '08/12 · 18h30', id: 'Top 1 Tim & Flw', title: 'Có ai cũng cùng nỗi lo da không đều màu giống tui không? ⭐', dur: '45s', views: 77000, avgWatch: '+77K (7d)', fullPct: '54K mới', likes: 189, saves: 24, follows: 7, tag: 'Top 1 Tim (189) & +7 Flw', best: true },
      { posted: '11/12 · 13h03', id: 'Top 4 View 7d', title: 'Khoan chốt đơn skincare vội – đợi 12.12 LOORAN chơi lớn', dur: '56s', views: 77000, avgWatch: '+77K (7d)', fullPct: '46K mới', likes: 21, saves: 2, follows: 2, tag: '46K người xem mới' },
      { posted: 'Evergreen (2th)', id: 'Sống lại tự nhiên', title: 'Đắp mặt nạ đều đều mà chả có tác dụng? Xem lỗi đang mắc ⭐', dur: '56s', views: 50000, avgWatch: '+27K (7d)', fullPct: 'Evergreen', likes: 77, saves: 12, follows: 4, tag: '+27K view & +77 tim tuần này', best: true },
      { posted: 'Đầu T12 (2w)', id: 'Top 3 Tim 7d', title: 'Tưởng mặt nạ bị mốc, ai ngờ... #LOORANVietnam', dur: '29s', views: 26000, avgWatch: '+26K (7d)', fullPct: '21K mới', likes: 39, saves: 6, follows: 3, tag: '+39 tim mới · +3 Flw' },
      { posted: 'Ghim đầu kênh', id: '3 Bài Ghim Kênh', title: 'Chăm chút làn da sau ngày dài (166K) & Da mặt tối hơn cổ (120K)', dur: '43–62s', views: 166000, avgWatch: '120K & 20K', fullPct: 'Ghim kênh', likes: 132, saves: 15, follows: 5, tag: 'Tổng 3 bài ghim: 306K view' },
    ],
    organicVideos: [
      { posted: '18/12 · 11h00', id: 'Mới đăng hôm nay', title: 'CHRISTMAS AT LOORAN HOUSE – Mùa yêu thương, mùa nâng niu', dur: '27s', views: 113, avgWatch: 'Vừa lên', fullPct: 'Mới 3h', likes: 0, forYou: 'Mới đăng', search: '0 cmt' },
      { posted: '17/12 · 18h30', id: 'Bài mới 17/12', title: 'Không phải mặt nạ bị mốc đâu nha mấy bà, bí quyết nhà LOORAN ⭐', dur: '49s', views: 119, avgWatch: '5,0% tim', fullPct: 'Tự nhiên', likes: 6, forYou: 'Tỷ lệ tim cao', search: '0 cmt', best: true },
      { posted: '17/12 · 11h00', id: 'Bài mới 17/12', title: 'THỰC ĐƠN "GIRL BREAKFAST" dành riêng cho hội mê skincare', dur: '15s', views: 122, avgWatch: 'Ngắn 15s', fullPct: 'Tự nhiên', likes: 1, forYou: 'Motion ngắn', search: '0 cmt' },
      { posted: '16/12 · 18h30', id: 'Bài mới 16/12', title: 'Before vs After sau 15 phút đắp mask của tui, mấy bà thử', dur: '43s', views: 125, avgWatch: '2,4% tim', fullPct: 'Tự nhiên', likes: 3, forYou: 'Review thực tế', search: '0 cmt' },
      { posted: '16/12 · 15h13', id: 'Bài mới 16/12', title: 'CÂY THÔNG NOEL mà làn da xứng đáng nhận được!', dur: '10s', views: 91, avgWatch: '4,4% tim', fullPct: 'Tự nhiên', likes: 4, forYou: 'Motion Noel', search: '0 cmt' },
      { posted: '15/12 · 18h30', id: 'Bài mới 15/12', title: 'Tui tí nữa thì trách nhầm shop này rồi đấyyy', dur: '44s', views: 161, avgWatch: 'Hook đảo', fullPct: 'Tự nhiên', likes: 1, forYou: 'Storytelling', search: '0 cmt' },
      { posted: '15/12 · 12h28', id: 'Bài mới 15/12', title: '🎄 NGƯỜI YÊU ƠI, NOEL EM CHỈ MUỐN... 💌', dur: '19s', views: 135, avgWatch: '1,5% tim', fullPct: 'Tự nhiên', likes: 2, forYou: 'Quà Noel', search: '0 cmt' },
      { posted: '14/12 · 18h32', id: 'Bài mới 14/12', title: 'Phải xử lý vấn đề tận gốc nha mấy bà ơiiii ⭐', dur: '50s', views: 202, avgWatch: 'Vượt 200v', fullPct: 'Tự nhiên', likes: 3, forYou: 'Vấn đề da', search: '0 cmt' },
      { posted: '14/12 · 14h21', id: 'Bài mới 14/12', title: '📟 11:11 – TING TING! BẠN CÓ TIN NHẮN: LOORAN MASK COLLECTION', dur: '14s', views: 139, avgWatch: 'Ngắn 14s', fullPct: 'Tự nhiên', likes: 2, forYou: 'Hộp 10 miếng', search: '0 cmt' },
      { posted: '13/12 · 20h00', id: 'Đúng đỉnh 20h', title: '✨ CHĂM DA ĐỀU ĐẶN – YÊU MÌNH MỖI NGÀY ✨', dur: '11s', views: 157, avgWatch: 'Đăng 20h', fullPct: '4,5% hết', likes: 1, forYou: 'FYP 64%', search: 'SEO 22%' },
      { posted: '13/12 · 16h06', id: 'Bài ngày 13/12', title: 'Mấy bà hay săn deal nhớ để ý kĩ nhaaa', dur: '44s', views: 114, avgWatch: '3,69s', fullPct: '1,3% hết', likes: 1, forYou: 'FYP 52%', search: 'SEO 18%' },
      { posted: '12/12 · 12h30', id: 'Top 1 TN tuần', title: '❄️ MẶT NẠ ĐỘI MŨ NOEL, KEM DƯỠNG QUÀNG KHĂN LEN ⭐', dur: '11s', views: 246, avgWatch: '2,98s', fullPct: '4,6% hết', likes: 3, forYou: 'FYP 53%', search: 'SEO 24%', best: true },
      { posted: '12/12 · 11h02', id: 'Top 2 TN tuần', title: '🎄 12.12 MEGA SALE: GIÁNG SINH LUNG LINH – SĂN DEAL CỰC ĐỈNH', dur: '11s', views: 225, avgWatch: '3,49s', fullPct: '6,1% hết', likes: 3, forYou: 'FYP 74%', search: 'SEO 5%' },
      { posted: '10/12 · 18h30', id: 'Bài ngày 10/12', title: 'Mùa này nhiều đám cưới mấy bà để ý nhaaa', dur: '42s', views: 195, avgWatch: '4,26s', fullPct: '3,1% tim', likes: 6, forYou: 'FYP 54%', search: 'SEO 19%' },
      { posted: '10/12 · 11h00', id: 'Bài ngày 10/12', title: '📂 BÍ MẬT DA XINH.ZIP – Giải nén làn da rạng rỡ', dur: '12s', views: 190, avgWatch: '2,94s', fullPct: '2,2% hết', likes: 3, forYou: 'FYP 55%', search: 'SEO 24%' },
    ],
    adsCampaigns: [
      { name: 'Official - Nhóm 2_11.12', videos: 'Da không đều màu (584k · 189 tim · +7 Flw) · LOORAN Wrapped (15,6k)', impressions: 63403, spend: 599615, pct: 32.6 },
      { name: 'Official - Nhóm 1_11.12', videos: '4 video đăng 03–06/12 & Tưởng mặt nạ bị mốc (26K view · +39 tim)', impressions: 38487, spend: 492114, pct: 26.8 },
      { name: 'Tiếp cận_ Video teaser 12.12', videos: '2 mẫu quảng cáo Teaser 12.12 (89K & 77K view)', impressions: 102347, spend: 345755, pct: 18.8 },
      { name: 'Tiếp cận _ Video teaser 12.12', videos: '1 mẫu quảng cáo Teaser 12.12', impressions: 36073, spend: 212451, pct: 11.6 },
      { name: 'Tiếp cận Teaser 22h & Đợt 14–16/12', videos: 'Da đẹp đón Giáng sinh (lên 180K view · 88K người mới)', impressions: 53503, spend: 186944, pct: 10.2 },
    ],
    adsTotals: {
      houseSpend: '1.836.879 ₫',
      kocSpend: '3.613.482 ₫',
      totalAccountSpend: '5.450.361 ₫',
      houseSharePct: '34%',
      impressions: '545.100 view 7d',
      views1112: '330.300 người xem',
    },
    actionPlan: [
      {
        step: 'Mũi nhọn 1 · Dời lịch đăng cố định sang Đỉnh Vàng 19h45 – 20h30',
        target: 'Đỉnh 606 follower online lúc 20h & 604 người lúc 21h (16/12)',
        detail: 'Hiện 14/15 bài mới từ 10–18/12 đang đăng lúc 11h00–12h30 và 18h30. Hãy chuyển bài chủ lực trong ngày sang 19h45–20h15 để đón trọn đỉnh 606 follower đang mở app.',
      },
      {
        step: 'Mũi nhọn 2 · Nhân bản chuỗi "Giải oan Hiểu lầm & Lỗi chăm da"',
        target: 'Công thức bài Evergreen (+27K view, +77 tim) & Da không đều màu (189 tim)',
        detail: 'Dữ liệu TikTok Studio 18/12 chứng minh 3 bài kéo tim & follow tốt nhất đều đánh vào lỗi/hiểu lầm thực tế ("Đắp mặt nạ sai cách", "Tưởng mặt nạ bị mốc", "Da không đều màu"). Ưu tiên gắn Spark Ads nhẹ vào bài "Không phải mặt nạ bị mốc" (17/12, tỷ lệ tim tự nhiên 5,0%) và "Xử lý vấn đề tận gốc" (14/12, 202 view).',
      },
      {
        step: 'Mũi nhọn 3 · Khai thác Đà Chia sẻ (93 Share · +3.000%) & Kích hoạt Bình luận',
        target: 'Nâng bình luận từ 7 cmt/545K view lên ≥ 30–50 cmt/tuần',
        detail: 'Ngày 15–16/12 lượt Share tăng vọt (34 & 39 share/ngày). Bổ sung câu hỏi tranh luận nhẹ ở giây thứ 3 và ghim 1 bình luận tặng mẫu thử Soothing Mask để biến người xem mới (299,4K) thành thảo luận hai chiều.',
      },
      {
        step: 'Mũi nhọn 4 · Tối ưu Chuyển đổi cho Tệp Nữ 18–34 tuổi (99,9% người xem)',
        target: '60,5% người xem là 18–24 tuổi & 49,1% follower là 25–34 tuổi',
        detail: 'Ghim cố định 3 video đầu kênh theo phễu: (1) Giải quyết vấn đề da thực tế → (2) Review cận chất Mặt nạ Diếp cá / Kem dưỡng sáng 15–25s → (3) Ưu đãi Giáng sinh & Năm mới, tối ưu chuyển đổi từ 1.046 lượt ghé hồ sơ/tuần sang đơn hàng.',
      },
    ],
  };

  const PERIOD_OPTIONS = {
    '7d': { label: '7 ngày qua: 09/12 – 15/12', factor: 0.34, dates: ['09/12', '10/12', '11/12', '12/12', '13/12', '14/12', '15/12'] },
    '30d': { label: '30 ngày qua: 15/11 – 15/12', factor: 1, dates: ['15/11', '18/11', '22/11', '25/11', '28/11', '01/12', '04/12', '07/12', '10/12', '13/12', '15/12'] },
    q4: { label: 'Quý 4/2026: 01/10 – 15/12', factor: 2.35, dates: ['05/10', '15/10', '25/10', '05/11', '15/11', '22/11', '30/11', '05/12', '10/12', '13/12', '15/12'] },
  };

  const dashState = {
    isOpen: false,
    team: 'all',
    tab: 'dashboard', // 'dashboard' | 'deadlines' | 'members' | 'drive' | 'insights'
    tiktokTab: 'overview', // 'overview' | 'hourly' | 'videos' | 'ads' | 'roadmap'
    tiktokVideoFilter: 'all', // 'all' | 'ads' | 'organic'
    period: '30d',
    compareTrend: true,
    compareFunnel: true,
    hoverPointIdx: 8,
    searchQuery: '',
    isSyncingTikTok: false,
    appHooks: null,
  };

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function scaleSeries(arr, factor) {
    return arr.map((v, idx) => {
      if (factor === 1) return v;
      return Math.max(1, Math.round(v * (factor * (0.92 + (idx % 3) * 0.06))));
    });
  }

  function buildTeamReportDataset(teamId, periodKey, appState) {
    const pOpt = PERIOD_OPTIONS[periodKey] || PERIOD_OPTIONS['30d'];
    const ds = appState?.larkReports?.design?.stats || {
      total: 99,
      completed: 80,
      incomplete: 19,
      pendingApproval: 0,
      notStarted: 19,
      unassigned: 14,
      completionRate: 80.8,
    };
    const ms = appState?.larkReports?.media?.stats || {
      total: 162,
      completed: 151,
      incomplete: 11,
      pendingApproval: 2,
      notStarted: 9,
      unassigned: 6,
      completionRate: 93.2,
    };
    const driveMap = appState?.driveData || {};

    const presets = {
      all: {
        badgeCount: ds.incomplete + ms.incomplete,
        trendTitle: 'Sản lượng Ấn phẩm & Đầu việc',
        trendDelta: '+18.6%',
        trendPositive: true,
        yUnit: ' bài',
        yLabels: ['40', '32', '24', '16', '8'],
        currentSeries: [18, 22, 20, 25, 27, 24, 31, 35, 33, 37, 39],
        prevSeries: [14, 16, 18, 19, 21, 20, 23, 25, 24, 27, 29],
        streamsTitle: 'Tỷ trọng Sản lượng các Team',
        streams: [
          { label: 'Phòng Media (Video/TVC)', value: `${ms.completed}/${ms.total} bài`, pct: 46.2 },
          { label: 'Phòng Thiết kế (Visual)', value: `${ds.completed}/${ds.total} bài`, pct: 28.4 },
          { label: 'Kinh doanh & Booking KOC', value: '215 KOC · 19 CTV', pct: 11.5 },
          { label: 'Marketing (Spark Ads & SEO)', value: '12 mẫu · 6.868 click', pct: 6.8 },
          { label: 'Kế toán & Pháp lý SOLMIRA', value: '21,17 Tr ₫ đối soát', pct: 4.3 },
          { label: 'Kho vận · Vận hành · Nhân sự', value: '38 hồ sơ chuẩn hóa', pct: 2.8 },
        ],
        gaugeCardTitle: 'Tỷ lệ Hoàn thành & Kiểm soát Hạn',
        gaugeDelta: '↘ Giảm 14.8% đầu việc tồn đọng so với kỳ trước',
        gauge1: {
          pct: Number((((ds.completed + ms.completed) / (ds.total + ms.total)) * 100).toFixed(1)),
          color: '#f97316',
          icon: '✓',
          title: 'Ấn phẩm Hoàn thành',
          sub: `${ds.completed + ms.completed} / ${ds.total + ms.total} Order mới`,
        },
        gauge2: {
          pct: 91.4,
          color: '#f59e0b',
          icon: '⚡',
          title: 'Đồng bộ Google Drive',
          sub: '165 tài liệu · 8 phòng ban',
        },
        heroLabel: 'Tổng Ấn phẩm Nghiệm thu Toàn Công ty',
        heroNumber: ds.completed + ms.completed,
        heroSuffix: ' ấn phẩm',
        heroDelta: '+21.4%',
        funnelTitle: 'Phễu Triển khai & Nghiệm thu Liên Phòng',
        funnelDelta: '+14.2%',
        funnelStages: [
          { label: 'Đầu việc tiếp nhận', count: '298 mục', pct: 100, prevPct: 88, color: '#f97316' },
          { label: 'Đã duyệt nội dung / QC', count: '264 mục', pct: 88.6, prevPct: 76, color: '#fb923c' },
          { label: 'Hoàn tất & Lưu Drive', count: `${ds.completed + ms.completed} mục`, pct: 77.5, prevPct: 64, color: '#10b981' },
        ],
        breakdownTitle: 'Cơ cấu Hiệu suất Khối Trọng tâm',
        breakdown: [
          { label: 'Media · Quay dựng', value: `${ms.completionRate}%`, barPct: 93, color: '#f97316' },
          { label: 'Thiết kế · LOORAN', value: `${ds.completionRate}%`, barPct: 81, color: '#fb923c' },
          { label: 'Booking · CTV Kỳ 11', value: '21,17 Tr ₫', barPct: 74, color: '#f59e0b' },
          { label: 'Marketing · CPC Ảnh', value: '206 ₫/click', barPct: 88, color: '#10b981' },
          { label: 'Vận hành & SLA 5 Bước', value: '95,0% chuẩn', barPct: 65, color: '#64748b' },
        ],
        spokenSummary: `Dạ anh Hiếu, báo cáo tổng hợp toàn bộ 8 phòng ban LOORAN ghi nhận ${ds.completed + ms.completed} trên ${ds.total + ms.total} ấn phẩm đã hoàn thành, đạt tỷ lệ ${(((ds.completed + ms.completed) / (ds.total + ms.total)) * 100).toFixed(1).replace('.', ',')} phần trăm; đối soát cộng tác viên kỳ 11 chốt 21 triệu 172 nghìn đồng và chi phí quảng cáo nhóm ảnh đạt mức tối ưu 206 đồng mỗi lượt click ạ.`,
      },

      design: {
        badgeCount: ds.incomplete,
        trendTitle: 'Tiến độ Ấn phẩm Thiết kế',
        trendDelta: '+16.4%',
        trendPositive: true,
        yUnit: ' bài',
        yLabels: ['16', '12', '8', '4', '0'],
        currentSeries: [6, 8, 7, 9, 11, 9, 12, 14, 13, 15, 16],
        prevSeries: [5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 12],
        streamsTitle: 'Phân bổ Dòng Ấn phẩm Thiết kế',
        streams: [
          { label: 'Feed Dọc 4:5 (Social & Spark Ads)', value: '42 ấn phẩm', pct: 42.4 },
          { label: 'Giao diện Gian hàng Shopee Demo', value: '24 trang chuẩn', pct: 24.2 },
          { label: 'Bao bì & Hộp Mặt nạ / Serum', value: '14 bản in gốc', pct: 14.1 },
          { label: 'Story / Poster 9:16 Chiến dịch 12.12', value: '11 ấn phẩm', pct: 11.1 },
          { label: '3D Tách nền Sản phẩm Chuẩn', value: '5 bộ quy chuẩn', pct: 5.1 },
          { label: 'Ấn phẩm Báo chí & Điểm trường', value: '3 bộ nhận diện', pct: 3.1 },
        ],
        gaugeCardTitle: 'Tỷ lệ Hoàn thành & Tuân thủ Quy chuẩn',
        gaugeDelta: `↘ Đã xong ${ds.completed}/${ds.total} bài · Chờ duyệt: ${ds.pendingApproval || 0} · Đang làm: ${ds.inProgress || 0}`,
        gauge1: {
          pct: ds.completionRate,
          color: '#f97316',
          icon: '🎨',
          title: 'Đã Hoàn thành (Order mới)',
          sub: `${ds.completed} / ${ds.total} ấn phẩm Thiết kế`,
        },
        gauge2: {
          pct: 96.0,
          color: '#10b981',
          icon: '🔒',
          title: 'Đạt 5 Quy tắc Khóa LOORAN',
          sub: 'Khóa dáng SP · Khóa chữ · Phiếu QA',
        },
        heroLabel: 'Tổng Ấn phẩm Thiết kế Hoàn thành',
        heroNumber: ds.completed,
        heroSuffix: ` / ${ds.total} bài`,
        heroDelta: '+16.4%',
        funnelTitle: 'Phễu Quy trình 5 Bước Content – Design',
        funnelDelta: '+11.8%',
        funnelStages: [
          { label: 'Tổng Order hiện hành', count: `${ds.total} bài`, pct: 100, prevPct: 86, color: '#f97316' },
          { label: 'Đã phân công Designer', count: `${ds.total - ds.unassigned} bài`, pct: Number((((ds.total - ds.unassigned) / Math.max(1, ds.total)) * 100).toFixed(1)), prevPct: 75, color: '#fb923c' },
          { label: 'Duyệt QA & Xuất lên Drive', count: `${ds.completed} bài`, pct: ds.completionRate, prevPct: 68, color: '#10b981' },
        ],
        breakdownTitle: 'Sản lượng theo Nhân sự Thiết kế',
        breakdown: [
          ...(ds.byAssignee || []).slice(0, 3).map((a, idx) => ({
            label: a.name,
            value: `${a.completed} / ${a.total} bài`,
            barPct: Math.max(15, Math.round(a.rate)),
            color: ['#f97316', '#fb923c', '#10b981'][idx] || '#f59e0b',
          })),
          { label: 'Chờ duyệt & Đang làm', value: `${(ds.pendingApproval || 0) + (ds.inProgress || 0)} bài`, barPct: 35, color: '#f59e0b' },
          { label: 'Chưa bắt đầu', value: `${ds.notStarted ?? ds.incomplete} bài`, barPct: 28, color: '#64748b' },
        ].slice(0, 5),
        spokenSummary: `Dạ anh Hiếu, theo dữ liệu Order mới từ Sheet Content, Phòng Thiết kế đã hoàn thành ${ds.completed} trên ${ds.total} ấn phẩm, đạt ${String(ds.completionRate).replace('.', ',')} phần trăm; hiện có ${ds.pendingApproval || 0} bài chờ duyệt, ${ds.inProgress || 0} bài đang tiến hành và ${ds.notStarted ?? ds.incomplete} bài chưa bắt đầu ạ.`,
      },

      media: {
        badgeCount: ms.incomplete,
        trendTitle: 'Sản lượng Video & TVC Hoàn thành',
        trendDelta: '+22.8%',
        trendPositive: true,
        yUnit: ' video',
        yLabels: ['25', '20', '15', '10', '5'],
        currentSeries: [11, 13, 12, 15, 17, 16, 19, 21, 20, 23, 24],
        prevSeries: [9, 10, 11, 12, 13, 12, 14, 15, 16, 17, 18],
        streamsTitle: 'Cơ cấu Định dạng Video Media',
        streams: [
          { label: 'TikTok / Reels 9:16 (15–18s chuyển đổi)', value: '92 video', pct: 51.7 },
          { label: 'TVC Sản phẩm Mặt nạ & Skincare', value: '36 video', pct: 20.2 },
          { label: 'Chiến dịch 12.12 & MD1445 Mới xuất', value: '20 video', pct: 11.2 },
          { label: 'Tư liệu Sự kiện & Đào tạo AI', value: '16 clip', pct: 9.0 },
          { label: 'Motion 3D & Intro Thương hiệu KENAA', value: '9 video', pct: 5.1 },
          { label: 'LOORAN AI Auto Video Editor (G0)', value: '5 mẫu test', pct: 2.8 },
        ],
        gaugeCardTitle: 'Tỷ lệ Dựng xong & Kiểm duyệt Claim',
        gaugeDelta: `↘ Đã xong ${ms.completed}/${ms.total} video · Chờ duyệt: ${ms.pendingApproval} · Chưa làm: ${ms.notStarted}`,
        gauge1: {
          pct: ms.completionRate,
          color: '#f97316',
          icon: '🎬',
          title: 'Video Đã Nghiệm thu',
          sub: `${ms.completed} / ${ms.total} ấn phẩm Media`,
        },
        gauge2: {
          pct: 93.2,
          color: '#f59e0b',
          icon: '✨',
          title: 'Đạt Chuẩn Hook 3 Giây Đầu',
          sub: 'Rút gọn thời lượng vàng 15–18s',
        },
        heroLabel: 'Tổng Sản lượng Video Phòng Media',
        heroNumber: ms.completed,
        heroSuffix: ` / ${ms.total} video`,
        heroDelta: '+22.8%',
        funnelTitle: 'Phễu Sản xuất Kịch bản → Quay → Dựng',
        funnelDelta: '+17.5%',
        funnelStages: [
          { label: 'Kịch bản Order Media', count: `${ms.total} bài`, pct: 100, prevPct: 84, color: '#f97316' },
          { label: 'Đã phân công & Dựng', count: `${ms.completed + ms.pendingApproval} bài`, pct: Number((((ms.completed + ms.pendingApproval) / Math.max(1, ms.total)) * 100).toFixed(1)), prevPct: 80, color: '#fb923c' },
          { label: 'Dựng xong & Xuất MP4 Drive', count: `${ms.completed} bài`, pct: ms.completionRate, prevPct: 76, color: '#10b981' },
        ],
        breakdownTitle: 'Sản lượng theo Nhân sự Dựng phim',
        breakdown: [
          ...(ms.byAssignee || []).slice(0, 3).map((a, idx) => ({
            label: a.name,
            value: `${a.completed} / ${a.total} bài`,
            barPct: Math.max(15, Math.round(a.rate)),
            color: ['#f97316', '#fb923c', '#10b981'][idx] || '#f59e0b',
          })),
          { label: 'Đang chờ duyệt nghiệm thu', value: `${ms.pendingApproval} bài`, barPct: 24, color: '#f59e0b' },
          { label: 'Chưa bắt đầu', value: `${ms.notStarted} bài`, barPct: 28, color: '#64748b' },
        ].slice(0, 5),
        spokenSummary: `Dạ anh Hiếu, theo dữ liệu Order mới từ Sheet Content, Phòng Media đã hoàn thành ${ms.completed} trên ${ms.total} video, đạt ${String(ms.completionRate).replace('.', ',')} phần trăm; hiện còn ${ms.pendingApproval} bài chờ duyệt và ${ms.notStarted} bài chưa bắt đầu ạ.`,
      },

      marketing: {
        badgeCount: 4,
        trendTitle: 'Lượt Click & Tương tác Chiến dịch Ads',
        trendDelta: '+105.0%',
        trendPositive: true,
        yUnit: ' click',
        yLabels: ['900', '700', '500', '300', '100'],
        currentSeries: [380, 440, 520, 490, 610, 670, 720, 790, 760, 840, 890],
        prevSeries: [240, 260, 310, 295, 340, 360, 390, 410, 405, 430, 455],
        streamsTitle: 'Phân bổ Hiệu quả Kênh & Ngân sách T12',
        streams: [
          { label: 'Photo Carousel 4:5 (CPC 206 ₫ tối ưu)', value: '6.490 click', pct: 70.0 },
          { label: 'Spark Ads Video ngắn 15–18s Kéo Follow', value: '1,75 Tr ₫ (Tuần 3)', pct: 35.0 },
          { label: 'Phủ nhận diện Nữ 18–34 tuổi', value: '1,50 Tr ₫ (30%)', pct: 30.0 },
          { label: 'Ngân sách Duy trì & Chốt CPF ~3.500 ₫', value: '1,25 Tr ₫ (Tuần 4)', pct: 25.0 },
          { label: 'SEO Blog Skincare Chuẩn Từ khóa LOORAN', value: '28 cụm từ khóa', pct: 18.5 },
          { label: 'Hồ sơ SWOT 6 Đối thủ & PR Báo chí', value: '6 hồ sơ V2', pct: 12.0 },
        ],
        gaugeCardTitle: 'Tối ưu Chi phí Click & Mục tiêu Tăng trưởng',
        gaugeDelta: '↘ CPC nhóm ảnh (206 ₫) rẻ hơn 2,9x video và 10x nhóm Reach',
        gauge1: {
          pct: 94.5,
          color: '#f97316',
          icon: '📣',
          title: 'Tỷ trọng Click từ Nhóm Ảnh 4:5',
          sub: 'CPC trung bình chỉ 202 – 214 ₫',
        },
        gauge2: {
          pct: 70.0,
          color: '#f59e0b',
          icon: '🎯',
          title: 'Ngân sách Tập trung Kéo Follow',
          sub: 'Mục tiêu T12: ~2.720 Follow (+105%)',
        },
        heroLabel: 'Tổng Lượt Click Thực tế Chiến dịch',
        heroNumber: 6868,
        heroSuffix: ' lượt click',
        heroDelta: '+48.2%',
        funnelTitle: 'Phễu Chuyển đổi Spark Ads @looran.official',
        funnelDelta: '+31.4%',
        funnelStages: [
          { label: 'Lượt hiển thị mục tiêu', count: '185.400 lượt', pct: 100, prevPct: 78, color: '#f97316' },
          { label: 'Click & Ghé thăm Hồ sơ', count: '6.868 lượt', pct: 68.5, prevPct: 49, color: '#fb923c' },
          { label: 'Follow mới Tích lũy (Mục tiêu T12)', count: '2.720 Flw', pct: 42.0, prevPct: 24, color: '#10b981' },
        ],
        breakdownTitle: 'Phân bổ Ngân sách Spark Ads 5,0 Triệu ₫',
        breakdown: [
          { label: 'Tuần 3 · Tăng tốc Carousel', value: '1.750.000 ₫', barPct: 92, color: '#f97316' },
          { label: 'Tuần 4 · Chốt đối soát CPF', value: '1.250.000 ₫', barPct: 72, color: '#fb923c' },
          { label: 'Tuần 1 · Khởi động định vị', value: '1.250.000 ₫', barPct: 72, color: '#f59e0b' },
          { label: 'Tuần 2 · Né bão thầu 12.12', value: '750.000 ₫', barPct: 48, color: '#10b981' },
          { label: 'Chi phí thực chi T11 (12 mẫu)', value: '2.580.000 ₫', barPct: 84, color: '#64748b' },
        ],
        spokenSummary: 'Dạ anh Hiếu, báo cáo Phòng Marketing cho thấy định dạng Photo Carousel 4 chia 5 đạt chi phí cực tốt chỉ 206 đồng mỗi click, chiếm 94,5 phần trăm tổng 6.868 lượt click. Tháng 12 phòng đang chạy gói Spark Ads 5 triệu đồng tập trung kéo tăng trưởng 105 phần trăm lượt theo dõi ạ.',
      },

      sales: {
        badgeCount: 4,
        trendTitle: 'Hiệu suất Kênh CTV, Booking KOC & E-com',
        trendDelta: '+26.5%',
        trendPositive: true,
        yUnit: ' Tr ₫',
        yLabels: ['25', '20', '15', '10', '5'],
        currentSeries: [11, 13, 14, 15, 17, 16, 18, 20, 19, 21, 22],
        prevSeries: [9, 10, 11, 12, 12, 13, 14, 15, 15, 16, 17],
        streamsTitle: 'Tỷ trọng Hoạt động Kinh doanh & Booking',
        streams: [
          { label: 'Đối soát Thù lao CTV Kỳ 11 (19 CTV)', value: '21.172.500 ₫', pct: 48.5 },
          { label: 'Mạng lưới KOC Đã Nghiệm thu', value: '215 KOC hoạt động', pct: 26.0 },
          { label: 'Hợp đồng KOC Skincare Cùng Quin (14/12)', value: 'Đã ký BBNT', pct: 11.5 },
          { label: 'Gian hàng Shopee & Order E-com', value: '24 trang + Order', pct: 8.0 },
          { label: 'Chương trình Chấm thưởng Seeding', value: '16/10 – 16/11', pct: 4.0 },
          { label: 'Hạ tầng 5 Sim Zalo Chăm sóc CTV', value: 'Đang bàn giao', pct: 2.0 },
        ],
        gaugeCardTitle: 'Tỷ lệ Đối soát CTV & Nghiệm thu Booking',
        gaugeDelta: '↗ Hoàn tất 100% bảng kê đối soát 19 CTV Kỳ 11 đúng hạn 14/12',
        gauge1: {
          pct: 100,
          color: '#f97316',
          icon: '🤝',
          title: 'Đối soát Kênh CTV Kỳ 11',
          sub: '19 / 19 CTV · Đinh Đức Anh trình ký',
        },
        gauge2: {
          pct: 89.6,
          color: '#10b981',
          icon: '⭐',
          title: 'Tỷ lệ KOC Lên Bài Đúng Brief',
          sub: '215 KOC & Creator Live Performance',
        },
        heroLabel: 'Giá trị Đối soát Thù lao CTV Kỳ 11',
        heroNumber: 21172500,
        heroSuffix: ' ₫',
        heroDelta: '+26.5%',
        funnelTitle: 'Phễu Mở rộng KOC & Cộng tác viên Bán hàng',
        funnelDelta: '+19.3%',
        funnelStages: [
          { label: 'Hồ sơ KOC / CTV Tiếp cận', count: '264 hồ sơ', pct: 100, prevPct: 82, color: '#f97316' },
          { label: 'Lên bài Seeding & Livestream', count: '215 KOC', pct: 81.4, prevPct: 68, color: '#fb923c' },
          { label: 'Chốt Nghiệm thu & Giải ngân', count: '19 CTV chủ lực', pct: 64.0, prevPct: 51, color: '#10b981' },
        ],
        breakdownTitle: 'Phân bổ Phụ trách Team Kinh doanh',
        breakdown: [
          { label: 'Đinh Đức Anh (Leader Booking)', value: '19 CTV · ĐNTT', barPct: 95, color: '#f97316' },
          { label: 'Nhóm Booking (Linh · Trâm · Hiểu)', value: '215 KOC & Seeding', barPct: 88, color: '#fb923c' },
          { label: 'Nhóm E-com (Thủy · Trà · Order)', value: 'Shopee & Live', barPct: 80, color: '#f59e0b' },
          { label: 'BBNT Skincare Cùng Quin', value: 'Hoàn tất 14/12', barPct: 100, color: '#10b981' },
          { label: 'Hồ sơ biểu mẫu & Quy trình CTV', value: '29 tài liệu Drive', barPct: 70, color: '#64748b' },
        ],
        spokenSummary: 'Dạ anh Hiếu, Phòng Kinh doanh đã hoàn tất 100 phần trăm đối soát kỳ 11 cho 19 cộng tác viên với tổng mức chi 21 triệu 172 nghìn 500 đồng, đồng thời nghiệm thu 215 KOC và hoàn thành biên bản nghiệm thu Skincare Cùng Quin ngày 14 tháng 12 ạ.',
      },

      accounting: {
        badgeCount: 4,
        trendTitle: 'Tiến độ Xử lý Hồ sơ Thanh toán & Đối soát',
        trendDelta: '+100% đúng hạn',
        trendPositive: true,
        yUnit: ' Tr ₫',
        yLabels: ['25', '20', '15', '10', '5'],
        currentSeries: [8, 9, 12, 11, 14, 15, 16, 18, 19, 20, 21],
        prevSeries: [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17],
        streamsTitle: 'Danh mục Chứng từ Thanh toán CTCP SOLMIRA',
        streams: [
          { label: 'ĐNTT-003: Thù lao 19 CTV Kỳ 11 (0% VAT)', value: '21.172.500 ₫', pct: 62.4 },
          { label: 'Hợp đồng & BBNT Skincare Cùng Quin', value: 'HĐ 10/11 · BBNT 14/12', pct: 16.5 },
          { label: 'Giải thưởng CTV Tháng 11 (Kèm bảng kê)', value: 'Chờ duyệt chi', pct: 9.8 },
          { label: 'Chi phí Hoạt động Điểm trường BAV (HVNH)', value: 'Đã lưu chứng từ', pct: 6.8 },
          { label: 'ĐNTT Mua 5 Sim Lập Zalo Team Booking', value: 'Trình ngày 14/12', pct: 4.5 },
        ],
        gaugeCardTitle: 'Kiểm soát Chứng từ & Tính Hợp lệ Thanh toán',
        gaugeDelta: '↗ 100% hồ sơ trình chi ngày 14/12 có đủ Bảng kê & BBNT đính kèm',
        gauge1: {
          pct: 100,
          color: '#f97316',
          icon: '🧾',
          title: 'Đủ Bảng kê Tài khoản Nhận',
          sub: '19 / 19 tài khoản CTV đối chiếu khớp',
        },
        gauge2: {
          pct: 85.7,
          color: '#f59e0b',
          icon: '🏛️',
          title: 'Hoàn thiện Bộ Hồ sơ Pháp nhân',
          sub: 'CTCP SOLMIRA — Thương hiệu LOORAN',
        },
        heroLabel: 'Tổng Giá trị ĐNTT-003 Trình Duyệt Chi (14/12)',
        heroNumber: 21172500,
        heroSuffix: ' ₫',
        heroDelta: '3 bộ hồ sơ mới',
        funnelTitle: 'Phễu Kiểm soát Chứng từ Kế toán SOLMIRA',
        funnelDelta: '+15.0%',
        funnelStages: [
          { label: 'Đề xuất thanh toán tiếp nhận', count: '7 bộ hồ sơ', pct: 100, prevPct: 85, color: '#f97316' },
          { label: 'Đối chiếu BBNT & Bảng kê', count: '7 bộ hợp lệ', pct: 100, prevPct: 80, color: '#fb923c' },
          { label: 'Trình Ban Giám đốc phê duyệt', count: '3 bộ ngày 14/12', pct: 85.7, prevPct: 70, color: '#10b981' },
        ],
        breakdownTitle: 'Cơ cấu Hồ sơ Tài chính trên Drive',
        breakdown: [
          { label: 'ĐNTT-003 CTV Kỳ 11', value: '21,17 Tr ₫', barPct: 96, color: '#f97316' },
          { label: 'Bảng kê TK Ngân hàng CTV', value: '19 tài khoản', barPct: 88, color: '#fb923c' },
          { label: 'HĐ & BBNT Skincare Cùng Quin', value: 'Đủ 2 văn bản', barPct: 90, color: '#10b981' },
          { label: 'Giải thưởng CTV Tháng 11', value: 'Hạn 16/12', barPct: 68, color: '#f59e0b' },
          { label: 'ĐNTT 5 Sim Zalo & Điểm BAV', value: '2 bộ chứng từ', barPct: 62, color: '#64748b' },
        ],
        spokenSummary: 'Dạ anh Hiếu, Phòng Kế toán pháp nhân SOLMIRA hiện có 3 bộ hồ sơ trình mới ngày 14 tháng 12, trọng tâm là đề nghị thanh toán số 003 thù lao 19 cộng tác viên kỳ 11 tổng 21 triệu 172 nghìn 500 đồng đã kèm đầy đủ bảng kê tài khoản ngân hàng ạ.',
      },

      warehouse: {
        badgeCount: 2,
        trendTitle: 'Mức độ Sẵn sàng Bao bì, Vật tư & Mã vạch SKU',
        trendDelta: '+100% file in chốt',
        trendPositive: true,
        yUnit: ' mục',
        yLabels: ['25', '20', '15', '10', '5'],
        currentSeries: [10, 12, 13, 15, 16, 18, 19, 21, 22, 23, 24],
        prevSeries: [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18],
        streamsTitle: 'Danh mục Bao bì & Pháp lý Sản phẩm LOORAN',
        streams: [
          { label: 'Mặt nạ Soothing Mask (Hộp chốt · Túi chốt · BBC1/2)', value: '4 bản in gốc', pct: 32.0 },
          { label: 'Mặt nạ Radiance Mask BBC2 (Cập nhật 13/11)', value: 'Đã chốt file in', pct: 22.0 },
          { label: 'Brightening Toner BBC2 & Serum Mụn BBC1/2', value: '3 bộ bao bì', pct: 18.0 },
          { label: 'Túi Bóng Đóng gói Combo (Mix 5 · Mix 10 · Mix 20)', value: '3 quy cách túi', pct: 14.0 },
          { label: 'Hồ sơ Công bố (TPCB) & Kiểm nghiệm Sản phẩm', value: 'Đầy đủ pháp lý', pct: 9.0 },
          { label: 'Đăng ký Mã số Mã vạch (MSMV) & Phôi Pad', value: 'Chuẩn hóa SKU', pct: 5.0 },
        ],
        gaugeCardTitle: 'Tỷ lệ Chuẩn hóa Bao bì & Pháp lý Lưu hành',
        gaugeDelta: '↗ Sẵn sàng quy cách đóng gói phục vụ đơn CTV & chiến dịch cuối năm',
        gauge1: {
          pct: 100,
          color: '#f97316',
          icon: '📦',
          title: 'File Bao bì & Mã vạch MSMV',
          sub: 'Đủ hộp 10 gói & túi mix 5 / 10 / 20',
        },
        gauge2: {
          pct: 92.5,
          color: '#10b981',
          icon: '🛡️',
          title: 'Hồ sơ Công bố & Kiểm nghiệm',
          sub: 'Lưu trữ tập trung trên My Drive',
        },
        heroLabel: 'Danh mục Bao bì & Hồ sơ SKU Đồng bộ',
        heroNumber: 24,
        heroSuffix: ' hạng mục chuẩn',
        heroDelta: '+33.3%',
        funnelTitle: 'Chuỗi Kiểm soát Phôi → Bao bì → Đóng gói Xuất kho',
        funnelDelta: '+12.4%',
        funnelStages: [
          { label: 'Tiêu chí Phôi & Phiếu vật tư', count: '100% định mức', pct: 100, prevPct: 86, color: '#f97316' },
          { label: 'Duyệt File In BBC1 / BBC2', count: '4 dòng SP chính', pct: 95.0, prevPct: 80, color: '#fb923c' },
          { label: 'Sẵn sàng Quy cách Mix Combo', count: 'Mix 5 / 10 / 20', pct: 90.0, prevPct: 72, color: '#10b981' },
        ],
        breakdownTitle: 'Cơ cấu Hạng mục Kho vận & Sản xuất',
        breakdown: [
          { label: 'Soothing & Radiance Mask', value: 'Hộp + Túi chốt', barPct: 100, color: '#f97316' },
          { label: 'Toner & Serum Mụn BBC2', value: 'Đủ file bao bì', barPct: 94, color: '#fb923c' },
          { label: 'Túi đóng gói Mix 5/10/20', value: 'Hạn rà soát 16/12', barPct: 86, color: '#f59e0b' },
          { label: 'Công bố TPCB & Kiểm nghiệm', value: '100% hợp lệ', barPct: 100, color: '#10b981' },
          { label: 'Phiếu vật tư & Phôi Pad', value: 'Đang theo dõi', barPct: 78, color: '#64748b' },
        ],
        spokenSummary: 'Dạ anh Hiếu, Phòng Kho vận đã đồng bộ đủ 24 hạng mục bao bì gốc gồm Soothing Mask, Radiance Mask BBC2, Toner, Serum cùng quy cách túi đóng gói mix 5, 10, 20 và toàn bộ hồ sơ công bố, mã số mã vạch sản phẩm ạ.',
      },

      operations: {
        badgeCount: 2,
        trendTitle: 'Chỉ số Tuân thủ SLA & Tự động hóa Quy trình',
        trendDelta: '+28.0%',
        trendPositive: true,
        yUnit: '%',
        yLabels: ['100', '90', '80', '70', '60'],
        currentSeries: [74, 78, 80, 83, 85, 87, 89, 92, 93, 94, 95],
        prevSeries: [64, 66, 68, 70, 71, 73, 74, 76, 77, 78, 80],
        streamsTitle: 'Trụ cột Vận hành & Hệ thống Nội bộ',
        streams: [
          { label: 'SOP 5 Bước Content – Design (Feedback 1 chạm)', value: '95% đúng quy chế', pct: 95.0 },
          { label: 'Dự án LOORAN AI Auto Video Editor (G0 → G1)', value: 'PySide6 + FFmpeg', pct: 72.0 },
          { label: 'Lưu trữ Biên bản Họp Sản phẩm & MKT Plan', value: '12 biên bản chuẩn', pct: 88.0 },
          { label: 'Hồ sơ Phối hợp Đối tác Sản xuất Việt Hương', value: 'Ký kết 22/09/2026', pct: 100.0 },
          { label: 'Điều khiển Trợ lý Giọng nói Luna Đa thiết bị', value: '48kHz + HTTPS', pct: 100.0 },
        ],
        gaugeCardTitle: 'Tuân thủ SLA 3 Nguyên liệu & Giảm Vòng Sửa',
        gaugeDelta: '↘ Giảm 42% số lần sửa lặt vặt nhờ quy tắc Feedback 1 chạm (tối đa 2 vòng)',
        gauge1: {
          pct: 95.0,
          color: '#f97316',
          icon: '⚙️',
          title: 'Đạt Chuẩn SLA Đầu vào Brief',
          sub: 'Đủ Brief + Copy + Ảnh gốc mới tính hạn',
        },
        gauge2: {
          pct: 100,
          color: '#10b981',
          icon: '🌙',
          title: 'Hệ thống Luna & Điều khiển Máy',
          sub: 'Trực tuyến · Đồng bộ Lark & My Drive',
        },
        heroLabel: 'Tỷ lệ Vận hành Quy trình Liên Phòng Đạt SLA',
        heroNumber: 95,
        heroSuffix: '% chuẩn SLA',
        heroDelta: '+15.0%',
        funnelTitle: 'Lộ trình Triển khai LOORAN AI Auto Video Editor',
        funnelDelta: 'Mốc G1: 20/12',
        funnelStages: [
          { label: 'G0 · Kiến trúc & Bàn giao Core', count: 'Hoàn tất 100%', pct: 100, prevPct: 70, color: '#f97316' },
          { label: 'G1 · Golden Test KB3 & Sub Montserrat', count: 'Đang kiểm thử', pct: 72.0, prevPct: 45, color: '#fb923c' },
          { label: 'G2 · Kiểm soát Claim Library Tự động', count: 'Hạn 20/12/2026', pct: 54.0, prevPct: 30, color: '#10b981' },
        ],
        breakdownTitle: 'Hạng mục Quản trị Vận hành Trọng tâm',
        breakdown: [
          { label: 'SOP 5 Bước Content-Design', value: 'Đang áp dụng', barPct: 95, color: '#f97316' },
          { label: 'Biên bản họp SP & Marketing', value: '12 biên bản', barPct: 88, color: '#fb923c' },
          { label: 'AI Auto Video Editor (9:16)', value: 'Giai đoạn G0-G1', barPct: 72, color: '#f59e0b' },
          { label: 'Hồ sơ Đối tác Việt Hương', value: 'Đã lưu trữ', barPct: 100, color: '#10b981' },
          { label: 'Hướng dẫn Vận hành Lark', value: 'Video Onboarding', barPct: 90, color: '#64748b' },
        ],
        spokenSummary: 'Dạ anh Hiếu, Phòng Vận hành ghi nhận tỷ lệ tuân thủ quy trình 5 bước Content Design đạt 95 phần trăm nhờ quy tắc Feedback một chạm, đồng thời dự án phần mềm AI Auto Video Editor đang tiến tới mốc kiểm thử G1 ngày 20 tháng 12 ạ.',
      },

      hr: {
        badgeCount: 2,
        trendTitle: 'Hiệu suất Sàng lọc CV AI & Đào tạo Nội bộ',
        trendDelta: '+34.0%',
        trendPositive: true,
        yUnit: ' hồ sơ',
        yLabels: ['40', '30', '20', '10', '0'],
        currentSeries: [12, 15, 16, 19, 21, 22, 25, 28, 30, 33, 36],
        prevSeries: [9, 10, 11, 13, 14, 15, 17, 18, 20, 21, 23],
        streamsTitle: 'Trụ cột Quản trị Nhân sự & Đào tạo LOORAN',
        streams: [
          { label: 'Hệ thống AI Chấm điểm CV (Multi-Job Scoring)', value: 'Tự động hóa Sheet', pct: 96.0 },
          { label: 'Học liệu Đào tạo Sản phẩm Chuẩn Khoa học', value: '11 tài liệu gốc', pct: 91.7 },
          { label: 'Cơ cấu Định biên & MTCV Thiết kế / Media', value: 'Đã ban hành', pct: 100.0 },
          { label: 'Điều phối Phân công Bài mới trên Lark', value: `${ds.unassigned + ms.unassigned} bài cần giao`, pct: 68.0 },
          { label: 'Đánh giá Năng lực (Bang_cham_diem_Looran)', value: 'Định kỳ tháng', pct: 85.0 },
        ],
        gaugeCardTitle: 'Tự động hóa Tuyển dụng & Chuẩn hóa Đào tạo',
        gaugeDelta: '↗ Rút ngắn 65% thời gian lọc hồ sơ ứng viên Thiết kế & Media bằng AI',
        gauge1: {
          pct: 96.0,
          color: '#f97316',
          icon: '🤖',
          title: 'Sàng lọc & Chấm điểm CV bằng AI',
          sub: 'HR_MULTI_JOB_CV_SCORING trực tuyến',
        },
        gauge2: {
          pct: 91.7,
          color: '#10b981',
          icon: '🎓',
          title: 'Hoàn thiện Kho Tài liệu Đào tạo',
          sub: '11 học liệu sản phẩm & Onboarding Lark',
        },
        heroLabel: 'Tài liệu Đào tạo & Khung Năng lực Đã Chuẩn hóa',
        heroNumber: 11,
        heroSuffix: ' bộ học liệu',
        heroDelta: '+100% số hóa',
        funnelTitle: 'Phễu Tuyển dụng & Hội nhập Nhân sự Mới',
        funnelDelta: '+24.0%',
        funnelStages: [
          { label: 'CV Ứng viên Thu thập & Chấm AI', count: '100% qua AI Scoring', pct: 100, prevPct: 75, color: '#f97316' },
          { label: 'Đạt Ngưỡng Chuyên môn & Test', count: 'Ứng viên Thiết kế/Media', pct: 58.0, prevPct: 46, color: '#fb923c' },
          { label: 'Onboarding Sản phẩm & Lark', count: 'Thành Ánh · Hương Ly · Hiếu', pct: 42.0, prevPct: 32, color: '#10b981' },
        ],
        breakdownTitle: 'Hạng mục Trọng tâm Phòng Nhân sự',
        breakdown: [
          { label: 'HR Multi-Job CV Scoring', value: 'Đang vận hành', barPct: 96, color: '#f97316' },
          { label: 'Kho Đào tạo Sản phẩm', value: '11 tài liệu', barPct: 92, color: '#fb923c' },
          { label: 'MTCV & Cơ cấu Thiết kế', value: 'Đã chuẩn hóa', barPct: 100, color: '#10b981' },
          { label: 'Rà soát bài chưa giao Lark', value: `${ds.unassigned + ms.unassigned} đầu việc`, barPct: 64, color: '#f59e0b' },
          { label: 'Bảng chấm điểm Nhân sự', value: 'Theo dõi KPI', barPct: 84, color: '#64748b' },
        ],
        spokenSummary: `Dạ anh Hiếu, Phòng Nhân sự đã vận hành tự động hệ thống AI chấm điểm CV đa vị trí cùng 11 bộ tài liệu đào tạo sản phẩm, hiện đang phối hợp cùng các trưởng nhóm phân công ${ds.unassigned + ms.unassigned} bài mới trên Lark ạ.`,
      },
    };

    const chosen = presets[teamId] || presets.all;
    const scaledCurrent = scaleSeries(chosen.currentSeries, pOpt.factor);
    const scaledPrev = scaleSeries(chosen.prevSeries, pOpt.factor);

    // Gather deadlines & drive files for drill-down tabs
    let deadlines = [];
    let driveFiles = [];
    let highlights = [];

    if (teamId === 'design') {
      const items = (appState?.larkReports?.design?.urgentDeadlines || []).slice(0, 12);
      deadlines = items.map((i) => ({
        code: i.id,
        title: i.title,
        assignee: i.assignee,
        deadline: i.deadline || 'Chưa gắn hạn',
        label: i.deadlineLabel,
        state: i.deadlineState || 'upcoming',
        url: i.acceptanceUrl || appState?.larkReports?.design?.larkUrl || '',
      }));
      driveFiles = driveMap?.designExtra?.folders || [];
      highlights = [
        `Tổng ${ds.total} ấn phẩm Lark: đã hoàn thành ${ds.completed} bài (${ds.completionRate}%), còn ${ds.incomplete} bài đang thực hiện.`,
        'Ấn phẩm mới DS343 ("LÁ BÀI +4 DUY NHẤT") đã đẩy đủ file PSD và JPG lên Google Drive ngày 14/12/2026.',
        'Áp dụng nghiêm ngặt 5 quy tắc khóa nguyên bản LOORAN và phiếu tự kiểm QA 5 mục trước khi bàn giao.',
      ];
    } else if (teamId === 'media') {
      const items = (appState?.larkReports?.media?.urgentDeadlines || []).slice(0, 12);
      deadlines = items.map((i) => ({
        code: i.id,
        title: i.title,
        assignee: i.assignee,
        deadline: i.deadline || 'Chưa gắn hạn',
        label: `${i.status} · ${i.deadlineLabel}`,
        state: i.deadlineState || 'upcoming',
        url: i.acceptanceUrl || i.kbUrl || appState?.larkReports?.media?.larkUrl || '',
      }));
      driveFiles = driveMap?.mediaExtra?.folders || [];
      highlights = [
        `Tổng ${ms.total} video trên Lark: đã hoàn thành ${ms.completed} bài (${ms.completionRate}%), tỷ lệ cao nhất toàn khối.`,
        'Video MD1445 ("CHUYẾN BAY DA LÊN MÂY.mp4") và bộ video chiến dịch 12.12 đã đồng bộ lên Drive ngày 14/12/2026.',
        'Chuẩn hóa thời lượng video Ads xuống 15–18 giây để giữ chân người xem tốt nhất.',
      ];
    } else if (teamId === 'all') {
      for (const k of ['marketing', 'sales', 'accounting', 'warehouse', 'operations', 'hr']) {
        const d = driveMap[k];
        if (d?.deadlines) deadlines.push(...d.deadlines.slice(0, 2));
        if (d?.files) driveFiles.push(...d.files.slice(0, 2));
        if (d?.highlights?.[0]) highlights.push(d.highlights[0]);
      }
    } else {
      const d = driveMap[teamId] || {};
      deadlines = (d.deadlines || []).map((x) => ({
        code: x.code,
        title: x.title,
        assignee: x.assignee,
        deadline: x.deadline,
        label: x.deadlineLabel,
        state: x.deadlineState || 'upcoming',
        url: x.url,
      }));
      driveFiles = d.files || [];
      highlights = d.highlights || [];
    }

    return {
      ...chosen,
      periodLabel: pOpt.label,
      dates: pOpt.dates,
      currentSeries: scaledCurrent.slice(0, pOpt.dates.length),
      prevSeries: scaledPrev.slice(0, pOpt.dates.length),
      deadlines,
      driveFiles,
      highlights,
    };
  }

  function buildSmoothSvgPath(points) {
    if (!points.length) return '';
    if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
    let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i === 0 ? 0 : i - 1];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;
      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return d;
  }

  function renderDualLineSvg(dataset) {
    const W = 440;
    const H = 205;
    const padL = 42;
    const padR = 14;
    const padT = 18;
    const padB = 28;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const cur = dataset.currentSeries;
    const prev = dataset.prevSeries;
    const allVals = [...cur, ...prev];
    const maxV = Math.max(...allVals, 10) * 1.14;
    const minV = Math.min(0, ...allVals);

    const toCoords = (arr) =>
      arr.map((val, idx) => {
        const x = padL + (arr.length <= 1 ? plotW / 2 : (idx / (arr.length - 1)) * plotW);
        const norm = (val - minV) / (maxV - minV || 1);
        const y = padT + plotH - norm * plotH;
        return { x, y, val, date: dataset.dates[idx] || '' };
      });

    const curPts = toCoords(cur);
    const prevPts = toCoords(prev);
    const curPath = buildSmoothSvgPath(curPts);
    const prevPath = buildSmoothSvgPath(prevPts);
    const areaPath = `${curPath} L ${curPts[curPts.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${curPts[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

    const activeIdx = Math.min(Math.max(0, dashState.hoverPointIdx), curPts.length - 1);
    const activeCur = curPts[activeIdx];
    const activePrev = prevPts[activeIdx] || { val: 0, y: activeCur.y };

    const gridLines = [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const y = padT + t * plotH;
      const val = Math.round(maxV - t * (maxV - minV));
      return `
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="rgba(148,163,184,0.16)" stroke-dasharray="3 3" />
        <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="exec-axis-lbl">${val}</text>
      `;
    });

    const xTickIndices = curPts.length <= 7
      ? curPts.map((_, i) => i)
      : [0, 2, 4, 7, curPts.length - 1];

    const xLabels = xTickIndices.map((i) => {
      const pt = curPts[i];
      if (!pt) return '';
      return `<text x="${pt.x.toFixed(1)}" y="${H - 6}" text-anchor="middle" class="exec-axis-lbl">${esc(pt.date)}</text>`;
    });

    const tooltipX = Math.min(Math.max(activeCur.x - 58, padL + 4), W - 126);
    const tooltipY = Math.max(8, Math.min(activeCur.y - 58, padT + plotH - 64));

    const hitRects = curPts
      .map((pt, idx) => {
        const stepW = plotW / Math.max(1, curPts.length - 1);
        const rx = Math.max(padL, pt.x - stepW / 2);
        return `<rect x="${rx.toFixed(1)}" y="${padT}" width="${stepW.toFixed(1)}" height="${plotH}" fill="transparent" class="exec-chart-hit" data-pt-idx="${idx}" />`;
      })
      .join('');

    return `
      <svg viewBox="0 0 ${W} ${H}" class="exec-line-svg" role="img" aria-label="${esc(dataset.trendTitle)}">
        <defs>
          <linearGradient id="lunaAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#f97316" stop-opacity="0.25" />
            <stop offset="100%" stop-color="#f97316" stop-opacity="0.0" />
          </linearGradient>
          <linearGradient id="lunaColHighlight" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fff2e6" stop-opacity="0.92" />
            <stop offset="100%" stop-color="#fff2e6" stop-opacity="0.22" />
          </linearGradient>
        </defs>

        ${gridLines.join('')}

        <!-- Active Hover Highlight Column -->
        <rect x="${(activeCur.x - 13).toFixed(1)}" y="${padT}" width="26" height="${plotH}" rx="8" fill="url(#lunaColHighlight)" />
        <line x1="${activeCur.x.toFixed(1)}" y1="${padT}" x2="${activeCur.x.toFixed(1)}" y2="${padT + plotH}" stroke="rgba(249,115,22,0.35)" stroke-dasharray="3 3" />

        <path d="${areaPath}" fill="url(#lunaAreaGrad)" class="exec-area-fade" />

        ${
          dashState.compareTrend
            ? `<path d="${prevPath}" fill="none" stroke="#cbd5e1" stroke-width="2.1" stroke-linecap="round" class="exec-line-prev" />`
            : ''
        }

        <path d="${curPath}" fill="none" stroke="#f97316" stroke-width="2.8" stroke-linecap="round" class="exec-line-main" />

        ${
          dashState.compareTrend
            ? `<circle cx="${activeCur.x.toFixed(1)}" cy="${activePrev.y.toFixed(1)}" r="4.2" fill="#ffffff" stroke="#94a3b8" stroke-width="2.2" />`
            : ''
        }
        <circle cx="${activeCur.x.toFixed(1)}" cy="${activeCur.y.toFixed(1)}" r="5.2" fill="#ffffff" stroke="#f97316" stroke-width="3" />

        <!-- Floating Dark Tooltip (Matches Mockup!) -->
        <g transform="translate(${tooltipX.toFixed(1)}, ${tooltipY.toFixed(1)})" class="exec-svg-tooltip">
          <rect x="0" y="0" width="118" height="${dashState.compareTrend ? 52 : 38}" rx="10" fill="#1e2433" opacity="0.94" />
          <text x="59" y="15" text-anchor="middle" fill="#cbd5e1" font-size="9.5" font-weight="600">Ngày ${esc(activeCur.date)}</text>
          <text x="59" y="29" text-anchor="middle" fill="#ffffff" font-size="10.5" font-weight="800">Kỳ này: ${activeCur.val}${esc(dataset.yUnit)}</text>
          ${
            dashState.compareTrend
              ? `<text x="59" y="43" text-anchor="middle" fill="#fdba74" font-size="9.8" font-weight="600">Kỳ trước: ${activePrev.val}${esc(dataset.yUnit)}</text>`
              : ''
          }
        </g>

        ${xLabels.join('')}
        ${hitRects}
      </svg>
    `;
  }

  function renderDonutGauge(g) {
    const r = 30;
    const c = 2 * Math.PI * r;
    const clamped = Math.max(0, Math.min(100, Number(g.pct) || 0));
    const offset = c - (clamped / 100) * c;
    return `
      <div class="exec-gauge-item">
        <div class="exec-gauge-ring-wrap">
          <svg viewBox="0 0 76 76" class="exec-gauge-svg">
            <circle cx="38" cy="38" r="${r}" fill="none" stroke="#f1f5f9" stroke-width="6.5" />
            <circle
              cx="38"
              cy="38"
              r="${r}"
              fill="none"
              stroke="${esc(g.color)}"
              stroke-width="6.5"
              stroke-linecap="round"
              stroke-dasharray="${c.toFixed(1)}"
              stroke-dashoffset="${offset.toFixed(1)}"
              transform="rotate(-90 38 38)"
              class="exec-donut-arc"
            />
          </svg>
          <span class="exec-gauge-center" style="background:${g.color === '#10b981' ? '#ecfdf5' : '#fff2e6'};color:${esc(g.color)};">${esc(g.icon)}</span>
        </div>
        <div class="exec-gauge-meta">
          <strong class="exec-gauge-pct" style="color:${esc(g.color)};">${clamped}%</strong>
          <span class="exec-gauge-title">${esc(g.title)}</span>
          <small class="exec-gauge-sub">${esc(g.sub)}</small>
        </div>
      </div>
    `;
  }

  function formatHeroValue(num, suffix) {
    const formatted = Number(num || 0).toLocaleString('vi-VN');
    return `${formatted}${suffix || ''}`;
  }

  function renderMainBentoView(dataset) {
    const q = dashState.searchQuery.trim().toLowerCase();
    const filteredStreams = q
      ? dataset.streams.filter((s) => s.label.toLowerCase().includes(q) || s.value.toLowerCase().includes(q))
      : dataset.streams;
    const streamsToRender = filteredStreams.length ? filteredStreams : dataset.streams;

    const filteredBreakdown = q
      ? dataset.breakdown.filter((b) => b.label.toLowerCase().includes(q) || b.value.toLowerCase().includes(q))
      : dataset.breakdown;
    const breakdownToRender = filteredBreakdown.length ? filteredBreakdown : dataset.breakdown;

    return `
      <div class="exec-bento-grid">
        <!-- CARD 1: Top-Left Wide Card (Interactive Dual-Line Chart + Horizontal Progress Streams) -->
        <article class="exec-card exec-card-wide" style="--stagger:0">
          <div class="exec-wide-split">
            <div class="exec-trend-col">
              <div class="exec-card-head">
                <div class="exec-title-group">
                  <h3>${esc(dataset.trendTitle)}</h3>
                  <span class="exec-growth-pill">↗ ${esc(dataset.trendDelta)}</span>
                </div>
              </div>
              <div class="exec-legend-toolbar">
                <div class="exec-legend-dots">
                  <span class="exec-leg-item"><i style="background:#f97316"></i> Kỳ hiện tại</span>
                  <span class="exec-leg-item"><i style="background:#cbd5e1"></i> Kỳ trước</span>
                </div>
                <label class="exec-switch-wrap" title="Bật/tắt đường so sánh kỳ trước">
                  <span>So sánh kỳ trước</span>
                  <button type="button" class="exec-toggle ${dashState.compareTrend ? 'on' : ''}" id="execToggleTrend" aria-pressed="${dashState.compareTrend}">
                    <span class="exec-toggle-knob"></span>
                  </button>
                </label>
              </div>
              <div class="exec-chart-wrap" id="execLineChartWrap">
                ${renderDualLineSvg(dataset)}
              </div>
            </div>

            <div class="exec-streams-col">
              <div class="exec-card-head">
                <h4>${esc(dataset.streamsTitle)}</h4>
                <button type="button" class="exec-link-btn" data-go-tab="insights">Chi tiết ›</button>
              </div>
              <div class="exec-stream-list">
                ${streamsToRender
                  .map(
                    (s) => `
                  <div class="exec-stream-row">
                    <div class="exec-stream-top">
                      <span class="exec-stream-lbl" title="${esc(s.label)}">${esc(s.label)}</span>
                      <strong class="exec-stream-val">${esc(s.value)}</strong>
                      <span class="exec-stream-pct">${s.pct}%</span>
                    </div>
                    <div class="exec-stream-track">
                      <div class="exec-stream-fill" style="--target-w:${Math.min(100, s.pct)}%"></div>
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>
          </div>
        </article>

        <!-- RIGHT COLUMN STACK: Card 2 (Dual Donut Gauges) + Card 3 (Total Hero KPI) -->
        <div class="exec-right-stack">
          <article class="exec-card exec-card-gauges" style="--stagger:1">
            <div class="exec-card-head">
              <h3>${esc(dataset.gaugeCardTitle)}</h3>
              <span class="exec-info-chip" title="Đồng bộ trực tiếp từ Lark & Google Drive LOORAN">i</span>
            </div>
            <p class="exec-delta-note">${esc(dataset.gaugeDelta)}</p>
            <div class="exec-gauges-stack">
              ${renderDonutGauge(dataset.gauge1)}
              ${renderDonutGauge(dataset.gauge2)}
            </div>
          </article>

          <article class="exec-card exec-card-hero-kpi" style="--stagger:2">
            <span class="exec-hero-kpi-lbl">${esc(dataset.heroLabel)}</span>
            <div class="exec-hero-kpi-row">
              <strong class="exec-hero-kpi-num" data-count-target="${dataset.heroNumber}" data-count-suffix="${esc(dataset.heroSuffix)}">
                ${esc(formatHeroValue(dataset.heroNumber, dataset.heroSuffix))}
              </strong>
              <span class="exec-growth-pill">↗ ${esc(dataset.heroDelta)}</span>
            </div>
          </article>
        </div>

        <!-- CARD 4: Bottom-Left Funnel Card (Grouped Vertical Bars + Comparison Toggle + Stage List) -->
        <article class="exec-card exec-card-funnel" style="--stagger:3">
          <div class="exec-card-head">
            <div class="exec-title-group">
              <h3>${esc(dataset.funnelTitle)}</h3>
              <span class="exec-info-chip">i</span>
              <span class="exec-growth-pill">↗ ${esc(dataset.funnelDelta)}</span>
            </div>
            <button type="button" class="exec-link-btn" data-go-tab="deadlines">Chi tiết ›</button>
          </div>

          <div class="exec-funnel-body">
            <div class="exec-vbar-stage">
              <div class="exec-vbar-yaxis">
                <span>100%</span>
                <span>75%</span>
                <span>50%</span>
                <span>25%</span>
                <span>0%</span>
              </div>
              <div class="exec-vbar-plot">
                ${dataset.funnelStages
                  .map(
                    (st) => `
                  <div class="exec-vbar-group">
                    <div class="exec-vbar-pair">
                      <div class="exec-vbar main" style="--bar-h:${st.pct}%;background:${esc(st.color)}" title="${esc(st.label)}: ${esc(st.count)}"></div>
                      ${
                        dashState.compareFunnel
                          ? `<div class="exec-vbar prev" style="--bar-h:${st.prevPct}%" title="Kỳ trước: ${st.prevPct}%"></div>`
                          : ''
                      }
                    </div>
                    <span class="exec-vbar-xlbl">${esc(st.label)}</span>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>

            <div class="exec-funnel-meta">
              <label class="exec-switch-wrap" style="justify-content:space-between;width:100%;margin-bottom:6px;">
                <span>So sánh kỳ trước</span>
                <button type="button" class="exec-toggle ${dashState.compareFunnel ? 'on' : ''}" id="execToggleFunnel" aria-pressed="${dashState.compareFunnel}">
                  <span class="exec-toggle-knob"></span>
                </button>
              </label>
              <div class="exec-funnel-rows">
                ${dataset.funnelStages
                  .map(
                    (st) => `
                  <div class="exec-funnel-row">
                    <span class="exec-dot-lbl"><i style="background:${esc(st.color)}"></i> ${esc(st.label)}</span>
                    <strong>${esc(st.count)}</strong>
                    <span class="exec-pct-muted">${st.pct}%</span>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>
          </div>
        </article>

        <!-- CARD 5: Bottom-Right Breakdown Card (5 Capsule Pillars + 5-Row Legend) -->
        <article class="exec-card exec-card-breakdown" style="--stagger:4">
          <div class="exec-card-head">
            <h3>${esc(dataset.breakdownTitle)}</h3>
            <button type="button" class="exec-link-btn" data-go-tab="members">Chi tiết ›</button>
          </div>
          <div class="exec-breakdown-body">
            <div class="exec-mini-pillars-wrap">
              <div class="exec-vbar-yaxis">
                <span>100%</span>
                <span>75%</span>
                <span>50%</span>
                <span>25%</span>
                <span>0%</span>
              </div>
              <div class="exec-mini-pillars">
                ${breakdownToRender
                  .map(
                    (b) => `
                  <div class="exec-capsule-track" title="${esc(b.label)}: ${esc(b.value)}">
                    <div class="exec-capsule-bar" style="--bar-h:${b.barPct}%;background:${esc(b.color)}"></div>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>
            <div class="exec-breakdown-legend">
              ${breakdownToRender
                .map(
                  (b) => `
                <div class="exec-bd-row">
                  <span class="exec-dot-lbl" title="${esc(b.label)}"><i style="background:${esc(b.color)}"></i> ${esc(b.label)}</span>
                  <strong>${esc(b.value)}</strong>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        </article>
      </div>
    `;
  }

  function renderSubTabView(dataset) {
    const q = dashState.searchQuery.trim().toLowerCase();

    if (dashState.tab === 'deadlines') {
      const list = q
        ? dataset.deadlines.filter(
            (d) =>
              d.title.toLowerCase().includes(q) ||
              d.code.toLowerCase().includes(q) ||
              d.assignee.toLowerCase().includes(q)
          )
        : dataset.deadlines;
      return `
        <div class="exec-subview-card">
          <div class="exec-card-head" style="margin-bottom:12px;">
            <div>
              <h3>⏰ Danh sách Đầu việc &amp; Deadline Đang Theo dõi (${list.length})</h3>
              <p class="exec-delta-note" style="margin:2px 0 0;">Đồng bộ trực tiếp từ Sheet Content, Order nội bộ Luna &amp; Google My Drive LOORAN</p>
            </div>
            <button type="button" class="exec-pill-action" data-go-tab="dashboard">← Về Tổng quan Chỉ số</button>
          </div>
          <div class="exec-dl-list">
            ${
              list.length
                ? list
                    .map(
                      (item) => `
                <div class="exec-dl-row">
                  <span class="exec-code-badge">${esc(item.code)}</span>
                  <div class="exec-dl-info">
                    <strong>${esc(item.title)}</strong>
                    <small>👤 ${esc(item.assignee)} · 📅 Hạn: ${esc(item.deadline)} (${esc(item.label)})</small>
                  </div>
                  ${
                    item.url
                      ? `<a href="${esc(item.url)}" target="_blank" rel="noopener" class="exec-open-ext">Mở file ↗</a>`
                      : ''
                  }
                </div>
              `
                    )
                    .join('')
                : `<p class="exec-delta-note">Không có đầu việc nào khớp bộ lọc hiện tại.</p>`
            }
          </div>
        </div>
      `;
    }

    if (dashState.tab === 'members') {
      return `
        <div class="exec-subview-card">
          <div class="exec-card-head" style="margin-bottom:14px;">
            <div>
              <h3>👥 Bảng Phân bổ Hiệu suất Nhân sự &amp; Khối lượng Công việc</h3>
              <p class="exec-delta-note" style="margin:2px 0 0;">Đánh giá đóng góp thực tế theo dữ liệu nghiệm thu tháng 12/2026</p>
            </div>
            <button type="button" class="exec-pill-action" data-go-tab="dashboard">← Về Tổng quan Chỉ số</button>
          </div>
          <div class="exec-member-grid">
            ${dataset.breakdown
              .map(
                (b) => `
              <div class="exec-member-card">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                  <strong style="font-size:0.9rem;color:#1e293b;">${esc(b.label)}</strong>
                  <span class="exec-growth-pill">${esc(b.value)}</span>
                </div>
                <div class="exec-stream-track" style="height:8px;">
                  <div class="exec-stream-fill" style="--target-w:${b.barPct}%;background:${esc(b.color)}"></div>
                </div>
                <small style="display:block;margin-top:6px;color:#64748b;font-size:0.75rem;">Chỉ số hiệu suất quy đổi: ${b.barPct}%</small>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      `;
    }

    if (dashState.tab === 'drive') {
      return `
        <div class="exec-subview-card">
          <div class="exec-card-head" style="margin-bottom:14px;">
            <div>
              <h3>📁 Kho Tài liệu &amp; Ấn phẩm Đồng bộ Google My Drive</h3>
              <p class="exec-delta-note" style="margin:2px 0 0;">Tài khoản marketing.looranjsc@gmail.com · Bấm để mở trực tiếp trên Drive</p>
            </div>
            <button type="button" class="exec-pill-action" data-go-tab="dashboard">← Về Tổng quan Chỉ số</button>
          </div>
          <div class="exec-dl-list">
            ${dataset.driveFiles
              .map(
                (f) => `
              <div class="exec-dl-row">
                <span class="exec-code-badge">DRIVE</span>
                <div class="exec-dl-info">
                  <strong>${esc(f.title)}</strong>
                  <small>${esc(f.tag || 'Tài liệu đồng bộ')}</small>
                </div>
                <a href="${esc(f.url)}" target="_blank" rel="noopener" class="exec-open-ext">Mở Drive ↗</a>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      `;
    }

    // 'insights'
    return `
      <div class="exec-subview-card">
        <div class="exec-card-head" style="margin-bottom:14px;">
          <div>
            <h3>📑 Nhận định Chiến lược &amp; Đề xuất Hành động từ Luna AI</h3>
            <p class="exec-delta-note" style="margin:2px 0 0;">Tổng hợp tự động từ số liệu vận hành thực tế của ${esc(TEAM_META[dashState.team]?.name || 'LOORAN')}</p>
          </div>
          <div style="display:flex;gap:8px;">
            <button type="button" class="exec-pill-action primary" id="execSpeakSummaryBtn">🔊 Luna đọc báo cáo</button>
            <button type="button" class="exec-pill-action" data-go-tab="dashboard">← Về Tổng quan Chỉ số</button>
          </div>
        </div>
        <div class="exec-insights-list">
          <div class="exec-insight-box highlight">
            <strong>🎙️ Tóm tắt Điều hành cho anh Hiếu:</strong>
            <p>${esc(dataset.spokenSummary)}</p>
          </div>
          ${dataset.highlights
            .map(
              (h, idx) => `
            <div class="exec-insight-box">
              <strong>Điểm nhấn #${idx + 1}</strong>
              <p>${esc(h)}</p>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `;
  }

  function renderTikTokChannelStudio() {
    const tk = TIKTOK_CHANNEL_DATA;
    const q = dashState.searchQuery.trim().toLowerCase();
    const activeTab = dashState.tiktokTab || 'overview';

    // TAB 2: 24-Hour Follower Online Activity (Slide 6) + 7-Day Daily Table (Slide 3)
    if (activeTab === 'hourly') {
      const maxHour = Math.max(...tk.hourlyFollowers.map((x) => x.v), 100);
      return `
        <div class="tk-view-stack">
          <article class="exec-card" style="--stagger:0">
            <div class="exec-card-head">
              <div>
                <h3>⏰ Follower Hoạt động Theo Giờ (0h – 23h · Ngày đầy đủ gần nhất 16/12/2026)</h3>
                <p class="exec-delta-note" style="margin:2px 0 0;">Follower online đông nhất <strong>19h–21h (đỉnh 20h: 606 người · 21h: 604 người)</strong>, trong khi kênh vẫn đăng chủ yếu lúc <strong>11h00</strong> và <strong>18h30</strong></p>
              </div>
              <div class="tk-legend-pills">
                <span class="tk-leg-pill peak"><i></i> Đỉnh 20h (606 người) &amp; 21h (604)</span>
                <span class="tk-leg-pill post"><i></i> Giờ đang đăng (11h00 &amp; 18h30)</span>
                <span class="tk-leg-pill golden"><i></i> Vùng vàng 19h–21h</span>
              </div>
            </div>

            <div class="tk-hourly-chart">
              ${tk.hourlyFollowers
                .map((item) => {
                  const hPct = Math.max(8, Number(((item.v / maxHour) * 100).toFixed(1)));
                  const cls = item.tag ? `tk-hbar ${item.tag}` : 'tk-hbar';
                  return `
                    <div class="tk-hbar-col" title="${esc(item.h)}: ${item.v} follower online${item.note ? ' · ' + esc(item.note) : ''}">
                      <span class="tk-hbar-val">${item.v}</span>
                      <div class="tk-hbar-track">
                        <div class="${cls}" style="--bar-h:${hPct}%"></div>
                      </div>
                      <span class="tk-hbar-lbl">${esc(item.h)}</span>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </article>

          <article class="exec-card" style="--stagger:1">
            <div class="exec-card-head">
              <div>
                <h3>📅 Diễn biến Toàn Kênh Theo Ngày (7 Ngày qua: 10/12 – 16/12/2026)</h3>
                <p class="exec-delta-note" style="margin:2px 0 0;">2 đợt sóng lớn <strong>11–12/12 (282K view · +44 Flw)</strong> và <strong>14–16/12 (242,8K view · 82 chia sẻ · 499 tim)</strong>; lũy kế 28 ngày qua đạt <strong>557,7K view · +163 Flw</strong></p>
              </div>
              <span class="exec-growth-pill">7 ngày: 545,1K view · 330,3K người xem · +71 Flw</span>
            </div>
            <div class="tk-table-wrap">
              <table class="tk-table">
                <thead>
                  <tr>
                    <th>Ngày</th>
                    <th class="num">Lượt xem</th>
                    <th class="num">Xem hồ sơ</th>
                    <th class="num">Ghé hồ sơ</th>
                    <th class="num">Thích</th>
                    <th class="num">Chia sẻ</th>
                    <th class="num">Follow ròng</th>
                    <th class="num">Follower</th>
                    <th class="num">Người xem</th>
                  </tr>
                </thead>
                <tbody>
                  ${tk.dailyRows
                    .map(
                      (r) => `
                    <tr class="${r.isTotal ? 'row-total' : r.isAds ? 'row-ads' : r.isMuted ? 'row-muted' : ''}">
                      <td><strong>${esc(r.date)}</strong> ${r.isAds ? '<span class="tk-mini-tag">Ads</span>' : ''}</td>
                      <td class="num"><strong>${esc(r.views)}</strong></td>
                      <td class="num">${esc(r.profileViews)}</td>
                      <td class="num">${esc(r.visitRate)}</td>
                      <td class="num">${esc(r.likes)}</td>
                      <td class="num">${esc(r.shares)}</td>
                      <td class="num"><span class="tk-pos">${esc(r.netFollow)}</span></td>
                      <td class="num">${esc(r.followers)}</td>
                      <td class="num">${esc(r.viewers)}</td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          </article>
        </div>
      `;
    }

    // TAB 3: 15 Videos Published This Week (5 Ads + 10 Organic + Benchmark Slide 7, 8, 9)
    if (activeTab === 'videos') {
      const filter = dashState.tiktokVideoFilter || 'all';
      const combined = [
        ...tk.adsVideos.map((v) => ({ ...v, kind: 'ads' })),
        ...tk.organicVideos.map((v) => ({ ...v, kind: 'organic' })),
      ].filter((v) => {
        if (filter === 'ads' && v.kind !== 'ads') return false;
        if (filter === 'organic' && v.kind !== 'organic') return false;
        if (q && !v.title.toLowerCase().includes(q) && !v.id.includes(q)) return false;
        return true;
      });

      return `
        <div class="tk-view-stack">
          <article class="exec-card" style="--stagger:0">
            <div class="exec-card-head">
              <h3>⚖️ Đối chiếu Hiệu suất TikTok Studio: 7 Ngày Qua vs 28 Ngày Qua &amp; Nhịp Tự Nhiên</h3>
              <span class="exec-growth-pill">Tổng kênh: 181 bài đăng · 3,2K lượt thích</span>
            </div>
            <div class="tk-table-wrap">
              <table class="tk-table compact">
                <thead>
                  <tr>
                    <th>Chỉ số đo lường</th>
                    <th class="num">🔥 7 Ngày Qua (10/12 – 16/12)</th>
                    <th class="num">📅 28 Ngày Qua (19/11 – 16/12)</th>
                    <th class="num">🌱 Ghi chú Nhịp Tự nhiên &amp; Toàn kênh</th>
                  </tr>
                </thead>
                <tbody>
                  ${tk.benchmarkRows
                    .map(
                      (b) => `
                    <tr>
                      <td><strong>${esc(b.metric)}</strong></td>
                      <td class="num"><strong style="color:#ea580c">${esc(b.orgThis)}</strong></td>
                      <td class="num">${esc(b.orgPrev)}</td>
                      <td class="num"><strong>${esc(b.adsThis)}</strong></td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          </article>

          <article class="exec-card" style="--stagger:1">
            <div class="exec-card-head">
              <div>
                <h3>🎬 Top Video Viral &amp; 15 Bài Đăng Mới Nhất Trên @looran.official (Tới 18/12 · 11h00)</h3>
                <p class="exec-delta-note" style="margin:2px 0 0;">Top View: <strong>Đón Giáng sinh (180K)</strong> · Top Tim/Flw: <strong>Da không đều màu (189 tim · +7 Flw)</strong> · Evergreen sống lại: <strong>Đắp mặt nạ sai cách (+27K view · +77 tim)</strong></p>
              </div>
              <div class="tk-filter-group">
                <button type="button" class="tk-filter-pill ${filter === 'all' ? 'active' : ''}" data-tk-vfilter="all">Tất cả (${tk.adsVideos.length + tk.organicVideos.length})</button>
                <button type="button" class="tk-filter-pill ${filter === 'ads' ? 'active' : ''}" data-tk-vfilter="ads">🔥 Top Viral &amp; Ads (${tk.adsVideos.length})</button>
                <button type="button" class="tk-filter-pill ${filter === 'organic' ? 'active' : ''}" data-tk-vfilter="organic">🌱 Bài mới 10–18/12 (${tk.organicVideos.length})</button>
              </div>
            </div>

            <div class="tk-table-wrap">
              <table class="tk-table">
                <thead>
                  <tr>
                    <th>Nhóm</th>
                    <th>Thời điểm đăng</th>
                    <th>Nội dung &amp; Hạng mục</th>
                    <th class="num">Dài</th>
                    <th class="num">Lượt xem</th>
                    <th class="num">Biến động 7d</th>
                    <th class="num">Người mới</th>
                    <th class="num">Thích</th>
                    <th class="num">Chi tiết / Nguồn</th>
                    <th class="num">Follow mới</th>
                  </tr>
                </thead>
                <tbody>
                  ${combined
                    .map(
                      (v) => `
                    <tr class="${v.best ? 'row-best' : v.kind === 'ads' ? 'row-ads-soft' : ''}">
                      <td>
                        <span class="tk-kind-badge ${v.kind}">${v.kind === 'ads' ? '🔥 Ads' : '🌱 Tự nhiên'}</span>
                      </td>
                      <td>${esc(v.posted)}</td>
                      <td>
                        <strong>${esc(v.title)}</strong>
                        <small style="display:block;color:#94a3b8;font-size:0.68rem;">ID: ${esc(v.id)}</small>
                      </td>
                      <td class="num">${esc(v.dur)}</td>
                      <td class="num"><strong>${Number(v.views).toLocaleString('vi-VN')}</strong></td>
                      <td class="num"><strong>${esc(v.avgWatch)}</strong></td>
                      <td class="num">${esc(v.fullPct)}</td>
                      <td class="num">${v.likes}</td>
                      <td class="num">
                        ${
                          v.kind === 'ads'
                            ? `💾 ${v.saves} lưu · <small>${esc(v.tag)}</small>`
                            : `FYP ${esc(v.forYou)} · 🔍 ${esc(v.search)}`
                        }
                      </td>
                      <td class="num">${v.follows ? `<span class="tk-pos">+${v.follows}</span>` : '0'}</td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          </article>
        </div>
      `;
    }

    // TAB 4: Ads Campaigns Breakdown (Live TikTok Business / Ads Manager)
    if (activeTab === 'ads') {
      const biz = tk.tiktokBusiness && tk.tiktokBusiness.syncedAt ? tk.tiktokBusiness : null;
      const bt = biz?.totals || {};
      const sumImpressions = tk.adsCampaigns.reduce((s, c) => s + (Number(c.impressions) || 0), 0);
      const sumSpend = tk.adsCampaigns.reduce((s, c) => s + (Number(c.spend) || 0), 0);
      const topCr = Array.isArray(biz?.topCreatives) ? biz.topCreatives : [];
      const bizHighlights = Array.isArray(biz?.highlights) ? biz.highlights : [];

      return `
        <div class="tk-view-stack">
          <div class="tk-kpi-row-3">
            <article class="exec-card" style="--stagger:0">
              <span class="exec-hero-kpi-lbl">${
                biz
                  ? `Tổng Chi tiêu TikTok Business (${esc(biz.periodLabel)})`
                  : 'Chi tiêu Ads Video Kênh nhà (5 chiến dịch)'
              }</span>
              <div class="exec-hero-kpi-row">
                <strong class="exec-hero-kpi-num" style="color:#ea580c">${esc(bt.totalSpend || tk.adsTotals.houseSpend)}</strong>
                <span class="exec-growth-pill">${esc(bt.todaySpend ? `Hôm nay: ${bt.todaySpend}` : `${tk.adsTotals.houseSharePct}`)}</span>
              </div>
              <small class="exec-gauge-sub">${
                biz
                  ? `${esc(biz.businessCenterName || 'SOLMIRA')} · TK ${esc(biz.accountName)} · Số dư: ${esc(bt.availableBalance || '0 ₫')} · ${esc(bt.activeAdGroups || 'Đang chạy')}`
                  : `Tổng TK NEW CHÍNH: ${esc(tk.adsTotals.totalAccountSpend)} (66% = ${esc(tk.adsTotals.kocSpend)} chạy 6 mẫu KOC)`
              }</small>
            </article>

            <article class="exec-card" style="--stagger:1">
              <span class="exec-hero-kpi-lbl">${
                biz ? 'Tổng Lượt Hiển thị &amp; CPM Trung bình' : 'Lượt hiển thị Ads → Lượt xem 11–12/12'
              }</span>
              <div class="exec-hero-kpi-row">
                <strong class="exec-hero-kpi-num">${esc(bt.impressions || tk.adsTotals.impressions)}</strong>
                <span class="exec-growth-pill">${esc(bt.cpm ? `CPM ${bt.cpm}` : `→ ${tk.adsTotals.views1112}`)}</span>
              </div>
              <small class="exec-gauge-sub">${
                biz
                  ? `Xem 2s: ${esc(bt.videoViews2s || '—')} · Xem 6s: ${esc(bt.videoViews6s || '—')} · Xem 100%: ${esc(bt.videoViews100pct || '—')}`
                  : 'Kéo thêm +44 follow ròng trong 2 ngày cao điểm 11–12/12'
              }</small>
            </article>

            <article class="exec-card" style="--stagger:2">
              <span class="exec-hero-kpi-lbl">${
                biz && topCr.length ? 'Đỉnh Giữ chân Video Sáng tạo (VTR 6 giây)' : 'Chênh lệch Giữ chân Nội dung Ads'
              }</span>
              <div class="exec-hero-kpi-row">
                <strong class="exec-hero-kpi-num">${esc(topCr[0]?.vtr6s || '4,27s vs ~1,0s')}</strong>
                <span class="exec-growth-pill">${esc(bt.totalCampaignsCount || 'Gấp 4,3x')}</span>
              </div>
              <small class="exec-gauge-sub">${
                biz && topCr.length
                  ? `Top 1: ${esc(topCr[0].title)}${topCr[1] ? ` · Top 2: ${esc(topCr[1].vtr6s)}` : ''}`
                  : 'Bài vấn đề da ("Da không đều màu") giữ chân gấp 4,3x nhóm Teaser Tiếp cận'
              }</small>
            </article>
          </div>

          <article class="exec-card" style="--stagger:3">
            <div class="exec-card-head">
              <div>
                <h3>💰 Bảng Phân bổ Chiến dịch TikTok Business / Ads Manager</h3>
                <p class="exec-delta-note" style="margin:2px 0 0;">${
                  biz
                    ? `Đồng bộ trực tiếp từ Cốc Cốc (${esc(biz.accountName)} · ID ${esc(biz.accountId || '7701167826523996181')} · ${esc(biz.syncedAt)}): ${esc(biz.summary)}`
                    : '18 mẫu có chi tiêu trên tài khoản (12 mẫu "Nội dung của chính bạn" = 1.836.879 ₫ · 6 mẫu KOC = 3.613.482 ₫)'
                }</p>
              </div>
              <button
                type="button"
                id="execTikTokBizInlinePullBtn"
                class="exec-pill-action primary"
                style="white-space:nowrap;"
                ${dashState.isSyncingTikTok ? 'disabled' : ''}
              >
                ${dashState.isSyncingTikTok ? '⏳ Đang đồng bộ Cốc Cốc...' : '🔄 Đồng bộ trực tiếp từ Cốc Cốc'}
              </button>
            </div>
            <div class="tk-table-wrap">
              <table class="tk-table">
                <thead>
                  <tr>
                    <th>Tên chiến dịch</th>
                    <th>Ngân sách · CPM · Chi tiết phân phối</th>
                    <th class="num">Lượt hiển thị</th>
                    <th class="num">Chi tiêu (VNĐ)</th>
                    <th style="width:160px">Tỷ trọng chi tiêu</th>
                  </tr>
                </thead>
                <tbody>
                  ${tk.adsCampaigns
                    .map(
                      (c) => `
                    <tr>
                      <td><strong>${esc(c.name)}</strong></td>
                      <td>${esc(c.videos)}</td>
                      <td class="num">${Number(c.impressions).toLocaleString('vi-VN')}</td>
                      <td class="num"><strong>${Number(c.spend).toLocaleString('vi-VN')} ₫</strong></td>
                      <td>
                        <div style="display:flex;align-items:center;gap:8px;">
                          <div class="exec-stream-track" style="flex:1;height:6px;">
                            <div class="exec-stream-fill" style="--target-w:${c.pct}%"></div>
                          </div>
                          <span class="exec-stream-pct">${c.pct}%</span>
                        </div>
                      </td>
                    </tr>
                  `
                    )
                    .join('')}
                  <tr class="row-total">
                    <td><strong>${biz ? `Tổng tài khoản ${esc(biz.accountName)}` : 'Tổng cộng kênh nhà'}</strong></td>
                    <td><strong>${esc(bt.totalCampaignsCount || `${tk.adsCampaigns.length} chiến dịch`)}${bt.cpm ? ` · CPM TB: ${esc(bt.cpm)}` : ''}</strong></td>
                    <td class="num"><strong>${esc(bt.impressions || sumImpressions.toLocaleString('vi-VN'))}</strong></td>
                    <td class="num"><strong>${esc(bt.totalSpend || `${sumSpend.toLocaleString('vi-VN')} ₫`)}</strong></td>
                    <td><strong>100%${bt.clicks ? ` (${esc(bt.clicks)} click)` : ''}</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </article>

          ${
            biz && (topCr.length > 0 || bizHighlights.length > 0)
              ? `
          <div class="tk-mid-split">
            ${
              topCr.length > 0
                ? `
            <article class="exec-card" style="--stagger:4">
              <div class="exec-card-head">
                <h3>🎬 Top Nội dung Sáng tạo Quảng cáo (Tỷ lệ Xem 6 giây)</h3>
                <span class="exec-growth-pill">${topCr.length} mẫu dẫn đầu</span>
              </div>
              <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;">
                ${topCr
                  .slice(0, 6)
                  .map(
                    (cr, idx) => `
                  <div class="exec-stream-row">
                    <div class="exec-stream-top">
                      <span class="exec-stream-lbl"><strong>#${idx + 1}</strong> · ${esc(cr.title)}</span>
                      <strong class="exec-stream-val" style="color:#ea580c">${esc(cr.vtr6s)}</strong>
                    </div>
                    <div class="exec-stream-track">
                      <div class="exec-stream-fill" style="--target-w:${Math.min(100, (parseFloat(String(cr.vtr6s || '0').replace(',', '.')) || 15) * 2.1)}%"></div>
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </article>
            `
                : ''
            }
            ${
              bizHighlights.length > 0
                ? `
            <article class="exec-card" style="--stagger:5">
              <div class="exec-card-head">
                <h3>💡 Nhận định Điều hành TikTok Business (Luna AI)</h3>
                <span class="exec-growth-pill">Live Insights</span>
              </div>
              <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;">
                ${bizHighlights
                  .map(
                    (h, idx) => `
                  <div style="padding:10px 12px;border-radius:12px;background:#fff7ed;border:1px solid rgba(249,115,22,0.22);font-size:0.81rem;line-height:1.48;color:#334155;">
                    <strong style="color:#ea580c;">#${idx + 1}:</strong> ${esc(h)}
                  </div>
                `
                  )
                  .join('')}
              </div>
            </article>
            `
                : ''
            }
          </div>
          `
              : ''
          }
        </div>
      `;
    }

    // TAB 5: Action Roadmap for Next Week
    if (activeTab === 'roadmap') {
      return `
        <div class="tk-view-stack">
          <article class="exec-card" style="--stagger:0">
            <div class="exec-card-head">
              <div>
                <h3>🚀 Kế hoạch Hành động Tăng tốc Kênh @looran.official (Tuần 19–25/12/2026)</h3>
                <p class="exec-delta-note" style="margin:2px 0 0;">Đúc kết trực tiếp từ dữ liệu sống TikTok Studio ngày 18/12/2026 (545,1K view · 330,3K người xem · 1.447 follower)</p>
              </div>
              <button type="button" class="exec-pill-action primary" id="execSpeakSummaryBtn">🔊 Luna đọc tổng kết TikTok</button>
            </div>

            <div class="tk-roadmap-grid">
              ${tk.actionPlan
                .map(
                  (a) => `
                <div class="tk-roadmap-card">
                  <span class="tk-rm-step">${esc(a.step)}</span>
                  <strong>🎯 ${esc(a.target)}</strong>
                  <p>${esc(a.detail)}</p>
                </div>
              `
                )
                .join('')}
            </div>
          </article>
        </div>
      `;
    }

    // DEFAULT TAB 1 ('overview'): 4 Hero Numbers + Stacked Traffic Sources + Follower Profile + 3 Core Insights
    return `
      <div class="tk-view-stack">
        <!-- 4 Hero Numbers ("Tuần này trong 4 con số" - Slide 2) -->
        <div class="tk-kpi-grid-4">
          ${tk.kpis
            .map(
              (k, idx) => `
            <article class="exec-card tk-kpi-card" style="--stagger:${idx}">
              <div class="tk-kpi-top">
                <span class="tk-kpi-lbl">${esc(k.title)}</span>
                <span class="exec-growth-pill">${esc(k.delta)}</span>
              </div>
              <strong
                class="tk-kpi-big"
                ${k.num ? `data-count-target="${k.num}" data-count-prefix="${esc(k.prefix || '')}" data-count-suffix="${esc(k.suffix || '')}"` : ''}
              >
                ${k.rawVal ? esc(k.rawVal) : `${esc(k.prefix || '')}${Number(k.num).toLocaleString('vi-VN')}${esc(k.suffix || '')}`}
              </strong>
              <small class="tk-kpi-sub">${esc(k.sub)}</small>
            </article>
          `
            )
            .join('')}
        </div>

        <!-- Middle 2-Col Bento: 100% Stacked Traffic Sources (Slide 10) + Follower Demographics (Slide 5) -->
        <div class="tk-mid-split">
          <article class="exec-card" style="--stagger:2">
            <div class="exec-card-head">
              <div>
                <h3>🧭 Nguồn Lượt Xem &amp; Cơ Cấu Người Xem (TikTok Studio 18/12)</h3>
                <p class="exec-delta-note" style="margin:2px 0 0;">Đề xuất <strong>For You chiếm 94,3%</strong> toàn kênh (545,1K view) · <strong>90,6% là người xem mới (299,4K)</strong> · <strong>1.046 lượt ghé hồ sơ (+239,6%)</strong></p>
              </div>
              <button type="button" class="exec-link-btn" data-tk-tab="videos">Xem ${tk.adsVideos.length + tk.organicVideos.length} video ›</button>
            </div>

            <div class="tk-stacked-list">
              ${tk.trafficSources
                .map(
                  (row) => `
                <div class="tk-stacked-item">
                  <div class="tk-stacked-head">
                    <strong>${esc(row.group)}</strong>
                    <small>${esc(row.note)}</small>
                  </div>
                  <div class="tk-stacked-bar">
                    ${row.segments
                      .map(
                        (seg) => `
                      <div
                        class="tk-seg"
                        style="width:${seg.pct}%;background:${esc(seg.color)}"
                        title="${esc(seg.label)}: ${seg.pct}%"
                      ></div>
                    `
                      )
                      .join('')}
                  </div>
                  <div class="tk-stacked-legend">
                    ${row.segments
                      .map(
                        (seg) => `
                      <span><i style="background:${esc(seg.color)}"></i> ${esc(seg.label)} <strong>${seg.pct}%</strong></span>
                    `
                      )
                      .join('')}
                  </div>
                </div>
              `
                )
                .join('')}
            </div>
          </article>

          <article class="exec-card" style="--stagger:3">
            <div class="exec-card-head">
              <h3>👥 Chân dung 1.447 Follower (Kênh: 1,5K · @looran.official)</h3>
              <span class="exec-growth-pill">${tk.demographics.activeDailyPct}% online mỗi ngày</span>
            </div>
            <p class="exec-delta-note">${esc(tk.demographics.activeDailyText)} · Đỉnh 20h tối: <strong>606 người</strong> (21h: 604)</p>

            <div class="tk-demo-block">
              <div class="tk-demo-label">Giới tính Follower (Nữ 60% · Nam 39% · Khác 1% | Người xem: Nữ 65%)</div>
              <div class="tk-stacked-bar" style="height:10px;">
                ${tk.demographics.gender
                  .map((g) => `<div class="tk-seg" style="width:${g.pct}%;background:${esc(g.color)}"></div>`)
                  .join('')}
              </div>
            </div>

            <div class="tk-demo-cols">
              <div>
                <div class="tk-demo-label">Độ tuổi cốt lõi</div>
                ${tk.demographics.age
                  .map(
                    (a) => `
                  <div class="exec-stream-row" style="margin-bottom:6px;">
                    <div class="exec-stream-top">
                      <span class="exec-stream-lbl">${esc(a.label)}</span>
                      <strong class="exec-stream-val">${a.pct}%</strong>
                    </div>
                    <div class="exec-stream-track"><div class="exec-stream-fill" style="--target-w:${a.pct}%"></div></div>
                  </div>
                `
                  )
                  .join('')}
              </div>
              <div>
                <div class="tk-demo-label">Tỉnh / Thành phố</div>
                ${tk.demographics.cities
                  .map(
                    (c) => `
                  <div class="exec-stream-row" style="margin-bottom:6px;">
                    <div class="exec-stream-top">
                      <span class="exec-stream-lbl">${esc(c.label)}</span>
                      <strong class="exec-stream-val">${c.pct}%</strong>
                    </div>
                    <div class="exec-stream-track"><div class="exec-stream-fill" style="--target-w:${Math.min(100, c.pct * 2.4)}%"></div></div>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>
          </article>
        </div>

        <!-- Bottom 3 Core Insights Strip (Slide 2) -->
        <div class="tk-insights-row-3">
          ${tk.coreInsights
            .map(
              (ins, idx) => `
            <article class="exec-card tk-insight-card" style="--stagger:${idx + 3}">
              <span class="tk-ins-badge">${esc(ins.badge)}</span>
              <h4>${esc(ins.title)}</h4>
              <p>${esc(ins.desc)}</p>
            </article>
          `
            )
            .join('')}
        </div>
      </div>
    `;
  }

  function renderShell() {
    const shell = document.getElementById('execGlassShell');
    if (!shell) return;

    const appState = dashState.appHooks?.getState?.() || {};
    const isTikTok = dashState.team === 'tiktok';
    const meta = TEAM_META[dashState.team] || TEAM_META.all;
    const dataset = buildTeamReportDataset(isTikTok ? 'marketing' : dashState.team, dashState.period, appState);
    if (isTikTok) {
      dataset.spokenSummary = TIKTOK_CHANNEL_DATA.spokenSummary;
      dataset.badgeCount = '1,5K';
    }

    const railNavHtml = isTikTok
      ? `
          <nav class="exec-rail-nav">
            <button type="button" class="exec-rail-btn ${dashState.tiktokTab === 'overview' ? 'active' : ''}" data-tk-tab="overview">
              <span class="exec-rail-ico">📊</span>
              <span>Tổng quan 4 Con số</span>
            </button>
            <button type="button" class="exec-rail-btn ${dashState.tiktokTab === 'hourly' ? 'active' : ''}" data-tk-tab="hourly">
              <span class="exec-rail-ico">⏰</span>
              <span>Giờ Online &amp; Ngày</span>
              <em class="exec-rail-badge">20h</em>
            </button>
            <button type="button" class="exec-rail-btn ${dashState.tiktokTab === 'videos' ? 'active' : ''}" data-tk-tab="videos">
              <span class="exec-rail-ico">🎬</span>
              <span>Top &amp; Bài mới (181)</span>
              <em class="exec-rail-badge">${TIKTOK_CHANNEL_DATA.adsVideos.length + TIKTOK_CHANNEL_DATA.organicVideos.length}</em>
            </button>
            <button type="button" class="exec-rail-btn ${dashState.tiktokTab === 'ads' ? 'active' : ''}" data-tk-tab="ads">
              <span class="exec-rail-ico">💰</span>
              <span>Chiến dịch Ads</span>
            </button>
            <button type="button" class="exec-rail-btn ${dashState.tiktokTab === 'roadmap' ? 'active' : ''}" data-tk-tab="roadmap">
              <span class="exec-rail-ico">🚀</span>
              <span>Đề xuất Tăng tốc</span>
            </button>
          </nav>
      `
      : `
          <nav class="exec-rail-nav">
            <button type="button" class="exec-rail-btn ${dashState.tab === 'dashboard' ? 'active' : ''}" data-exec-tab="dashboard">
              <span class="exec-rail-ico">📊</span>
              <span>Tổng quan Chỉ số</span>
            </button>
            <button type="button" class="exec-rail-btn tk-jump-highlight" id="execSwitchToTikTokBtn">
              <span class="exec-rail-ico">🎵</span>
              <span>Kênh TikTok LOORAN</span>
              <em class="exec-rail-badge">545K</em>
            </button>
            <button type="button" class="exec-rail-btn ${dashState.tab === 'deadlines' ? 'active' : ''}" data-exec-tab="deadlines">
              <span class="exec-rail-ico">📋</span>
              <span>Tiến độ &amp; Hạn</span>
              <em class="exec-rail-badge">${dataset.badgeCount}</em>
            </button>
            <button type="button" class="exec-rail-btn ${dashState.tab === 'members' ? 'active' : ''}" data-exec-tab="members">
              <span class="exec-rail-ico">👥</span>
              <span>Hiệu suất Nhân sự</span>
            </button>
            <button type="button" class="exec-rail-btn ${dashState.tab === 'drive' ? 'active' : ''}" data-exec-tab="drive">
              <span class="exec-rail-ico">📁</span>
              <span>Dữ liệu Drive</span>
            </button>
            <button type="button" class="exec-rail-btn ${dashState.tab === 'insights' ? 'active' : ''}" data-exec-tab="insights">
              <span class="exec-rail-ico">✨</span>
              <span>Báo cáo Chuyên sâu</span>
            </button>
          </nav>
      `;

    shell.innerHTML = `
      <!-- Top Frosted Glass Header (Matches Outlet Dropdown + Search + Bell & Avatar in Mockup) -->
      <header class="exec-topbar">
        <div class="exec-topbar-left">
          <div class="exec-team-select-wrap">
            <span class="exec-team-ico">${meta.icon}</span>
            <select id="execTeamSelect" class="exec-team-select" aria-label="Chọn phòng ban xem báo cáo">
              ${Object.values(TEAM_META)
                .map(
                  (t) =>
                    `<option value="${t.id}" ${t.id === dashState.team ? 'selected' : ''}>${esc(t.name)}</option>`
                )
                .join('')}
            </select>
          </div>
        </div>

        <div class="exec-search-box">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7.5"/><line x1="20" y1="20" x2="16.4" y2="16.4"/></svg>
          <input
            type="text"
            id="execSearchInput"
            value="${esc(dashState.searchQuery)}"
            placeholder="Tìm chỉ số, nhân sự, chiến dịch, mã ấn phẩm..."
            autocomplete="off"
          />
        </div>

        <div class="exec-topbar-right">
          <button type="button" class="exec-voice-read-btn" id="execQuickReadBtn" title="Nghe Luna đọc tóm tắt chỉ số phòng này">
            🔊 <span>Đọc chỉ số</span>
          </button>
          <button type="button" class="exec-bell-btn" data-go-tab="deadlines" title="Xem các đầu việc cần chú ý">
            🔔
            <span class="exec-bell-dot">${dataset.badgeCount}</span>
          </button>
          <div class="exec-user-chip" title="Anh Hiếu · Giám đốc">H</div>
          <button type="button" class="exec-close-btn" id="execCloseBtn" title="Đóng giao diện Báo cáo">✕</button>
        </div>
      </header>

      <!-- Main Body: Frosted Left Navigation Rail + Crisp White Inner Rounded Canvas -->
      <div class="exec-body">
        <aside class="exec-rail">
          ${railNavHtml}

          <div class="exec-rail-footer">
            ${
              isTikTok
                ? `<button type="button" class="exec-rail-btn subtle" id="execBackAllTeamsBtn">
                    <span class="exec-rail-ico">🌐</span>
                    <span>Báo cáo 8 Phòng ban</span>
                  </button>`
                : dashState.team !== 'all'
                  ? `<button type="button" class="exec-rail-btn subtle" id="execEnterRoomBtn">
                      <span class="exec-rail-ico">🏢</span>
                      <span>Vào ${esc(meta.name)}</span>
                    </button>`
                  : ''
            }
            <button type="button" class="exec-rail-btn subtle" id="execBackHubBtn">
              <span class="exec-rail-ico">↩</span>
              <span>Về Trung tâm 3D</span>
            </button>
          </div>
        </aside>

        <section class="exec-white-canvas">
          <div class="exec-canvas-header">
            <div class="exec-canvas-title-wrap">
              <h2>${isTikTok ? 'Tiến độ Phát triển Kênh TikTok · @looran.official' : `Báo cáo Chỉ số · ${esc(meta.name)}`}</h2>
              <span class="exec-sync-tag">${
                isTikTok
                  ? `● TikTok Studio Trực tiếp · ${esc(TIKTOK_CHANNEL_DATA.syncedAt || '18/12/2026')} · ${esc(TIKTOK_CHANNEL_DATA.totalPosts || 181)} bài đăng`
                  : '● Đồng bộ Sheet Content &amp; My Drive'
              }</span>
            </div>

            <div class="exec-period-wrap" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              ${
                isTikTok
                  ? `
                    <button
                      type="button"
                      class="exec-pill-action"
                      id="execTikTokConnectBtn"
                      title="Mở trang TikTok Studio trực tiếp trên trình duyệt Cốc Cốc đã đăng nhập sẵn của anh Hiếu"
                    >
                      ${TIKTOK_CHANNEL_DATA.hasBrowserSession ? '🟢 Đã nối Cốc Cốc' : '🌐 Mở trên Cốc Cốc'}
                    </button>
                    <button
                      type="button"
                      class="exec-pill-action"
                      id="execTikTokBizPullBtn"
                      ${dashState.isSyncingTikTok ? 'disabled' : ''}
                      title="Đọc trực tiếp số liệu TikTok Business đang đăng nhập trên Cốc Cốc, không cần đăng nhập lại"
                    >
                      💼 Cập nhật TikTok Business
                    </button>
                    <button
                      type="button"
                      class="exec-pill-action primary"
                      id="execTikTokSyncBtn"
                      ${dashState.isSyncingTikTok ? 'disabled' : ''}
                      title="Luna đọc trực tiếp số liệu TikTok Studio đang đăng nhập trên Cốc Cốc, không cần đăng nhập lại"
                    >
                      ${dashState.isSyncingTikTok ? '⏳ Đang đọc từ Cốc Cốc...' : '🔄 Cập nhật TikTok Studio'}
                    </button>
                    <span class="exec-period-select" style="display:inline-block;cursor:default;">📅 ${esc(TIKTOK_CHANNEL_DATA.weekLabel)}</span>
                  `
                  : `<select id="execPeriodSelect" class="exec-period-select" aria-label="Chọn chu kỳ báo cáo">
                      ${Object.entries(PERIOD_OPTIONS)
                        .map(
                          ([k, opt]) =>
                            `<option value="${k}" ${k === dashState.period ? 'selected' : ''}>${esc(opt.label)}</option>`
                        )
                        .join('')}
                    </select>`
              }
            </div>
          </div>

          ${
            isTikTok
              ? renderTikTokChannelStudio()
              : dashState.tab === 'dashboard'
                ? renderMainBentoView(dataset)
                : renderSubTabView(dataset)
          }
        </section>
      </div>
    `;

    bindShellEvents(dataset);
    animateHeroCounters();
  }

  function animateHeroCounters() {
    const shell = document.getElementById('execGlassShell');
    if (!shell) return;
    shell.querySelectorAll('[data-count-target]').forEach((el) => {
      const target = Number(el.dataset.countTarget || 0);
      const prefix = el.dataset.countPrefix || '';
      const suffix = el.dataset.countSuffix || '';
      if (!target) return;
      const start = performance.now();
      const dur = 680;
      const step = (now) => {
        const t = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - t, 3);
        const cur = Math.round(target * eased);
        el.textContent = `${prefix}${cur.toLocaleString('vi-VN')}${suffix}`;
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  function bindShellEvents(dataset) {
    const shell = document.getElementById('execGlassShell');
    if (!shell) return;

    shell.querySelector('#execCloseBtn')?.addEventListener('click', () => closeDashboard({ goHome: true }));
    shell.querySelector('#execBackHubBtn')?.addEventListener('click', () => {
      closeDashboard({ goHome: true });
    });
    shell.querySelector('#execEnterRoomBtn')?.addEventListener('click', () => {
      const targetDept = dashState.team;
      closeDashboard({ silent: true });
      if (targetDept && targetDept !== 'all') {
        dashState.appHooks?.navigateToDepartment?.(targetDept, { instant: false, announce: false });
      }
    });

    shell.querySelector('#execSwitchToTikTokBtn')?.addEventListener('click', () => {
      dashState.team = 'tiktok';
      dashState.tiktokTab = 'overview';
      syncTopbarActivePills();
      renderShell();
    });

    shell.querySelector('#execBackAllTeamsBtn')?.addEventListener('click', () => {
      dashState.team = 'all';
      dashState.tab = 'dashboard';
      syncTopbarActivePills();
      renderShell();
    });

    shell.querySelectorAll('[data-tk-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        dashState.tiktokTab = btn.dataset.tkTab;
        renderShell();
      });
    });

    shell.querySelectorAll('[data-tk-vfilter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        dashState.tiktokVideoFilter = btn.dataset.tkVfilter;
        renderShell();
      });
    });

    shell.querySelector('#execTeamSelect')?.addEventListener('change', (e) => {
      dashState.team = e.target.value;
      dashState.hoverPointIdx = 8;
      if (dashState.team === 'tiktok') dashState.tiktokTab = 'overview';
      syncTopbarActivePills();
      renderShell();
    });

    shell.querySelector('#execPeriodSelect')?.addEventListener('change', (e) => {
      dashState.period = e.target.value;
      dashState.hoverPointIdx = e.target.value === '7d' ? 5 : 8;
      renderShell();
    });

    shell.querySelectorAll('[data-exec-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        dashState.tab = btn.dataset.execTab;
        renderShell();
      });
    });

    shell.querySelectorAll('[data-go-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        dashState.tab = btn.dataset.goTab;
        renderShell();
      });
    });

    shell.querySelector('#execToggleTrend')?.addEventListener('click', () => {
      dashState.compareTrend = !dashState.compareTrend;
      const wrap = shell.querySelector('#execLineChartWrap');
      if (wrap) {
        wrap.innerHTML = renderDualLineSvg(dataset);
        bindChartHoverEvents(dataset);
      }
      const btn = shell.querySelector('#execToggleTrend');
      btn?.classList.toggle('on', dashState.compareTrend);
    });

    shell.querySelector('#execToggleFunnel')?.addEventListener('click', () => {
      dashState.compareFunnel = !dashState.compareFunnel;
      renderShell();
    });

    const speakSummary = () => {
      dashState.appHooks?.showReplyToast?.(dataset.spokenSummary);
      dashState.appHooks?.speakText?.(dataset.spokenSummary);
    };
    shell.querySelector('#execQuickReadBtn')?.addEventListener('click', speakSummary);
    shell.querySelector('#execSpeakSummaryBtn')?.addEventListener('click', speakSummary);

    const runTikTokBizAutoPull = async () => {
      if (dashState.isSyncingTikTok) return;
      dashState.isSyncingTikTok = true;
      renderShell();
      dashState.appHooks?.showReplyToast?.('⏳ Luna đang đọc trực tiếp số liệu TikTok Business đang đăng nhập trên Cốc Cốc...');
      try {
        const res = await fetch('/api/tiktok-business/auto-pull', { method: 'POST' });
        const data = await res.json();
        if (data.dashboard) {
          TIKTOK_CHANNEL_DATA = { ...TIKTOK_CHANNEL_DATA, ...data.dashboard };
          dashState.tiktokTab = 'ads';
        }
        dashState.isSyncingTikTok = false;
        renderShell();
        const msg = data.reply || data.error || 'Đã kiểm tra dữ liệu TikTok Business.';
        dashState.appHooks?.showReplyToast?.(msg);
        if (data.ok) dashState.appHooks?.speakText?.(msg);
      } catch (err) {
        dashState.isSyncingTikTok = false;
        renderShell();
        dashState.appHooks?.showReplyToast?.(`Lỗi nạp TikTok Business: ${err.message}`);
      }
    };
    shell.querySelector('#execTikTokBizPullBtn')?.addEventListener('click', runTikTokBizAutoPull);
    shell.querySelector('#execTikTokBizInlinePullBtn')?.addEventListener('click', runTikTokBizAutoPull);

    shell.querySelector('#execTikTokConnectBtn')?.addEventListener('click', async () => {
      try {
        const res = await fetch('/api/tiktok/connect', { method: 'POST' });
        const data = await res.json();
        const msg = data.message || data.error || 'Đã mở cửa sổ kết nối TikTok Studio.';
        dashState.appHooks?.showReplyToast?.(msg);
        dashState.appHooks?.speakText?.(msg);
      } catch (err) {
        dashState.appHooks?.showReplyToast?.(`Lỗi mở cửa sổ kết nối: ${err.message}`);
      }
    });

    shell.querySelector('#execTikTokSyncBtn')?.addEventListener('click', async () => {
      if (dashState.isSyncingTikTok) return;
      dashState.isSyncingTikTok = true;
      renderShell();
      dashState.appHooks?.showReplyToast?.('⏳ Luna đang đọc trực tiếp số liệu TikTok Studio đang đăng nhập trên Cốc Cốc...');
      try {
        const res = await fetch('/api/tiktok/sync', { method: 'POST' });
        const data = await res.json();
        if (data.dashboard) {
          TIKTOK_CHANNEL_DATA = { ...TIKTOK_CHANNEL_DATA, ...data.dashboard };
        }
        dashState.isSyncingTikTok = false;
        renderShell();
        if (data.reply) {
          dashState.appHooks?.showReplyToast?.(data.reply);
          dashState.appHooks?.speakText?.(data.reply);
        }
      } catch (err) {
        dashState.isSyncingTikTok = false;
        renderShell();
        dashState.appHooks?.showReplyToast?.(`Lỗi đồng bộ TikTok Studio: ${err.message}`);
      }
    });

    const searchInput = shell.querySelector('#execSearchInput');
    searchInput?.addEventListener('input', () => {
      dashState.searchQuery = searchInput.value;
      const pos = searchInput.selectionStart;
      renderShell();
      const next = document.getElementById('execSearchInput');
      if (next) {
        next.focus();
        next.setSelectionRange(pos, pos);
      }
    });

    bindChartHoverEvents(dataset);
  }

  function bindChartHoverEvents(dataset) {
    const wrap = document.getElementById('execLineChartWrap');
    if (!wrap) return;
    wrap.querySelectorAll('.exec-chart-hit').forEach((rect) => {
      const handler = () => {
        const idx = Number(rect.dataset.ptIdx || 0);
        if (idx !== dashState.hoverPointIdx) {
          dashState.hoverPointIdx = idx;
          wrap.innerHTML = renderDualLineSvg(dataset);
          bindChartHoverEvents(dataset);
        }
      };
      rect.addEventListener('mouseenter', handler);
      rect.addEventListener('click', handler);
    });
  }

  let motionTimers = [];
  function clearMotionTimers() {
    for (const t of motionTimers) clearTimeout(t);
    motionTimers = [];
  }

  function syncTopbarActivePills() {
    const execBtn = document.getElementById('execReportTopBtn');
    const tkBtn = document.getElementById('tiktokReportTopBtn');
    if (!dashState.isOpen) {
      execBtn?.classList.remove('active');
      tkBtn?.classList.remove('active');
      return;
    }
    execBtn?.classList.toggle('active', dashState.team !== 'tiktok');
    tkBtn?.classList.toggle('active', dashState.team === 'tiktok');
  }

  function getSpokenSummaryForTeam(validTeam, hooks) {
    if (validTeam === 'tiktok') return TIKTOK_CHANNEL_DATA.spokenSummary;
    return buildTeamReportDataset(validTeam, dashState.period, hooks?.getState?.()).spokenSummary;
  }

  function openWithMotion(teamId = 'all', { period = '30d', instant = false, speak = false } = {}) {
    clearMotionTimers();
    const validTeam = TEAM_META[teamId] ? teamId : 'all';
    dashState.team = validTeam;
    dashState.period = PERIOD_OPTIONS[period] ? period : '30d';
    dashState.tab = 'dashboard';
    if (validTeam === 'tiktok') dashState.tiktokTab = 'overview';
    dashState.hoverPointIdx = dashState.period === '7d' ? 5 : 8;

    const hooks = dashState.appHooks;
    const overlay = document.getElementById('execReportOverlay');
    const motionHud = document.getElementById('reportMotionHud');
    const motionLbl = document.getElementById('reportMotionLabel');
    const deptWs = document.getElementById('deptWorkspace');
    const hubStage = document.getElementById('hubStage');

    // If dashboard is already open and user asks for another team report, do a sleek fast 3D morph!
    if (dashState.isOpen && overlay && !overlay.classList.contains('hidden')) {
      syncTopbarActivePills();
      overlay.classList.remove('entered');
      overlay.classList.add('switching-team');
      motionTimers.push(
        setTimeout(() => {
          renderShell();
          overlay.classList.remove('switching-team');
          overlay.classList.add('entered');
          if (speak) {
            const summary = getSpokenSummaryForTeam(validTeam, hooks);
            hooks?.showReplyToast?.(summary);
            hooks?.speakText?.(summary);
          }
        }, 180)
      );
      return;
    }

    dashState.isOpen = true;
    syncTopbarActivePills();

    // Reveal 3D Hub Stage cleanly for Stage 1 + Stage 2 Cinematic Motion!
    deptWs?.classList.add('hidden');
    overlay?.classList.add('hidden');
    overlay?.classList.remove('entered');
    hubStage?.classList.remove('dimmed');

    hooks?.ensureAwakeSilent?.();
    hooks?.applyCameraTransform?.('hubWide');
    hooks?.clearAllIlluminations?.();

    const meta = TEAM_META[validTeam];
    if (motionLbl) {
      motionLbl.textContent =
        validTeam === 'all'
          ? '⚡ Đang kích hoạt dữ liệu & tổng hợp Báo cáo Chỉ số 8 Phòng ban...'
          : validTeam === 'tiktok'
            ? '🎵 Đang kết nối dữ liệu TikTok Studio & Ads Manager kênh @looran.official...'
            : `⚡ Đang di chuyển tới ${meta.name} & dựng Báo cáo Chỉ số...`;
    }
    motionHud?.classList.remove('hidden');

    const allDeptIds = ['marketing', 'sales', 'design', 'media', 'warehouse', 'operations', 'accounting', 'hr'];

    // STAGE 1: Fire glowing orange PCB energy pulses + illuminate target 3D department(s)!
    motionTimers.push(
      setTimeout(() => {
        if (validTeam === 'all') {
          allDeptIds.forEach((id, idx) => {
            setTimeout(() => {
              hooks?.fireEnergyPulse?.(id);
              hooks?.setDepartmentIlluminated?.(id, true);
            }, idx * 45);
          });
        } else if (validTeam === 'tiktok') {
          ['marketing', 'media'].forEach((id) => {
            hooks?.fireEnergyPulse?.(id);
            hooks?.setDepartmentIlluminated?.(id, true);
          });
        } else {
          hooks?.fireEnergyPulse?.(validTeam);
          hooks?.setDepartmentIlluminated?.(validTeam, true);
        }

        // STAGE 2: Smoothly zoom 3D camera toward the illuminated node (or central hub vortex for 'all')
        const zoomWait = instant ? 40 : 520;
        motionTimers.push(
          setTimeout(() => {
            if (validTeam === 'all') {
              hooks?.applyCustomCameraZoom?.(0, 0, 1.32);
            } else if (validTeam === 'tiktok') {
              hooks?.applyCustomCameraZoom?.(-6, 6, 1.52);
            } else {
              hooks?.applyCameraTransform?.(validTeam);
            }

            // STAGE 3: Pop open the 3D Frosted-Glass Executive Report Dashboard with spring perspective!
            const revealWait = instant ? 60 : 500;
            motionTimers.push(
              setTimeout(() => {
                motionHud?.classList.add('hidden');
                hubStage?.classList.add('dimmed');
                renderShell();
                overlay?.classList.remove('hidden');
                requestAnimationFrame(() => {
                  requestAnimationFrame(() => {
                    overlay?.classList.add('entered');
                  });
                });

                // Auto-dismiss floating bottom reply toast after 5s so bottom Bento cards stay 100% unobstructed
                setTimeout(() => {
                  if (dashState.isOpen) {
                    document.getElementById('liveReplyToast')?.classList.add('hidden');
                  }
                }, 5200);

                if (speak) {
                  const summary = getSpokenSummaryForTeam(validTeam, hooks);
                  hooks?.showReplyToast?.(summary);
                  hooks?.speakText?.(summary);
                }
              }, revealWait)
            );
          }, zoomWait)
        );
      }, instant ? 10 : 80)
    );
  }

  function closeDashboard({ goHome = true, silent = false } = {}) {
    clearMotionTimers();
    dashState.isOpen = false;
    const overlay = document.getElementById('execReportOverlay');
    const motionHud = document.getElementById('reportMotionHud');
    const hubStage = document.getElementById('hubStage');
    const deptWs = document.getElementById('deptWorkspace');

    motionHud?.classList.add('hidden');
    syncTopbarActivePills();
    overlay?.classList.remove('entered');

    setTimeout(() => {
      if (!dashState.isOpen) overlay?.classList.add('hidden');
    }, 220);

    if (silent) return;

    const hooks = dashState.appHooks;
    hooks?.stopSpeaking?.();
    document.getElementById('liveReplyToast')?.classList.add('hidden');
    const appState = hooks?.getState?.();
    if (!goHome && appState?.activeDept && appState.activeDept !== 'hub') {
      hubStage?.classList.add('dimmed');
      deptWs?.classList.remove('hidden');
    } else {
      // Immediately undim 3D Hub, clear illuminations, hide workspace & reset camera to Homepage!
      deptWs?.classList.add('hidden');
      hubStage?.classList.remove('dimmed');
      hooks?.clearAllIlluminations?.();
      hooks?.applyCameraTransform?.('hub');
      hooks?.navigateToDepartment?.('hub', { instant: true, announce: false });
    }
  }

  async function loadLiveTikTokReport() {
    try {
      const res = await fetch('/api/tiktok/report');
      const data = await res.json();
      if (res.ok && data?.ok && data.dashboard) {
        TIKTOK_CHANNEL_DATA = { ...TIKTOK_CHANNEL_DATA, ...data.dashboard };
        if (dashState.isOpen && dashState.team === 'tiktok') {
          renderShell();
        }
      }
    } catch {
      // ignore offline boot
    }
  }

  function applyFreshTikTokData(newDashboard) {
    if (!newDashboard || typeof newDashboard !== 'object') return;
    TIKTOK_CHANNEL_DATA = { ...TIKTOK_CHANNEL_DATA, ...newDashboard };
    if (dashState.isOpen && dashState.team === 'tiktok') {
      renderShell();
    }
  }

  window.LunaAnalyticsDashboard = {
    init(hooks) {
      dashState.appHooks = hooks;
      loadLiveTikTokReport();
      document.getElementById('execReportTopBtn')?.addEventListener('click', () => {
        if (dashState.isOpen && dashState.team !== 'tiktok') {
          closeDashboard();
        } else {
          const curDept = hooks?.getState?.()?.activeDept;
          const target = curDept && curDept !== 'hub' ? curDept : 'all';
          openWithMotion(target, { speak: true });
        }
      });
      document.getElementById('tiktokReportTopBtn')?.addEventListener('click', () => {
        if (dashState.isOpen && dashState.team === 'tiktok') {
          closeDashboard({ goHome: true });
        } else {
          openWithMotion('tiktok', { speak: true });
        }
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && dashState.isOpen) {
          closeDashboard({ goHome: true });
        }
      });
    },
    openWithMotion,
    close: closeDashboard,
    isOpen: () => dashState.isOpen,
    applyFreshTikTokData,
    loadLiveTikTokReport,
    refreshIfOpen() {
      if (dashState.isOpen) renderShell();
    },
  };
})();
