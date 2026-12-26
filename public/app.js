const state = {
  sessionId: 'sess_' + Math.random().toString(36).slice(2, 10),
  settings: {
    provider: 'gemini',
    assistantName: 'Luna',
    wakeWords: ['hey luna', 'luna', 'luna ơi', 'ơi luna'],
    defaultCity: 'TP. Hồ Chí Minh',
    ttsEnabled: true,
    ttsEngine: 'luna-clone',
    geminiTtsVoice: 'Zephyr',
    elevenlabsVoiceId: 'WFDoCi084FlAxSbpBEfC',
    elevenlabsModel: 'eleven_flash_v2_5',
    fptVoice: 'linhsan',
    ttsRate: 1.0,
    ttsVoice: '',
  },
  departments: [],
  looran: null,
  media: null,
  larkReports: null,
  driveData: null,
  driveMeta: null,
  reminders: [],
  activeDept: 'hub',
  designTab: 'overview',
  mediaTab: 'overview',
  otherDeptTab: 'overview',
  attachedFiles: [],
  mediaCreatorFilter: 'all',
  mediaSearch: '',
  designReport: {
    statusFilter: 'incomplete',
    assigneeFilter: 'all',
    search: '',
  },
  mediaReport: {
    statusFilter: 'incomplete',
    assigneeFilter: 'all',
    search: '',
  },
  studio: {
    brief: 'Ảnh Feed 4:5 giới thiệu LOORAN Soothing Mask diếp cá cho nữ trẻ 20–30 tuổi, phong cách sạch sẽ khoa học',
    ratio: '4:5',
    applyLooranRules: true,
    autoSubmit: true,
    lastPrompt: '',
    statusMsg: '',
    gallery: [],
  },
  voiceStudio: {
    isConverting: false,
    fileName: '',
    transcript: '',
    statusMsg: '',
    latestItem: null,
    history: [],
  },
  baseScale: 1,
  isAwake: false,
  blinkTimer: null,
  isListening: false,
  wakeMode: false,
  isBusy: false,
  msgCount: 0,
  recognition: null,
  voiceSilenceTimer: null,
  voiceCountdownTimer: null,
  voiceCarriedTranscript: '',
  voiceFinalTranscript: '',
  voiceInterimTranscript: '',
  voiceManualStop: false,
  currentAudio: null,
  currentAudioUrl: null,
  triggeredReminders: new Set(),
};

// Camera pan targets (in % of the 16:9 3D scene, adjusted for 0.82x scaled surrounding ring)
const CAMERA_TARGETS = {
  hub: { tx: 0, ty: 0, zoom: 1 },
  hubWide: { tx: 0, ty: 0, zoom: 1 },
  marketing: { tx: 10, ty: 20, zoom: 1.95 },
  sales: { tx: -10, ty: 20, zoom: 1.95 },
  design: { tx: -21, ty: 9, zoom: 1.95 },
  media: { tx: -21, ty: -8, zoom: 1.95 },
  warehouse: { tx: -10, ty: -18, zoom: 1.95 },
  operations: { tx: 10, ty: -18, zoom: 1.95 },
  accounting: { tx: 21, ty: -8, zoom: 1.95 },
  hr: { tx: 21, ty: 9, zoom: 1.95 },
};

const ALL_DEPT_IDS = ['hub', 'marketing', 'sales', 'design', 'media', 'warehouse', 'operations', 'accounting', 'hr'];

const els = {
  assistantTitle: document.getElementById('assistantTitle'),
  chipWordmark: document.getElementById('chipWordmark'),
  modeBadge: document.getElementById('modeBadge'),
  brandHomeBtn: document.getElementById('brandHomeBtn'),
  stageViewport: document.getElementById('stageViewport'),
  hubStage: document.getElementById('hubStage'),
  hubCamera: document.getElementById('hubCamera'),
  sceneAsleepImg: document.getElementById('sceneAsleepImg'),
  sceneAwakeImg: document.getElementById('sceneAwakeImg'),
  lunaPowerBtn: document.getElementById('lunaPowerBtn'),
  lunaPowerLabel: document.getElementById('lunaPowerLabel'),
  hubCoreBtn: document.getElementById('hubCoreBtn'),
  coreStatusSub: document.getElementById('coreStatusSub'),
  deptWorkspace: document.getElementById('deptWorkspace'),
  workspaceInner: document.getElementById('workspaceInner'),
  wakeToggleBtn: document.getElementById('wakeToggleBtn'),
  ttsToggleBtn: document.getElementById('ttsToggleBtn'),
  remoteAccessBtn: document.getElementById('remoteAccessBtn'),
  zaloTopBtn: document.getElementById('zaloTopBtn'),
  zaloModal: document.getElementById('zaloModal'),
  zaloBackdrop: document.getElementById('zaloBackdrop'),
  closeZaloBtn: document.getElementById('closeZaloBtn'),
  zaloModalBody: document.getElementById('zaloModalBody'),
  remoteModal: document.getElementById('remoteModal'),
  remoteBackdrop: document.getElementById('remoteBackdrop'),
  closeRemoteBtn: document.getElementById('closeRemoteBtn'),
  remoteStatusLabel: document.getElementById('remoteStatusLabel'),
  refreshRemoteBtn: document.getElementById('refreshRemoteBtn'),
  remoteMagicUrlInput: document.getElementById('remoteMagicUrlInput'),
  copyRemoteUrlBtn: document.getElementById('copyRemoteUrlBtn'),
  remoteFixedRow: document.getElementById('remoteFixedRow'),
  remoteFixedUrlInput: document.getElementById('remoteFixedUrlInput'),
  copyRemoteFixedBtn: document.getElementById('copyRemoteFixedBtn'),
  remoteFixedPassHint: document.getElementById('remoteFixedPassHint'),
  remoteQrImg: document.getElementById('remoteQrImg'),
  remotePinRow: document.getElementById('remotePinRow'),
  remotePinInput: document.getElementById('remotePinInput'),
  saveRemotePinBtn: document.getElementById('saveRemotePinBtn'),
  remoteLanInfo: document.getElementById('remoteLanInfo'),
  chatDrawerBtn: document.getElementById('chatDrawerBtn'),
  msgCountBadge: document.getElementById('msgCountBadge'),
  chatDrawer: document.getElementById('chatDrawer'),
  closeDrawerBtn: document.getElementById('closeDrawerBtn'),
  clearChatBtn: document.getElementById('clearChatBtn'),
  chatMessages: document.getElementById('chatMessages'),
  chatForm: document.getElementById('chatForm'),
  commandDockWrap: document.querySelector('.command-dock-wrap'),
  attachedFilesBar: document.getElementById('attachedFilesBar'),
  briefFileInput: document.getElementById('briefFileInput'),
  attachFileBtn: document.getElementById('attachFileBtn'),
  textInput: document.getElementById('textInput'),
  quickSuggestBtn: document.getElementById('quickSuggestBtn'),
  quickDeptMenu: document.getElementById('quickDeptMenu'),
  micBtn: document.getElementById('micBtn'),
  voiceStatus: document.getElementById('voiceStatus'),
  liveReplyToast: document.getElementById('liveReplyToast'),
  liveReplyText: document.getElementById('liveReplyText'),
  toastOpenChatBtn: document.getElementById('toastOpenChatBtn'),
  toastCloseBtn: document.getElementById('toastCloseBtn'),
  settingsBtn: document.getElementById('settingsBtn'),
  settingsModal: document.getElementById('settingsModal'),
  modalBackdrop: document.getElementById('modalBackdrop'),
  closeSettingsBtn: document.getElementById('closeSettingsBtn'),
  cancelSettingsBtn: document.getElementById('cancelSettingsBtn'),
  settingsForm: document.getElementById('settingsForm'),
  providerSelect: document.getElementById('providerSelect'),
  geminiKeyInput: document.getElementById('geminiKeyInput'),
  openaiKeyInput: document.getElementById('openaiKeyInput'),
  geminiKeyStatus: document.getElementById('geminiKeyStatus'),
  openaiKeyStatus: document.getElementById('openaiKeyStatus'),
  assistantNameInput: document.getElementById('assistantNameInput'),
  defaultCityInput: document.getElementById('defaultCityInput'),
  ttsEngineSelect: document.getElementById('ttsEngineSelect'),
  elevenlabsSection: document.getElementById('elevenlabsSection'),
  elevenlabsKeyInput: document.getElementById('elevenlabsKeyInput'),
  elevenlabsKeyStatus: document.getElementById('elevenlabsKeyStatus'),
  elevenlabsModelSelect: document.getElementById('elevenlabsModelSelect'),
  elevenlabsVoiceSelect: document.getElementById('elevenlabsVoiceSelect'),
  elevenlabsVoiceIdInput: document.getElementById('elevenlabsVoiceIdInput'),
  loadElevenVoicesBtn: document.getElementById('loadElevenVoicesBtn'),
  geminiVoiceRow: document.getElementById('geminiVoiceRow'),
  geminiTtsVoiceSelect: document.getElementById('geminiTtsVoiceSelect'),
  fptSettingsRow: document.getElementById('fptSettingsRow'),
  fptVoiceSelect: document.getElementById('fptVoiceSelect'),
  fptKeyInput: document.getElementById('fptKeyInput'),
  fptKeyStatus: document.getElementById('fptKeyStatus'),
  ttsRateInput: document.getElementById('ttsRateInput'),
  ttsRateVal: document.getElementById('ttsRateVal'),
  testVoiceBtn: document.getElementById('testVoiceBtn'),
  alarmToast: document.getElementById('alarmToast'),
  alarmText: document.getElementById('alarmText'),
  dismissAlarmBtn: document.getElementById('dismissAlarmBtn'),
};

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* =========================================================
   3D CAMERA & 2-STAGE ILLUMINATE -> ZOOM MOTION
========================================================= */
function computeBaseScale() {
  applyCameraTransform(state.activeDept);
}

function applyCameraTransform(deptId) {
  const target = CAMERA_TARGETS[deptId] || CAMERA_TARGETS.hub;
  els.hubCamera.style.transform = `scale(${target.zoom}) translate(${target.tx}%, ${target.ty}%)`;
}

function applyCustomCameraZoom(tx = 0, ty = 0, zoom = 1.25) {
  els.hubCamera.style.transform = `scale(${zoom}) translate(${tx}%, ${ty}%)`;
}

function setDepartmentIlluminated(deptId, active) {
  const layer = document.querySelector(`.scene-lit[data-lit="${deptId}"]`);
  if (layer) layer.classList.toggle('illuminated', active);
}

function clearAllIlluminations() {
  document.querySelectorAll('.scene-lit').forEach((el) => el.classList.remove('illuminated'));
}

/* =========================================================
   LUNA WAKE-UP (EYES CLOSED -> EYES OPEN + NATURAL BLINK)
========================================================= */
function scheduleNaturalBlink() {
  clearTimeout(state.blinkTimer);
  if (!state.isAwake) return;
  const nextMs = 4800 + Math.random() * 3600;
  state.blinkTimer = setTimeout(() => {
    if (!state.isAwake || state.activeDept !== 'hub') {
      scheduleNaturalBlink();
      return;
    }
    els.sceneAwakeImg?.classList.add('blinking');
    setTimeout(() => {
      els.sceneAwakeImg?.classList.remove('blinking');
      scheduleNaturalBlink();
    }, 135);
  }, nextMs);
}

function wakeUpLuna({ greet = false } = {}) {
  if (state.isAwake) return false;
  state.isAwake = true;
  els.sceneAwakeImg?.classList.add('awake');
  els.hubCoreBtn?.classList.remove('asleep');
  els.hubCoreBtn?.classList.add('waking');
  setTimeout(() => els.hubCoreBtn?.classList.remove('waking'), 1150);

  els.lunaPowerBtn?.classList.add('active');
  if (els.lunaPowerLabel) els.lunaPowerLabel.textContent = 'Luna đang thức';
  els.coreStatusSub.textContent = 'Nhấn để nói';

  scheduleNaturalBlink();

  if (greet) {
    const welcome = 'Chào anh Hiếu! Luna đã sẵn sàng. Mình bắt đầu nhé?';
    showReplyToast(welcome);
    if (state.settings.ttsEnabled) speakText(welcome);
  }
  return true;
}

function putLunaToSleep() {
  state.isAwake = false;
  clearTimeout(state.blinkTimer);
  cancelActiveVoiceRecording();
  stopSpeaking();
  state.wakeMode = false;
  els.wakeToggleBtn?.classList.remove('active');

  if (state.activeDept !== 'hub') {
    navigateToDepartment('hub', { instant: true });
  }
  clearAllIlluminations();
  els.sceneAwakeImg?.classList.remove('awake', 'blinking');
  els.hubCoreBtn?.classList.add('asleep');
  els.lunaPowerBtn?.classList.remove('active');
  if (els.lunaPowerLabel) els.lunaPowerLabel.textContent = 'Khởi động Luna';
  els.coreStatusSub.textContent = '🌙 Nhấn để khởi động Luna';
  els.liveReplyToast?.classList.add('hidden');
}

function fireEnergyPulse(deptId) {
  const pulse = document.getElementById(`pulse-${deptId}`);
  if (pulse) {
    pulse.classList.remove('firing');
    void pulse.getBoundingClientRect();
    pulse.classList.add('firing');
  }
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

function getDeptOpenAnnouncement(deptId) {
  const label = DEPT_OPEN_LABELS[deptId] || `Phòng ${deptId}`;
  return `Đã mở ${label}. Em gửi anh báo cáo Deadline của phòng.`;
}

function syncCommandDockMode(deptId) {
  const inDept = deptId !== 'hub';
  els.commandDockWrap?.classList.toggle('in-dept', inDept);
  const plusIcon = els.quickSuggestBtn?.querySelector('.dock-icon-plus');
  const moonIcon = els.quickSuggestBtn?.querySelector('.dock-icon-moon');
  plusIcon?.classList.toggle('hidden', inDept);
  moonIcon?.classList.toggle('hidden', !inDept);
  els.attachFileBtn?.classList.toggle('hidden', !inDept);
  if (els.textInput) {
    els.textInput.placeholder = inDept ? 'Gửi brief cho Luna...' : 'Hỏi Luna bất cứ điều gì...';
  }
  if (!inDept && state.attachedFiles.length > 0) {
    state.attachedFiles = [];
    renderAttachedFilesBar();
  }
}

function renderAttachedFilesBar() {
  if (!els.attachedFilesBar) return;
  if (!state.attachedFiles.length) {
    els.attachedFilesBar.classList.add('hidden');
    els.attachedFilesBar.innerHTML = '';
    return;
  }
  els.attachedFilesBar.classList.remove('hidden');
  els.attachedFilesBar.innerHTML = state.attachedFiles
    .map(
      (f, idx) => `
      <span class="attached-file-chip">
        📎 ${escapeHtml(f.name)}
        <button type="button" data-rm-file="${idx}" title="Gỡ tệp">✕</button>
      </span>
    `
    )
    .join('');
  els.attachedFilesBar.querySelectorAll('[data-rm-file]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.attachedFiles.splice(Number(btn.dataset.rmFile), 1);
      renderAttachedFilesBar();
    });
  });
}

function triggerDeptFileUpload() {
  els.briefFileInput?.click();
}

function navigateToDepartment(deptId, { instant = false, announce = true, preserveTab = false } = {}) {
  if (!ALL_DEPT_IDS.includes(deptId)) return;
  const wasAnalyticsOpen = Boolean(window.LunaAnalyticsDashboard?.isOpen?.());
  if (wasAnalyticsOpen) {
    window.LunaAnalyticsDashboard.close({ silent: true });
  } else if (deptId !== 'hub' && state.activeDept === deptId && !instant) {
    return;
  }

  els.quickDeptMenu?.classList.add('hidden');

  if (deptId === 'hub') {
    state.activeDept = 'hub';
    syncCommandDockMode('hub');
    els.deptWorkspace.classList.add('hidden');
    els.hubStage.classList.remove('dimmed');
    clearAllIlluminations();
    applyCameraTransform('hub');
    return;
  }

  if (!preserveTab) {
    if (deptId === 'design') state.designTab = 'overview';
    else if (deptId === 'media') state.mediaTab = 'overview';
    else state.otherDeptTab = 'overview';
  }

  const fromAnotherDept = state.activeDept !== 'hub';
  const wasAsleep = !state.isAwake;
  if (wasAsleep) {
    wakeUpLuna({ greet: false });
  }
  state.activeDept = deptId;

  if (fromAnotherDept) {
    els.deptWorkspace.classList.add('hidden');
    els.hubStage.classList.remove('dimmed');
  }

  if (announce) {
    const msg = getDeptOpenAnnouncement(deptId);
    showReplyToast(msg);
    if (state.settings.ttsEnabled) speakText(msg);
  }

  applyCameraTransform('hubWide');

  const startDelay = wasAsleep && !instant ? 340 : fromAnotherDept && !instant ? 160 : 0;

  // STAGE 1: Illuminate the called 3D department + glowing PCB trace next to Luna
  setTimeout(() => {
    if (state.activeDept !== deptId) return;
    clearAllIlluminations();
    fireEnergyPulse(deptId);
    setDepartmentIlluminated(deptId, true);
    renderDepartmentWorkspace(deptId);

    // STAGE 2: Smoothly zoom camera into that 3D department & reveal workspace
    const zoomDelay = instant ? 40 : 580;
    setTimeout(() => {
      if (state.activeDept !== deptId) return;
      applyCameraTransform(deptId);

      const revealDelay = instant ? 60 : 520;
      setTimeout(() => {
        if (state.activeDept !== deptId) return;
        els.hubStage.classList.add('dimmed');
        els.deptWorkspace.classList.remove('hidden');
        syncCommandDockMode(deptId);
      }, revealDelay);
    }, zoomDelay);
  }, startDelay);
}

/* =========================================================
   DEPARTMENT WORKSPACE RENDERERS (UNIFIED SIDEBAR + 3D HERO + DEADLINE)
========================================================= */
const SIDEBAR_ICONS = {
  orders: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3.5" width="14" height="17.5" rx="2.5"/><path d="M9 3.5h6v3H9z"/><line x1="8.5" y1="11" x2="15.5" y2="11"/><line x1="8.5" y1="14.5" x2="15.5" y2="14.5"/><line x1="8.5" y1="18" x2="12.5" y2="18"/></svg>`,
  home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>`,
  overview: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.8"/></svg>`,
  deadline: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="16" rx="2.5"/><line x1="16" y1="2.8" x2="16" y2="6.2"/><line x1="8" y1="2.8" x2="8" y2="6.2"/><line x1="3.5" y1="9.5" x2="20.5" y2="9.5"/><path d="M9 14.5l2 2 4-4"/></svg>`,
  projects: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M21 18.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2h4.6l2.2 2.5H19a2 2 0 0 1 2 2z"/></svg>`,
  library: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4" width="17" height="16" rx="2.5"/><circle cx="8.8" cy="9.2" r="1.6"/><path d="M20.5 15.2l-4.6-4.5L6 20"/></svg>`,
  templates: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 3 2.5 8 12 13 21.5 8 12 3"/><polyline points="2.5 12.5 12 17.5 21.5 12.5"/><polyline points="2.5 17 12 22 21.5 17"/></svg>`,
  voice: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>`,
  brand: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9" r="5.5"/><polyline points="8.6 13.4 7.5 21 12 18.5 16.5 21 15.4 13.4"/></svg>`,
};

const DESIGN_RECENT_PROJECTS = [
  {
    title: 'LOORAN · Mặt nạ',
    thumb: '/assets/thumb-looran-mask.jpg',
    url: 'https://drive.google.com/drive/folders/1HemjZ5hj8b-anxdlx81sw9isJ1sd5lZ5',
  },
  {
    title: 'CHAMY · Thu Đông',
    thumb: '/assets/thumb-chamy.jpg',
    url: 'https://drive.google.com/drive/folders/1HsKB5X7nz0TL-xs49b-3KYtXKW0-qHaH',
  },
  {
    title: 'KENAA · Nhận diện',
    thumb: '/assets/thumb-kenaa-brand.jpg',
    url: 'https://drive.google.com/drive/folders/13Ye2kvHwUmjStXF3HNQ1N4GyCaaQlLgl',
  },
];

const MEDIA_RECENT_PROJECTS = [
  {
    title: 'LOORAN · TVC mặt nạ',
    thumb: '/assets/thumb-looran-tvc.jpg',
    url: 'https://drive.google.com/drive/folders/16-0zlK8BIxOloa-cZW_cq6R62Uf6qvD5',
  },
  {
    title: 'KENAA · Intro logo',
    thumb: '/assets/thumb-kenaa-intro.jpg',
    url: 'https://drive.google.com/drive/folders/13Ye2kvHwUmjStXF3HNQ1N4GyCaaQlLgl',
  },
];

const DEPT_ICONS_EMOJI = {
  marketing: '📣',
  sales: '📈',
  design: '🎨',
  media: '🎬',
  warehouse: '📦',
  operations: '⚙️',
  accounting: '🧮',
  hr: '👥',
};

function normalizeDesignTab(tab) {
  if (tab === 'report' || tab === 'deadline') return 'deadline';
  if (tab === 'studio' || tab === 'library') return 'library';
  if (tab === 'layouts' || tab === 'qa' || tab === 'templates') return 'templates';
  if (tab === 'locks' || tab === 'products' || tab === 'brand') return 'brand';
  if (tab === 'projects') return 'projects';
  return 'overview';
}

function normalizeMediaTab(tab) {
  if (tab === 'report' || tab === 'deadline') return 'deadline';
  if (tab === 'orders' || tab === 'creators' || tab === 'projects') return 'projects';
  if (tab === 'events' || tab === 'library') return 'library';
  if (tab === 'scripts' || tab === 'templates') return 'templates';
  if (tab === 'voice') return 'voice';
  if (tab === 'brand') return 'brand';
  return 'overview';
}

function buildSidebarHtml(navItems, activeTabId) {
  return `
    <aside class="dept-sidebar">
      <button type="button" class="sidebar-home-btn" id="wsBackBtn">
        ${SIDEBAR_ICONS.home}
        <span>Trang chủ</span>
      </button>
      <nav class="dept-nav">
        ${navItems
          .map(
            (item) => `
          <button type="button" class="dept-nav-btn ${activeTabId === item.id ? 'active' : ''}" data-nav-tab="${escapeHtml(item.id)}">
            <span class="dept-nav-btn-left">
              ${SIDEBAR_ICONS[item.icon] || SIDEBAR_ICONS.overview}
              <span>${escapeHtml(item.label)}</span>
            </span>
            ${item.badge ? `<span class="nav-count-badge">${escapeHtml(item.badge)}</span>` : ''}
          </button>
        `
          )
          .join('')}
      </nav>
    </aside>
  `;
}

function buildOverviewDeadlineSectionHtml(teamKey) {
  const report = teamKey === 'design' ? state.larkReports?.design : state.larkReports?.media;
  if (!report) {
    return `
      <section class="dept-deadline-section">
        <div class="dept-sec-head">
          <h2>Báo cáo công việc &amp; Deadline</h2>
        </div>
        <div class="deadline-overview-card"><p>Đang tải dữ liệu báo cáo Deadline từ Lark...</p></div>
      </section>
    `;
  }

  const s = report.stats;
  const isMedia = teamKey === 'media';
  const urgentList = (report.urgentDeadlines || report.items.filter((i) => !i.isDone)).slice(0, 4);
  const urgentTotal = (s.overdueCount || 0) + (s.dueSoonCount || 0);

  return `
    <section class="dept-deadline-section">
      <div class="dept-sec-head">
        <div class="dept-sec-title-wrap">
          <h2>Báo cáo công việc &amp; Deadline</h2>
          <span class="tag-pill">Đồng bộ Lark · ${escapeHtml(report.updatedAt)}</span>
        </div>
        <div style="display:flex;align-items:center;gap:10px;">
          <button type="button" class="chip-btn" data-sync-lark-now="1" title="Đồng bộ dữ liệu mới nhất từ Lark" style="border-color:rgba(16,185,129,0.42);color:#047857;background:#ecfdf5;">
            🔄 Cập nhật Lark
          </button>
          ${
            isMedia
              ? `<button type="button" class="chip-btn" data-open-exec-report="tiktok" style="border-color:rgba(249,115,22,0.42);color:#c2410c;background:#fff2e6;">
                  🎵 Kênh TikTok
                </button>`
              : ''
          }
          <button type="button" class="chip-btn" data-open-exec-report="${escapeHtml(teamKey)}" style="border-color:rgba(249,115,22,0.42);color:#ea580c;background:#fff7ed;">
            📊 Báo cáo Chỉ số
          </button>
          <button type="button" class="dept-sec-link" data-jump-tab="deadline">
            Xem tất cả ${s.total} bài <span>→</span>
          </button>
        </div>
      </div>

      <div class="deadline-overview-card">
        <div class="dl-kpi-strip">
          <div class="dl-kpi-metrics">
            <span class="dl-metric-pill done">✅ Hoàn thành: ${s.completed}/${s.total} (${s.completionRate}%)</span>
            ${
              isMedia
                ? `<span class="dl-metric-pill pending">⏳ Chờ duyệt: ${s.pendingApproval}</span>
                   <span class="dl-metric-pill">🔴 Chưa bắt đầu: ${s.notStarted}</span>`
                : `<span class="dl-metric-pill pending">⏳ Chờ duyệt: ${s.pendingApproval || 0}</span>
                   ${s.inProgress ? `<span class="dl-metric-pill">🔵 Đang làm: ${s.inProgress}</span>` : ''}
                   <span class="dl-metric-pill">🔴 Chưa bắt đầu: ${s.notStarted ?? s.incomplete}</span>`
            }
            ${urgentTotal > 0 ? `<span class="dl-metric-pill urgent">🔥 Cần gấp / Quá hạn: ${urgentTotal}</span>` : ''}
          </div>
          <div class="dl-assignee-chips">
            ${s.byAssignee
              .filter((a) => a.incomplete > 0)
              .map((a) => {
                const label = isMedia && a.pendingApproval
                  ? `${a.name}: ${a.pendingApproval} chờ duyệt`
                  : `${a.name}: còn ${a.incomplete}`;
                return `<button type="button" class="dl-person-chip" data-jump-assignee="${escapeHtml(a.name)}">👤 ${escapeHtml(label)}</button>`;
              })
              .join('')}
          </div>
        </div>

        <div class="qa-bar-track" style="height:7px;">
          <div class="qa-bar-fill" style="width:${s.completionRate}%"></div>
        </div>

        <div class="dl-task-list">
          ${urgentList
            .map((item) => {
              const dlState = item.deadlineState || 'none';
              const dlBadgeText = item.deadline
                ? `${item.deadlineLabel || 'Hạn'} · ${item.deadline}`
                : 'Chưa gắn hạn';
              const linkUrl = item.acceptanceUrl || item.kbUrl || item.refUrl || report.larkUrl;
              const linkLabel = item.acceptanceUrl ? 'Nghiệm thu ↗' : item.kbUrl ? 'KB ↗' : item.refUrl ? 'Ref ↗' : 'Lark ↗';
              return `
                <div class="dl-task-row ${escapeHtml(dlState)}">
                  <div class="dl-task-main">
                    <div class="dl-task-top">
                      <span class="tag-pill code">${escapeHtml(item.id || 'N/A')}</span>
                      <span class="dl-badge ${escapeHtml(dlState)}">⏰ ${escapeHtml(dlBadgeText)}</span>
                      <span class="tag-pill neutral">${escapeHtml(item.assignee)}</span>
                      ${item.driveNote ? `<span class="tag-pill done">📂 Drive 14/12</span>` : ''}
                    </div>
                    <div class="dl-task-title" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</div>
                  </div>
                  <a class="drive-link-btn" href="${escapeHtml(linkUrl)}" target="_blank" rel="noopener">${linkLabel}</a>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    </section>
  `;
}

function buildBrandGuidelineHtml() {
  const looran = state.looran;
  if (!looran) return `<div class="ceramic-card"><p>Đang tải quy chuẩn thương hiệu LOORAN...</p></div>`;
  const b = looran.brand;
  const p = looran.products;
  return `
    <div class="subpage-banner">
      <div>
        <h2>Thương hiệu LOORAN · Quy chuẩn nhận diện &amp; Khóa nguyên bản</h2>
        <p>${escapeHtml(looran.documentTitle)} — ${escapeHtml(looran.author)} (${escapeHtml(looran.version)})</p>
      </div>
      <span class="tag-pill">5 Giá trị · 5 Quy tắc khóa</span>
    </div>
    <div class="grid-2">
      <div class="ceramic-card accent">
        <span class="card-kicker">Định vị thương hiệu</span>
        <h3>${escapeHtml(b.name)} nhìn từ bàn thiết kế &amp; sản xuất</h3>
        <p>${escapeHtml(b.positioning)}</p>
        <div class="value-pills">
          ${b.values.map((v) => `<span class="value-pill">${escapeHtml(v)}</span>`).join('')}
        </div>
      </div>
      <div class="ceramic-card">
        <span class="card-kicker">Câu thương hiệu (Tagline)</span>
        <div class="tagline-quote">“${escapeHtml(b.tagline)}”</div>
        <p><strong>Quy tắc đặt:</strong> ${escapeHtml(b.taglineRule)}</p>
        <p style="margin-top:8px;"><strong>Đối tượng chính:</strong> ${escapeHtml(b.targetAudience)}</p>
        <p style="margin-top:8px;"><strong>🌿 ${escapeHtml(p.heroIngredient.name)}:</strong> ${escapeHtml(p.heroIngredient.rule)}</p>
      </div>
    </div>
    <div class="grid-2">
      ${looran.lockRules
        .map(
          (rule) => `
        <div class="ceramic-card">
          <span class="card-kicker">Bắt buộc giữ nguyên</span>
          <h3>${escapeHtml(rule.title)}</h3>
          <p>${escapeHtml(rule.summary)}</p>
          <ul class="bullet-list">
            ${rule.checks.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}
          </ul>
        </div>
      `
        )
        .join('')}
    </div>
  `;
}

function buildDesignStudioHtml() {
  const st = state.studio;
  return `
    <div class="grid-2">
      <div class="ceramic-card accent">
        <span class="card-kicker">Xưởng Tạo Ảnh AI · Điều khiển ChatGPT / Gemini chuẩn LOORAN</span>
        <h3>Nhập hoặc đọc ý tưởng thiết kế ảnh</h3>
        <textarea id="studioBriefInput" class="studio-textarea" placeholder="Ví dụ: Thiết kế ảnh Serum LOORAN Bước 02 nghiêng theo lá bài, nền trong trẻo...">${escapeHtml(st.brief)}</textarea>
        <div class="studio-controls">
          <select id="studioRatioSelect" class="studio-select">
            <option value="4:5" ${st.ratio === '4:5' ? 'selected' : ''}>4:5 · Feed dọc (1080×1350)</option>
            <option value="9:16" ${st.ratio === '9:16' ? 'selected' : ''}>9:16 · Story / Reels / TikTok</option>
            <option value="1:1" ${st.ratio === '1:1' ? 'selected' : ''}>1:1 · Ảnh vuông</option>
          </select>
          <label class="studio-check">
            <input type="checkbox" id="studioLooranCheck" ${st.applyLooranRules ? 'checked' : ''} />
            <span>Áp dụng khóa nguyên bản LOORAN</span>
          </label>
          <label class="studio-check">
            <input type="checkbox" id="studioAutoSubmitCheck" ${st.autoSubmit ? 'checked' : ''} />
            <span>Tự dán &amp; nhấn Enter</span>
          </label>
        </div>
        <div class="studio-btn-row">
          <button type="button" class="studio-action-btn primary" data-studio-engine="chatgpt-web">🤖 Điều khiển ChatGPT Web</button>
          <button type="button" class="studio-action-btn primary" data-studio-engine="gemini-web">✨ Điều khiển Gemini Web</button>
          <button type="button" class="studio-action-btn" data-studio-engine="api">⚡ Tạo trực tiếp trong Luna (API)</button>
        </div>
        ${st.statusMsg ? `<p style="margin-top:12px;font-size:0.82rem;color:#c2410c;font-weight:600;">${escapeHtml(st.statusMsg)}</p>` : ''}
      </div>

      <div class="ceramic-card">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
          <div>
            <span class="card-kicker">Prompt chuẩn LOORAN đã soạn sẵn</span>
            <h3 style="margin-bottom:0;">Xem / Chỉnh trước khi gửi</h3>
          </div>
          <button type="button" class="chip-btn" id="studioCopyPromptBtn">📋 Copy Prompt</button>
        </div>
        <textarea id="studioPromptPreview" class="studio-textarea" style="min-height:175px;" placeholder="Bấm tạo hoặc gõ ý tưởng để Luna tự soạn prompt chuẩn LOORAN...">${escapeHtml(st.lastPrompt)}</textarea>
        <p style="margin-top:8px;font-size:0.75rem;color:#8a94a6;">
          💡 Mẹo: Khi cần giữ đúng bao bì LOORAN thật, bỏ tích "Tự dán &amp; nhấn Enter", đính kèm ảnh sản phẩm vào ChatGPT/Gemini rồi nhấn <strong>Ctrl+V</strong>!
        </p>
      </div>
    </div>

    ${
      st.gallery.length > 0
        ? `<div class="ceramic-card">
            <span class="card-kicker">Thư viện ảnh AI đã tạo trong Luna</span>
            <h3>Ảnh đã kết xuất (${st.gallery.length})</h3>
            <div class="studio-gallery">
              ${st.gallery
                .map(
                  (img) => `
                <div class="gallery-card">
                  <img src="${escapeHtml(img.url)}" alt="${escapeHtml(img.name)}" />
                  <div class="gallery-card-foot">
                    <span>${escapeHtml(img.name)}</span>
                    <a href="${escapeHtml(img.url)}" download="${escapeHtml(img.name)}">Tải về</a>
                  </div>
                </div>
              `
                )
                .join('')}
            </div>
          </div>`
        : ''
    }
  `;
}

function renderDepartmentWorkspace(deptId) {
  if (deptId === 'design') return renderDesignWorkspace();
  if (deptId === 'media') return renderMediaWorkspace();
  return renderUnifiedOtherDepartmentWorkspace(deptId);
}

function renderDesignWorkspace() {
  const looran = state.looran;
  if (!looran) {
    els.workspaceInner.innerHTML = `<div class="dept-main"><p>Đang tải dữ liệu Phòng Thiết kế...</p></div>`;
    return;
  }

  const activeTab = normalizeDesignTab(state.designTab);
  state.designTab = activeTab;
  const ds = state.larkReports?.design?.stats;

  const navItems = [
    { id: 'overview', icon: 'overview', label: 'Tổng quan' },
    { id: 'deadline', icon: 'deadline', label: 'Báo cáo Deadline', badge: ds ? String(ds.incomplete) : '' },
    { id: 'projects', icon: 'projects', label: 'Dự án' },
    { id: 'library', icon: 'library', label: 'Thư viện' },
    { id: 'templates', icon: 'templates', label: 'Mẫu thiết kế' },
    { id: 'brand', icon: 'brand', label: 'Thương hiệu' },
  ];

  let mainHtml = '';

  if (activeTab === 'overview') {
    mainHtml = `
      <div class="dept-hero-card">
        <div class="dept-hero-copy">
          <h1>Phòng Thiết kế</h1>
          <p>Hôm nay bạn muốn thiết kế gì?</p>
          <div class="dept-hero-actions">
            <button type="button" class="hero-btn-primary" id="heroCreateDesignBtn">
              <span>＋</span> Tạo thiết kế
            </button>
            <button type="button" class="hero-btn-upload" id="heroUploadBtn">
              <span>↑</span> Tải tệp lên
            </button>
          </div>
        </div>
        <div class="dept-hero-art">
          <img src="/assets/hero-design-3d.jpg" alt="Minh họa 3D Phòng Thiết kế" draggable="false" />
        </div>
      </div>

      ${buildOverviewDeadlineSectionHtml('design')}

      <section class="dept-recent-section">
        <div class="dept-sec-head">
          <h2>Dự án gần đây</h2>
          <button type="button" class="dept-sec-link" data-jump-tab="projects">
            Xem tất cả <span>→</span>
          </button>
        </div>
        <div class="recent-projects-grid cols-3">
          ${DESIGN_RECENT_PROJECTS.map(
            (proj) => `
            <a class="recent-proj-card" href="${escapeHtml(proj.url)}" target="_blank" rel="noopener">
              <div class="recent-proj-thumb">
                <img src="${escapeHtml(proj.thumb)}" alt="${escapeHtml(proj.title)}" loading="lazy" />
              </div>
              <div class="recent-proj-foot">
                <strong>${escapeHtml(proj.title)}</strong>
                <span class="recent-proj-dots">•••</span>
              </div>
            </a>
          `
          ).join('')}
        </div>
      </section>
    `;
  } else if (activeTab === 'deadline') {
    mainHtml = `
      <div class="subpage-banner">
        <div>
          <h2>Báo cáo công việc &amp; Deadline · Phòng Thiết kế</h2>
          <p>Theo dõi tiến độ các Order mới từ Google Sheet Content &amp; Order nội bộ Luna (đã ngắt kết nối Lark)</p>
        </div>
        <button type="button" class="hero-btn-primary" id="heroCreateDesignBtn" style="padding:9px 18px;font-size:0.84rem;">＋ Tạo thiết kế AI</button>
      </div>
      ${buildLarkReportHtml('design')}
    `;
  } else if (activeTab === 'projects') {
    const completedItems = (state.larkReports?.design?.items || []).filter((i) => i.isDone).slice(0, 24);
    mainHtml = `
      <div class="subpage-banner">
        <div>
          <h2>Dự án Thiết kế &amp; Ấn phẩm đã nghiệm thu</h2>
          <p>Các bộ nhận diện nổi bật (LOORAN, CHAMY, KENAA) và ấn phẩm đã hoàn thành trên Lark</p>
        </div>
        <button type="button" class="hero-btn-primary" id="heroCreateDesignBtn" style="padding:9px 18px;font-size:0.84rem;">＋ Tạo thiết kế mới</button>
      </div>
      <div class="recent-projects-grid cols-3">
        ${DESIGN_RECENT_PROJECTS.map(
          (proj) => `
          <a class="recent-proj-card" href="${escapeHtml(proj.url)}" target="_blank" rel="noopener">
            <div class="recent-proj-thumb">
              <img src="${escapeHtml(proj.thumb)}" alt="${escapeHtml(proj.title)}" />
            </div>
            <div class="recent-proj-foot">
              <strong>${escapeHtml(proj.title)}</strong>
              <span class="recent-proj-dots">•••</span>
            </div>
          </a>
        `
        ).join('')}
      </div>
      <div class="ceramic-card">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
          <div>
            <span class="card-kicker">Ấn phẩm đã hoàn thành (${ds?.completed || completedItems.length} bài)</span>
            <h3 style="margin-bottom:0;">Danh sách bài đã bàn giao gần nhất</h3>
          </div>
          <button type="button" class="chip-btn" data-jump-tab="deadline">Mở bộ lọc đầy đủ →</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${completedItems
            .map(
              (item) => `
            <div class="work-row">
              <div>
                <strong style="font-size:0.86rem;color:var(--text);">${escapeHtml(item.id)} · ${escapeHtml(item.title)}</strong>
                <div class="work-meta">
                  <span class="tag-pill done">Xong</span>
                  <span class="tag-pill">${escapeHtml(item.assignee)}</span>
                  ${item.deadline ? `<span class="tag-pill neutral">📅 ${escapeHtml(item.deadline)}</span>` : ''}
                </div>
              </div>
              ${
                item.acceptanceUrl
                  ? `<a class="drive-link-btn" href="${escapeHtml(item.acceptanceUrl)}" target="_blank" rel="noopener">Nghiệm thu ↗</a>`
                  : `<span class="tag-pill done">Đã chốt</span>`
              }
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `;
  } else if (activeTab === 'library') {
    const p = looran.products;
    const designExtra = state.driveData?.designExtra?.folders || [];
    mainHtml = `
      <div class="subpage-banner">
        <div>
          <h2>Thư viện Google Drive THIẾT KẾ &amp; Xưởng Tạo Ảnh AI</h2>
          <p>Đồng bộ My Drive (${escapeHtml(state.driveMeta?.account || 'marketing.looranjsc@gmail.com')} · Cập nhật 14/12/2026)</p>
        </div>
        <button type="button" class="hero-btn-upload" id="heroUploadBtn" style="padding:8px 16px;font-size:0.82rem;">↑ Tải tệp tham khảo</button>
      </div>
      ${buildDesignStudioHtml()}
      ${
        designExtra.length
          ? `<div class="ceramic-card">
              <span class="card-kicker">Đồng bộ trực tiếp từ My Drive · Thư mục THIẾT KẾ</span>
              <h3>Tài nguyên &amp; Thư mục nhân sự Thiết kế (${designExtra.length})</h3>
              <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px;">
                ${designExtra
                  .map(
                    (f) => `
                  <div class="work-row">
                    <div>
                      <strong style="font-size:0.86rem;color:var(--text);">📂 ${escapeHtml(f.title)}</strong>
                      <div class="work-meta"><span class="tag-pill">${escapeHtml(f.tag)}</span></div>
                    </div>
                    <a class="drive-link-btn" href="${escapeHtml(f.url)}" target="_blank" rel="noopener">Mở Drive ↗</a>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>`
          : ''
      }
      <div class="grid-3">
        ${p.groups
          .map(
            (g) => `
          <div class="ceramic-card">
            <span class="card-kicker">Nhóm sản phẩm ${escapeHtml(g.code)}</span>
            <h3>${escapeHtml(g.name)}</h3>
            <ul class="bullet-list">
              ${g.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
            </ul>
            <p style="margin-top:10px;font-size:0.78rem;"><strong>Quy cách:</strong> ${escapeHtml(g.packaging)}</p>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  } else if (activeTab === 'templates') {
    const checklist = looran.checklist || [];
    const done = checklist.filter((i) => i.checked).length;
    const pct = checklist.length ? Math.round((done / checklist.length) * 100) : 0;

    mainHtml = `
      <div class="subpage-banner">
        <div>
          <h2>Mẫu thiết kế chuẩn &amp; Phiếu duyệt giao file (QA)</h2>
          <p>Bố cục Bộ lá bài +4, Serum Bước 02, Kem dưỡng Bước 03, Giỏ hàng Pastel &amp; Chiến dịch 12.12</p>
        </div>
        <span class="tag-pill">4:5 Feed · 9:16 Story</span>
      </div>
      <div class="grid-3">
        ${looran.delivery.formats
          .map(
            (f) => `
          <div class="ceramic-card">
            <span class="card-kicker">${escapeHtml(f.label)}</span>
            <h3>${escapeHtml(f.ratio)} · ${escapeHtml(f.size)}</h3>
            <p>${escapeHtml(f.note)}</p>
          </div>
        `
          )
          .join('')}
      </div>
      <div class="grid-2">
        ${looran.layouts
          .map(
            (lay) => `
          <div class="ceramic-card">
            <span class="card-kicker">${escapeHtml(lay.group)}</span>
            <h3>${escapeHtml(lay.title)}</h3>
            <p>${escapeHtml(lay.summary)}</p>
            <p style="margin-top:10px;padding-top:10px;border-top:1px solid rgba(148,163,184,0.18);">
              <strong>Lưu ý kiểm tra:</strong> ${escapeHtml(lay.rules)}
            </p>
          </div>
        `
          )
          .join('')}
      </div>
      <div class="ceramic-card accent">
        <div class="qa-progress-wrap">
          <div>
            <span class="card-kicker">Trang 06 · Phiếu duyệt 5 mục trước khi giao file</span>
            <h3 style="margin-bottom:0;">Tiến độ rà soát: ${done}/${checklist.length} (${pct}%)</h3>
          </div>
          <button type="button" class="chip-btn" id="qaResetBtn">Đặt lại</button>
        </div>
        <div class="qa-bar-track" style="margin-bottom:14px;">
          <div class="qa-bar-fill" style="width:${pct}%"></div>
        </div>
        <div class="qa-list">
          ${checklist
            .map(
              (item, idx) => `
            <label class="qa-item ${item.checked ? 'checked' : ''}">
              <input type="checkbox" data-qa-id="${escapeHtml(item.id)}" ${item.checked ? 'checked' : ''} />
              <span><strong>Mục ${idx + 1}:</strong> ${escapeHtml(item.text)}</span>
            </label>
          `
            )
            .join('')}
        </div>
      </div>
    `;
  } else if (activeTab === 'voice') {
    const vs = state.voiceStudio;
    const latest = vs.latestItem || vs.history[0] || null;
    mainHtml = `
      <div class="subpage-banner">
        <div>
          <h2>🎙️ Xưởng Chuyển Đổi Voice MP3 sang Giọng của Luna</h2>
          <p>Tải lên file ghi âm (.MP3, .WAV, .M4A) — Luna tự nghe lời thoại và xuất file âm thanh 48kHz bằng giọng nhân bản gốc của Luna</p>
        </div>
        <span class="tag-pill">Giọng Luna Nhân Bản · 48kHz</span>
      </div>

      <div class="grid-2">
        <div class="ceramic-card accent">
          <span class="card-kicker">Bước 1 · Tải file thu âm gốc lên</span>
          <h3>Chọn hoặc kéo thả file MP3 / WAV / M4A</h3>
          <input type="file" id="voiceMp3Input" class="hidden" accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm" />
          <div class="voice-dropzone" id="voiceDropzone">
            <div class="voice-dropzone-ico">${vs.isConverting ? '⏳' : '🎙️'}</div>
            <strong style="font-size:0.95rem;color:var(--text);">
              ${vs.isConverting ? 'Đang nghe file &amp; chuyển sang giọng Luna...' : 'Nhấn để chọn file MP3 hoặc kéo thả vào đây'}
            </strong>
            <span style="font-size:0.78rem;color:var(--text-secondary);">
              Hỗ trợ .MP3, .WAV, .M4A, .OGG (tối đa 25MB) — Tự động bóc tách tiếng Việt &amp; lồng tiếng Luna
            </span>
          </div>
          ${
            vs.statusMsg
              ? `<p style="margin-top:12px;font-size:0.83rem;font-weight:700;color:${vs.statusMsg.startsWith('Lỗi') ? '#dc2626' : '#c2410c'};">${escapeHtml(vs.statusMsg)}</p>`
              : ''
          }
        </div>

        <div class="ceramic-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
            <div>
              <span class="card-kicker">Bước 2 · Lời thoại &amp; Kết xuất Audio Giọng Luna</span>
              <h3 style="margin-bottom:0;">Chỉnh sửa lời thoại hoặc nhập văn bản trực tiếp</h3>
            </div>
          </div>
          <textarea id="voiceTranscriptInput" class="studio-textarea" style="min-height:115px;" placeholder="Lời thoại bóc tách từ file MP3 sẽ hiện ở đây (hoặc anh Hiếu có thể gõ/dán kịch bản bất kỳ để xuất file voice Luna)...">${escapeHtml(vs.transcript || latest?.transcript || '')}</textarea>
          <div class="studio-btn-row">
            <button type="button" class="studio-action-btn primary" id="voiceRegenBtn" ${vs.isConverting ? 'disabled' : ''}>
              ${vs.isConverting ? '⏳ Đang tạo giọng Luna...' : '✨ Xuất file Audio Giọng Luna'}
            </button>
            ${
              latest
                ? `<a class="studio-action-btn" href="${escapeHtml(latest.url)}" download="${escapeHtml(latest.fileName)}">⬇️ Tải về (${escapeHtml(latest.durationSec ? latest.durationSec + 's' : 'WAV')})</a>`
                : ''
            }
          </div>
          ${
            latest
              ? `<div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--border);">
                  <div style="display:flex;align-items:center;justify-content:space-between;font-size:0.76rem;color:var(--text-secondary);font-weight:700;">
                    <span>🔊 Bản thu giọng Luna mới nhất: ${escapeHtml(latest.originalName)}</span>
                    <span>${latest.durationSec ? `${latest.durationSec}s` : ''}</span>
                  </div>
                  <audio controls class="voice-audio-player" src="${escapeHtml(latest.url)}"></audio>
                </div>`
              : ''
          }
        </div>
      </div>

      ${
        vs.history.length > 0
          ? `<div class="ceramic-card">
              <span class="card-kicker">Lịch sử file Voice đã chuyển đổi (${vs.history.length})</span>
              <h3>Danh sách bản thu giọng Luna sẵn sàng tải về dựng video</h3>
              <div style="display:flex;flex-direction:column;gap:10px;margin-top:10px;">
                ${vs.history
                  .map(
                    (item) => `
                  <div class="work-row" style="flex-wrap:wrap;">
                    <div style="flex:1;min-width:240px;">
                      <strong style="font-size:0.86rem;color:var(--text);">🎙️ ${escapeHtml(item.originalName)} → ${escapeHtml(item.fileName)}</strong>
                      <p style="font-size:0.78rem;color:var(--text-secondary);margin-top:3px;">“${escapeHtml(item.transcript)}”</p>
                    </div>
                    <div style="display:flex;align-items:center;gap:10px;">
                      <audio controls style="height:34px;width:220px;" src="${escapeHtml(item.url)}"></audio>
                      <a class="drive-link-btn" href="${escapeHtml(item.url)}" download="${escapeHtml(item.fileName)}">⬇️ Tải về</a>
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>`
          : ''
      }
    `;
  } else if (activeTab === 'brand') {
    mainHtml = buildBrandGuidelineHtml();
  }

  els.workspaceInner.innerHTML = `
    ${buildSidebarHtml(navItems, activeTab)}
    <div class="dept-main">
      <div class="dept-canvas">
        ${activeTab === 'overview' ? buildDeptZaloDigestHtml('design') : ''}
        ${mainHtml}
      </div>
    </div>
  `;

  els.workspaceInner.querySelector('#wsBackBtn')?.addEventListener('click', () => navigateToDepartment('hub'));
  els.workspaceInner.querySelectorAll('[data-nav-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.designTab = btn.dataset.navTab;
      renderDesignWorkspace();
    });
  });
  els.workspaceInner.querySelectorAll('[data-jump-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.designTab = btn.dataset.jumpTab;
      renderDesignWorkspace();
    });
  });
  els.workspaceInner.querySelectorAll('[data-jump-assignee]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.designReport.assigneeFilter = btn.dataset.jumpAssignee;
      state.designReport.statusFilter = 'incomplete';
      state.designTab = 'deadline';
      renderDesignWorkspace();
    });
  });
  els.workspaceInner.querySelector('#heroCreateDesignBtn')?.addEventListener('click', () => {
    state.designTab = 'library';
    renderDesignWorkspace();
    setTimeout(() => document.getElementById('studioBriefInput')?.focus(), 40);
  });
  els.workspaceInner.querySelector('#heroUploadBtn')?.addEventListener('click', triggerDeptFileUpload);

  els.workspaceInner.querySelectorAll('input[data-qa-id]').forEach((cb) => {
    cb.addEventListener('change', async () => toggleQaItem(cb.dataset.qaId, cb.checked));
  });
  els.workspaceInner.querySelector('#qaResetBtn')?.addEventListener('click', async () => toggleQaItem('reset_all', false));
  bindLarkReportEvents('design');
  bindDesignStudioEvents();
}

function bindDesignStudioEvents() {
  const briefEl = els.workspaceInner.querySelector('#studioBriefInput');
  const ratioEl = els.workspaceInner.querySelector('#studioRatioSelect');
  const looranEl = els.workspaceInner.querySelector('#studioLooranCheck');
  const autoEl = els.workspaceInner.querySelector('#studioAutoSubmitCheck');
  const promptEl = els.workspaceInner.querySelector('#studioPromptPreview');
  if (!briefEl && !promptEl) return;

  const syncStudioState = () => {
    if (briefEl) state.studio.brief = briefEl.value;
    if (ratioEl) state.studio.ratio = ratioEl.value;
    if (looranEl) state.studio.applyLooranRules = looranEl.checked;
    if (autoEl) state.studio.autoSubmit = autoEl.checked;
    if (promptEl) state.studio.lastPrompt = promptEl.value;
  };

  briefEl?.addEventListener('input', syncStudioState);
  ratioEl?.addEventListener('change', syncStudioState);
  looranEl?.addEventListener('change', syncStudioState);
  autoEl?.addEventListener('change', syncStudioState);
  promptEl?.addEventListener('input', syncStudioState);

  els.workspaceInner.querySelector('#studioCopyPromptBtn')?.addEventListener('click', async () => {
    syncStudioState();
    let textToCopy = state.studio.lastPrompt.trim();
    if (!textToCopy) {
      const r = await fetch('/api/design/prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brief: state.studio.brief,
          ratio: state.studio.ratio,
          applyLooranRules: state.studio.applyLooranRules,
        }),
      }).then((x) => x.json());
      textToCopy = r.prompt || '';
      state.studio.lastPrompt = textToCopy;
      if (promptEl) promptEl.value = textToCopy;
    }
    try {
      await navigator.clipboard.writeText(textToCopy);
      state.studio.statusMsg = 'Đã copy prompt chuẩn LOORAN vào Clipboard!';
      renderDesignWorkspace();
    } catch {
      state.studio.statusMsg = 'Bạn có thể bôi đen ô Prompt bên phải và nhấn Ctrl+C.';
      renderDesignWorkspace();
    }
  });

  els.workspaceInner.querySelectorAll('[data-studio-engine]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      syncStudioState();
      const engine = btn.dataset.studioEngine;
      state.studio.statusMsg = 'Đang gửi lệnh thiết kế ảnh...';
      renderDesignWorkspace();
      try {
        const res = await fetch('/api/design/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            brief: state.studio.brief,
            ratio: state.studio.ratio,
            applyLooranRules: state.studio.applyLooranRules,
            autoSubmit: state.studio.autoSubmit,
            engine,
            customPrompt: state.studio.lastPrompt,
          }),
        });
        const data = await res.json();
        if (data.prompt) state.studio.lastPrompt = data.prompt;
        if (Array.isArray(data.gallery)) state.studio.gallery = data.gallery;
        state.studio.statusMsg = data.ok ? data.message : data.error || 'Không thể thực hiện yêu cầu.';
        renderDesignWorkspace();
        showReplyToast(state.studio.statusMsg);
        if (state.settings.ttsEnabled) speakText(state.studio.statusMsg);
      } catch (err) {
        state.studio.statusMsg = `Lỗi: ${err.message}`;
        renderDesignWorkspace();
      }
    });
  });
}

async function toggleQaItem(id, checked) {
  try {
    const res = await fetch('/api/departments/design/checklist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, checked }),
    });
    const data = await res.json();
    if (data.ok && state.looran) {
      state.looran.checklist = data.checklist;
      renderDesignWorkspace();
    }
  } catch (err) {
    console.error('Lỗi cập nhật QA checklist:', err);
  }
}

function renderMediaWorkspace() {
  const m = state.media;
  if (!m) {
    els.workspaceInner.innerHTML = `<div class="dept-main"><p>Đang tải kho dữ liệu Phòng Media...</p></div>`;
    return;
  }

  const activeTab = normalizeMediaTab(state.mediaTab);
  state.mediaTab = activeTab;
  const ms = state.larkReports?.media?.stats;

  const navItems = [
    { id: 'overview', icon: 'overview', label: 'Tổng quan' },
    { id: 'deadline', icon: 'deadline', label: 'Báo cáo Deadline', badge: ms ? String(ms.incomplete) : '' },
    { id: 'voice', icon: 'voice', label: 'Chuyển giọng Luna', badge: state.voiceStudio.history.length ? String(state.voiceStudio.history.length) : '' },
    { id: 'projects', icon: 'projects', label: 'Dự án' },
    { id: 'library', icon: 'library', label: 'Thư viện' },
    { id: 'templates', icon: 'templates', label: 'Mẫu video' },
    { id: 'brand', icon: 'brand', label: 'Thương hiệu' },
  ];

  let mainHtml = '';

  if (activeTab === 'overview') {
    mainHtml = `
      <div class="dept-hero-card">
        <div class="dept-hero-copy">
          <h1>Phòng Media</h1>
          <p>Hôm nay bạn muốn dựng video gì?</p>
          <div class="dept-hero-actions">
            <button type="button" class="hero-btn-primary" id="heroCreateVideoBtn">
              <span>＋</span> Tạo video
            </button>
            <button type="button" class="hero-btn-upload" id="heroVoiceConvertBtn">
              <span>🎙️</span> Chuyển MP3 → Giọng Luna
            </button>
            <button type="button" class="hero-btn-upload" id="heroUploadBtn">
              <span>↑</span> Tải tệp lên
            </button>
          </div>
        </div>
        <div class="dept-hero-art">
          <img src="/assets/hero-media-3d.jpg" alt="Minh họa 3D Phòng Media" draggable="false" />
        </div>
      </div>

      ${buildOverviewDeadlineSectionHtml('media')}

      <section class="dept-recent-section">
        <div class="dept-sec-head">
          <h2>Dự án gần đây</h2>
          <button type="button" class="dept-sec-link" data-jump-tab="projects">
            Xem tất cả <span>→</span>
          </button>
        </div>
        <div class="recent-projects-grid cols-2">
          ${MEDIA_RECENT_PROJECTS.map(
            (proj) => `
            <a class="recent-proj-card" href="${escapeHtml(proj.url)}" target="_blank" rel="noopener">
              <div class="recent-proj-thumb">
                <img src="${escapeHtml(proj.thumb)}" alt="${escapeHtml(proj.title)}" loading="lazy" />
              </div>
              <div class="recent-proj-foot">
                <strong>${escapeHtml(proj.title)}</strong>
                <span class="recent-proj-dots">•••</span>
              </div>
            </a>
          `
          ).join('')}
        </div>
      </section>
    `;
  } else if (activeTab === 'deadline') {
    mainHtml = `
      <div class="subpage-banner">
        <div>
          <h2>Báo cáo công việc &amp; Deadline · Phòng Media</h2>
          <p>Theo dõi tiến độ các Order video/motion mới từ Google Sheet Content &amp; Order nội bộ Luna (đã ngắt kết nối Lark)</p>
        </div>
        <a class="drive-link-btn" href="${escapeHtml(m.driveUrl)}" target="_blank" rel="noopener">📂 Mở Drive Media ↗</a>
      </div>
      ${buildLarkReportHtml('media')}
    `;
  } else if (activeTab === 'projects') {
    const q = state.mediaSearch.trim().toLowerCase();
    const flattened = [];
    for (const c of m.creators) {
      if (state.mediaCreatorFilter !== 'all' && state.mediaCreatorFilter !== c.id) continue;
      for (const w of c.works) {
        if (!q || w.title.toLowerCase().includes(q) || w.tag.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)) {
          flattened.push({ ...w, creatorName: c.name, creatorId: c.id });
        }
      }
    }

    mainHtml = `
      <div class="subpage-banner">
        <div>
          <h2>Dự án Video đã sản xuất &amp; Bảng ORDER - MEDIA</h2>
          <p>Đồng bộ Google Drive (${escapeHtml(m.owner)}) — Hiếu · Quang Anh · Thành Ánh (${m.orders?.length || 13} Order gốc)</p>
        </div>
        <a class="drive-link-btn" href="${escapeHtml(m.orderSheetUrl)}" target="_blank" rel="noopener">📊 Mở Sheet ORDER ↗</a>
      </div>

      <div class="media-filter-bar">
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          <button type="button" class="filter-pill-btn ${state.mediaCreatorFilter === 'all' ? 'active' : ''}" data-cfilter="all">Tất cả nhân sự</button>
          ${m.creators
            .map(
              (c) =>
                `<button type="button" class="filter-pill-btn ${state.mediaCreatorFilter === c.id ? 'active' : ''}" data-cfilter="${escapeHtml(c.id)}">${escapeHtml(c.name)}</button>`
            )
            .join('')}
        </div>
        <input type="text" id="mediaSearchInput" class="media-search-input" placeholder="Tìm video (diếp cá, kenaa, claude, 20/10...)" value="${escapeHtml(state.mediaSearch)}" />
      </div>

      <div style="display:flex;flex-direction:column;gap:8px;">
        ${
          flattened.length === 0
            ? `<div class="ceramic-card"><p>Không tìm thấy video nào khớp với "${escapeHtml(state.mediaSearch)}".</p></div>`
            : flattened
                .map(
                  (item) => `
                <div class="work-row">
                  <div>
                    <strong style="font-size:0.88rem;color:var(--text);">${escapeHtml(item.title)}</strong>
                    <div class="work-meta">
                      <span class="tag-pill">${escapeHtml(item.creatorName)}</span>
                      <span class="tag-pill neutral">${escapeHtml(item.tag)}</span>
                      <span style="font-size:0.74rem;color:var(--text-muted);font-weight:600;">📅 ${escapeHtml(item.date)}</span>
                    </div>
                  </div>
                  <a class="drive-link-btn" href="${escapeHtml(item.url)}" target="_blank" rel="noopener">Mở trên Drive ↗</a>
                </div>
              `
                )
                .join('')
        }
      </div>

      <div class="dept-sec-head" style="margin-top:8px;">
        <h2>Bảng ORDER - MEDIA (${m.orders?.length || 0} kịch bản đặt hàng)</h2>
      </div>
      <div class="grid-2">
        ${m.orders
          .map(
            (o) => `
          <div class="ceramic-card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
              <span class="card-kicker" style="margin-bottom:0;">#${o.stt} · ${escapeHtml(o.type)} (${escapeHtml(o.duration)} · ${escapeHtml(o.ratio)})</span>
              <span class="tag-pill ${o.status.includes('Đã hoàn thành') ? 'done' : ''}">${escapeHtml(o.status)}</span>
            </div>
            <h3>${escapeHtml(o.title)}</h3>
            <p>${escapeHtml(o.visual)}</p>
            <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;">
              <span style="font-size:0.75rem;color:var(--text-muted);font-weight:700;">Order: ${escapeHtml(o.requester)} · Hạn: ${escapeHtml(o.deadline)}</span>
              ${o.refUrl ? `<a class="drive-link-btn" href="${escapeHtml(o.refUrl)}" target="_blank" rel="noopener">Mở Ref ↗</a>` : ''}
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  } else if (activeTab === 'library') {
    const st = m.summaryStats;
    mainHtml = `
      <div class="subpage-banner">
        <div>
          <h2>Thư viện Tư liệu Quay chụp AI, Sự kiện &amp; Google Drive</h2>
          <p>Kho source quay gốc, hình ảnh sự kiện Kenaa Summit, HVNH, IPCR và nhân vật AI</p>
        </div>
        <div style="display:flex;gap:8px;">
          <button type="button" class="hero-btn-upload" id="heroUploadBtn" style="padding:8px 16px;font-size:0.82rem;">↑ Tải tệp lên</button>
          <a class="drive-link-btn" href="${escapeHtml(m.driveUrl)}" target="_blank" rel="noopener">📂 Thư mục Gốc ↗</a>
        </div>
      </div>

      <div class="grid-4">
        <div class="stat-card"><span>Thư mục dự án trên Drive</span><strong>${st.totalFolders} thư mục</strong></div>
        <div class="stat-card"><span>Bảng ORDER &amp; Kịch bản</span><strong>${st.totalOrders} Order · ${st.totalScripts || 15} KB</strong></div>
        <div class="stat-card"><span>Sản phẩm Video Final</span><strong>${escapeHtml(st.completedVideos)}</strong></div>
        <div class="stat-card"><span>Tư liệu Sự kiện &amp; AI</span><strong>${escapeHtml(st.eventPhotos)}</strong></div>
      </div>

      ${
        (state.driveData?.mediaExtra?.folders || []).length
          ? `<div class="ceramic-card accent">
              <span class="card-kicker">Mới đồng bộ từ My Drive · 14/12/2026</span>
              <h3>Video mới xuất &amp; Dự án Phần mềm AI Media</h3>
              <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px;">
                ${(state.driveData.mediaExtra.folders || [])
                  .map(
                    (f) => `
                  <div class="work-row">
                    <div>
                      <strong style="font-size:0.86rem;color:var(--text);">🎬 ${escapeHtml(f.title)}</strong>
                      <div class="work-meta"><span class="tag-pill">${escapeHtml(f.tag)}</span></div>
                    </div>
                    <a class="drive-link-btn" href="${escapeHtml(f.url)}" target="_blank" rel="noopener">Mở Drive ↗</a>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>`
          : ''
      }

      <div class="grid-2">
        ${m.shootsAndEvents
          .map(
            (ev) => `
          <div class="ceramic-card">
            <span class="card-kicker">📅 ${escapeHtml(ev.date)}</span>
            <h3>${escapeHtml(ev.title)}</h3>
            <p>${escapeHtml(ev.summary)}</p>
            <div style="margin-top:12px;display:flex;flex-wrap:wrap;gap:8px;">
              <a class="drive-link-btn" href="${escapeHtml(ev.url)}" target="_blank" rel="noopener">📂 Mở thư mục Drive ↗</a>
              ${ev.finalUrl ? `<a class="drive-link-btn" href="${escapeHtml(ev.finalUrl)}" target="_blank" rel="noopener">🎬 Mở Video Final ↗</a>` : ''}
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  } else if (activeTab === 'templates') {
    const sc = m.scriptsAndClaims || { forbiddenClaims: [], safePhrases: [], scripts: [] };
    mainHtml = `
      <div class="subpage-banner">
        <div>
          <h2>Mẫu Video · 15 Kịch bản chuẩn &amp; Quy tắc kiểm soát Claim</h2>
          <p>Khung kịch bản TVC / TikTok / Motion và ranh giới ngôn từ khoa học LOORAN</p>
        </div>
        <a class="drive-link-btn" href="${escapeHtml(sc.docUrl)}" target="_blank" rel="noopener">📝 Mở Google Doc 15 Kịch Bản ↗</a>
      </div>

      <div class="grid-2">
        <div class="ceramic-card accent">
          <span class="card-kicker">⚠️ Cụm từ &amp; Hình ảnh CẤM dùng khi dựng video</span>
          <h3>Tránh vi phạm Claim y khoa</h3>
          <ul class="bullet-list">
            ${sc.forbiddenClaims.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}
          </ul>
        </div>
        <div class="ceramic-card">
          <span class="card-kicker">✅ Cụm từ an toàn &amp; đúng định vị LOORAN</span>
          <h3>Cách diễn đạt khuyến nghị</h3>
          <ul class="bullet-list">
            ${sc.safePhrases.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}
          </ul>
        </div>
      </div>

      <div class="grid-2">
        ${sc.scripts
          .map(
            (kb) => `
          <div class="ceramic-card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
              <span class="card-kicker" style="margin-bottom:0;">${escapeHtml(kb.code)} · ${escapeHtml(kb.pillar)}</span>
              <span class="tag-pill neutral">${escapeHtml(kb.duration)}</span>
            </div>
            <h3>${escapeHtml(kb.title)}</h3>
            <p style="color:#c2410c;font-weight:600;margin-bottom:6px;">Hook: ${escapeHtml(kb.hook)}</p>
            <p>${escapeHtml(kb.keyPoints)}</p>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  } else if (activeTab === 'voice') {
    const vs = state.voiceStudio;
    const latest = vs.latestItem || vs.history[0] || null;
    mainHtml = `
      <div class="subpage-banner">
        <div>
          <h2>🎙️ Xưởng Chuyển Đổi Voice MP3 sang Giọng của Luna</h2>
          <p>Tải lên file ghi âm (.MP3, .WAV, .M4A) — Luna tự nghe lời thoại và xuất file âm thanh 48kHz bằng giọng nhân bản gốc của Luna</p>
        </div>
        <span class="tag-pill">Giọng Luna Nhân Bản · 48kHz</span>
      </div>

      <div class="grid-2">
        <div class="ceramic-card accent">
          <span class="card-kicker">Bước 1 · Tải file thu âm gốc lên</span>
          <h3>Chọn hoặc kéo thả file MP3 / WAV / M4A</h3>
          <input type="file" id="voiceMp3Input" class="hidden" accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm" />
          <div class="voice-dropzone" id="voiceDropzone">
            <div class="voice-dropzone-ico">${vs.isConverting ? '⏳' : '🎙️'}</div>
            <strong style="font-size:0.95rem;color:var(--text);">
              ${vs.isConverting ? 'Đang nghe file &amp; chuyển sang giọng Luna...' : 'Nhấn để chọn file MP3 hoặc kéo thả vào đây'}
            </strong>
            <span style="font-size:0.78rem;color:var(--text-secondary);">
              Hỗ trợ .MP3, .WAV, .M4A, .OGG (tối đa 25MB) — Tự động bóc tách tiếng Việt &amp; lồng tiếng Luna
            </span>
          </div>
          ${
            vs.statusMsg
              ? `<p style="margin-top:12px;font-size:0.83rem;font-weight:700;color:${vs.statusMsg.startsWith('Lỗi') ? '#dc2626' : '#c2410c'};">${escapeHtml(vs.statusMsg)}</p>`
              : ''
          }
        </div>

        <div class="ceramic-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
            <div>
              <span class="card-kicker">Bước 2 · Lời thoại &amp; Kết xuất Audio Giọng Luna</span>
              <h3 style="margin-bottom:0;">Chỉnh sửa lời thoại hoặc nhập văn bản trực tiếp</h3>
            </div>
          </div>
          <textarea id="voiceTranscriptInput" class="studio-textarea" style="min-height:115px;" placeholder="Lời thoại bóc tách từ file MP3 sẽ hiện ở đây (hoặc anh Hiếu có thể gõ/dán kịch bản bất kỳ để xuất file voice Luna)...">${escapeHtml(vs.transcript || latest?.transcript || '')}</textarea>
          <div class="studio-btn-row">
            <button type="button" class="studio-action-btn primary" id="voiceRegenBtn" ${vs.isConverting ? 'disabled' : ''}>
              ${vs.isConverting ? '⏳ Đang tạo giọng Luna...' : '✨ Xuất file Audio Giọng Luna'}
            </button>
            ${
              latest
                ? `<a class="studio-action-btn" href="${escapeHtml(latest.url)}" download="${escapeHtml(latest.fileName)}">⬇️ Tải về (${escapeHtml(latest.durationSec ? latest.durationSec + 's' : 'WAV')})</a>`
                : ''
            }
          </div>
          ${
            latest
              ? `<div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--border);">
                  <div style="display:flex;align-items:center;justify-content:space-between;font-size:0.76rem;color:var(--text-secondary);font-weight:700;">
                    <span>🔊 Bản thu giọng Luna mới nhất: ${escapeHtml(latest.originalName)}</span>
                    <span>${latest.durationSec ? `${latest.durationSec}s` : ''}</span>
                  </div>
                  <audio controls class="voice-audio-player" src="${escapeHtml(latest.url)}"></audio>
                </div>`
              : ''
          }
        </div>
      </div>

      ${
        vs.history.length > 0
          ? `<div class="ceramic-card">
              <span class="card-kicker">Lịch sử file Voice đã chuyển đổi (${vs.history.length})</span>
              <h3>Danh sách bản thu giọng Luna sẵn sàng tải về dựng video</h3>
              <div style="display:flex;flex-direction:column;gap:10px;margin-top:10px;">
                ${vs.history
                  .map(
                    (item) => `
                  <div class="work-row" style="flex-wrap:wrap;">
                    <div style="flex:1;min-width:240px;">
                      <strong style="font-size:0.86rem;color:var(--text);">🎙️ ${escapeHtml(item.originalName)} → ${escapeHtml(item.fileName)}</strong>
                      <p style="font-size:0.78rem;color:var(--text-secondary);margin-top:3px;">“${escapeHtml(item.transcript)}”</p>
                    </div>
                    <div style="display:flex;align-items:center;gap:10px;">
                      <audio controls style="height:34px;width:220px;" src="${escapeHtml(item.url)}"></audio>
                      <a class="drive-link-btn" href="${escapeHtml(item.url)}" download="${escapeHtml(item.fileName)}">⬇️ Tải về</a>
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>`
          : ''
      }
    `;
  } else if (activeTab === 'brand') {
    mainHtml = buildBrandGuidelineHtml();
  }

  els.workspaceInner.innerHTML = `
    ${buildSidebarHtml(navItems, activeTab)}
    <div class="dept-main">
      <div class="dept-canvas">
        ${activeTab === 'overview' ? buildDeptZaloDigestHtml('media') : ''}
        ${mainHtml}
      </div>
    </div>
  `;

  els.workspaceInner.querySelector('#wsBackBtn')?.addEventListener('click', () => navigateToDepartment('hub'));
  els.workspaceInner.querySelectorAll('[data-nav-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mediaTab = btn.dataset.navTab;
      renderMediaWorkspace();
    });
  });
  els.workspaceInner.querySelectorAll('[data-jump-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mediaTab = btn.dataset.jumpTab;
      renderMediaWorkspace();
    });
  });
  els.workspaceInner.querySelectorAll('[data-jump-assignee]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mediaReport.assigneeFilter = btn.dataset.jumpAssignee;
      state.mediaReport.statusFilter = 'incomplete';
      state.mediaTab = 'deadline';
      renderMediaWorkspace();
    });
  });
  els.workspaceInner.querySelector('#heroCreateVideoBtn')?.addEventListener('click', () => {
    if (els.textInput) {
      els.textInput.value = 'Lên brief dựng video 9:16 cho LOORAN: ';
      els.textInput.focus();
    }
  });
  els.workspaceInner.querySelector('#heroVoiceConvertBtn')?.addEventListener('click', () => {
    state.mediaTab = 'voice';
    renderMediaWorkspace();
  });
  els.workspaceInner.querySelector('#heroUploadBtn')?.addEventListener('click', triggerDeptFileUpload);
  bindVoiceStudioEvents();

  els.workspaceInner.querySelectorAll('[data-cfilter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mediaCreatorFilter = btn.dataset.cfilter;
      renderMediaWorkspace();
    });
  });
  const searchEl = els.workspaceInner.querySelector('#mediaSearchInput');
  searchEl?.addEventListener('input', () => {
    state.mediaSearch = searchEl.value;
    const pos = searchEl.selectionStart;
    renderMediaWorkspace();
    const nextEl = els.workspaceInner.querySelector('#mediaSearchInput');
    if (nextEl) {
      nextEl.focus();
      nextEl.setSelectionRange(pos, pos);
    }
  });
  bindLarkReportEvents('media');
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Không đọc được tệp âm thanh.'));
    reader.readAsDataURL(file);
  });
}

async function runMp3ToLunaVoiceFile(file) {
  if (!file || state.voiceStudio.isConverting) return;
  stopSpeaking();
  state.mediaTab = 'voice';
  if (state.activeDept !== 'media') {
    navigateToDepartment('media', { instant: true, announce: false, preserveTab: true });
  }
  state.voiceStudio.isConverting = true;
  state.voiceStudio.fileName = file.name;
  state.voiceStudio.statusMsg = `Đang nghe file "${file.name}" và chuyển sang giọng nữ Sài Gòn của Luna...`;
  renderMediaWorkspace();

  try {
    const dataUrl = await readFileAsDataUrl(file);
    const res = await fetch('/api/voice/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: file.name,
        mimeType: file.type || 'audio/mp3',
        audioBase64: dataUrl,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || 'Lỗi chuyển đổi giọng nói.');

    state.voiceStudio.latestItem = data.item;
    state.voiceStudio.transcript = data.item.transcript || '';
    state.voiceStudio.history = data.items || state.voiceStudio.history;
    state.voiceStudio.statusMsg = `✅ Đã chuyển "${file.name}" sang giọng Luna thành công (${data.item.durationSec || ''}s)!`;
    showReplyToast(state.voiceStudio.statusMsg);
  } catch (err) {
    state.voiceStudio.statusMsg = `Lỗi: ${err.message}`;
    showReplyToast(state.voiceStudio.statusMsg);
  } finally {
    state.voiceStudio.isConverting = false;
    if (state.activeDept === 'media') renderMediaWorkspace();
  }
}

function bindVoiceStudioEvents() {
  const dropzone = els.workspaceInner.querySelector('#voiceDropzone');
  const fileInput = els.workspaceInner.querySelector('#voiceMp3Input');
  const trInput = els.workspaceInner.querySelector('#voiceTranscriptInput');
  const regenBtn = els.workspaceInner.querySelector('#voiceRegenBtn');

  if (trInput) {
    trInput.addEventListener('input', () => {
      state.voiceStudio.transcript = trInput.value;
    });
  }

  dropzone?.addEventListener('click', () => {
    if (!state.voiceStudio.isConverting) fileInput?.click();
  });

  dropzone?.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('dragover');
  });
  dropzone?.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
  dropzone?.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    const f = e.dataTransfer?.files?.[0];
    if (f) runMp3ToLunaVoiceFile(f);
  });

  fileInput?.addEventListener('change', () => {
    const f = fileInput.files?.[0];
    fileInput.value = '';
    if (f) runMp3ToLunaVoiceFile(f);
  });

  regenBtn?.addEventListener('click', async () => {
    const text = (trInput?.value || state.voiceStudio.transcript || '').trim();
    if (!text) {
      state.voiceStudio.statusMsg = 'Lỗi: Vui lòng chọn file MP3 hoặc nhập nội dung lời thoại ở ô trên.';
      renderMediaWorkspace();
      return;
    }
    state.voiceStudio.isConverting = true;
    state.voiceStudio.transcript = text;
    state.voiceStudio.statusMsg = 'Đang kết xuất file âm thanh bằng giọng của Luna...';
    renderMediaWorkspace();
    try {
      const res = await fetch('/api/voice/convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: state.voiceStudio.fileName || 'kich_ban_luna.mp3',
          customTranscript: text,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Không thể kết xuất giọng Luna.');
      state.voiceStudio.latestItem = data.item;
      state.voiceStudio.history = data.items || state.voiceStudio.history;
      state.voiceStudio.statusMsg = `✅ Đã xuất file Audio giọng Luna (${data.item.durationSec || ''}s) sẵn sàng tải về!`;
      showReplyToast(state.voiceStudio.statusMsg);
    } catch (err) {
      state.voiceStudio.statusMsg = `Lỗi: ${err.message}`;
    } finally {
      state.voiceStudio.isConverting = false;
      renderMediaWorkspace();
    }
  });
}

function buildLarkReportHtml(teamKey) {
  const report = teamKey === 'design' ? state.larkReports?.design : state.larkReports?.media;
  const filterState = teamKey === 'design' ? state.designReport : state.mediaReport;

  if (!report) {
    return `<div class="ceramic-card"><p>Đang tải dữ liệu báo cáo Lark...</p></div>`;
  }

  const s = report.stats;
  const isMedia = teamKey === 'media';
  const q = filterState.search.trim().toLowerCase();

  let filtered = report.items.filter((item) => {
    if (filterState.statusFilter === 'incomplete' && item.isDone) return false;
    if (filterState.statusFilter === 'completed' && !item.isDone) return false;
    if (filterState.statusFilter === 'pending' && !item.isPending) return false;
    if (filterState.statusFilter === 'in_progress' && !item.isInProgress) return false;
    if (filterState.statusFilter === 'not_started' && (item.isDone || item.isPending || item.isInProgress)) return false;
    if (filterState.assigneeFilter !== 'all' && item.assignee !== filterState.assigneeFilter) return false;
    if (q) {
      const hay = `${item.id} ${item.title} ${item.assignee} ${item.requester} ${item.deadline} ${item.sourceTask}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (filterState.statusFilter === 'all' || filterState.statusFilter === 'incomplete') {
    filtered = [...filtered].sort((a, b) => {
      if (a.isDone !== b.isDone) return Number(a.isDone) - Number(b.isDone);
      return (a.deadlineTs || Infinity) - (b.deadlineTs || Infinity);
    });
  }

  const otherTeamLabel = isMedia ? '🎨 Xem Báo cáo Phòng Thiết kế →' : '🎬 Xem Báo cáo Phòng Media →';
  const otherTeamId = isMedia ? 'design' : 'media';

  return `
    <div class="grid-4">
      <div class="stat-card">
        <span>Tổng ấn phẩm trên Lark</span>
        <strong>${s.total} bài</strong>
      </div>
      <div class="stat-card success">
        <span>Đã hoàn thành (Xong)</span>
        <strong>${s.completed} (${s.completionRate}%)</strong>
      </div>
      <div class="stat-card warn">
        <span>Chưa hoàn thành</span>
        <strong>${s.incomplete} bài</strong>
      </div>
      <div class="stat-card danger">
        <span>${
          isMedia
            ? `Chờ duyệt: ${s.pendingApproval} · Chưa giao: ${s.unassigned}`
            : `Chờ duyệt: ${s.pendingApproval || 0} · Đang làm: ${s.inProgress || 0}`
        }</span>
        <strong>${s.notStarted ?? s.incomplete} chưa bắt đầu</strong>
      </div>
    </div>

    <div class="ceramic-card accent">
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px;">
        <div>
          <span class="card-kicker">Đồng bộ Sheet Content &amp; Order nội bộ (${escapeHtml(report.updatedAt)})</span>
          <h3 style="margin-bottom:0;">Tỷ lệ hoàn thành ${escapeHtml(report.team)}: ${s.completed}/${s.total} ấn phẩm (${s.completionRate}%)</h3>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <button type="button" class="chip-btn" data-sync-lark-now="1" style="border-color:rgba(16,185,129,0.45);color:#047857;background:#ecfdf5;">🔄 Đồng bộ Sheet Content ngay</button>
          <button type="button" class="chip-btn" data-switch-report="${otherTeamId}">${otherTeamLabel}</button>
          <a class="drive-link-btn" href="${escapeHtml(report.larkUrl)}" target="_blank" rel="noopener">📗 Mở Sheet Content ↗</a>
        </div>
      </div>
      <div class="qa-bar-track">
        <div class="qa-bar-fill" style="width:${s.completionRate}%"></div>
      </div>
    </div>

    <div class="assignee-grid">
      ${s.byAssignee
        .map((a) => {
          const isSel = filterState.assigneeFilter === a.name;
          const subDetail = isMedia
            ? a.pendingApproval
              ? `${a.completed}/${a.total} xong · ${a.pendingApproval} chờ duyệt`
              : `${a.completed}/${a.total} xong · còn ${a.incomplete}`
            : `${a.completed}/${a.total} xong · còn ${a.incomplete}`;
          return `
            <div class="assignee-card ${isSel ? 'selected' : ''}" data-lark-assignee="${escapeHtml(a.name)}" title="Bấm để lọc theo ${escapeHtml(a.name)}">
              <h4>👤 ${escapeHtml(a.name)}</h4>
              <div class="assignee-nums">
                <span>${escapeHtml(subDetail)}</span>
                <strong>${a.rate}%</strong>
              </div>
              <div class="mini-bar-track">
                <div class="mini-bar-fill" style="width:${a.rate}%"></div>
              </div>
            </div>
          `;
        })
        .join('')}
    </div>

    <div class="media-filter-bar">
      <div style="display:flex;flex-wrap:wrap;gap:6px;">
        <button type="button" class="filter-pill-btn ${filterState.statusFilter === 'incomplete' ? 'active' : ''}" data-lark-status="incomplete">⚠️ Chưa hoàn thành (${s.incomplete})</button>
        ${
          s.pendingApproval
            ? `<button type="button" class="filter-pill-btn ${filterState.statusFilter === 'pending' ? 'active' : ''}" data-lark-status="pending">⏳ Chờ duyệt (${s.pendingApproval})</button>`
            : ''
        }
        ${
          s.inProgress
            ? `<button type="button" class="filter-pill-btn ${filterState.statusFilter === 'in_progress' ? 'active' : ''}" data-lark-status="in_progress">🔵 Đang tiến hành (${s.inProgress})</button>`
            : ''
        }
        <button type="button" class="filter-pill-btn ${filterState.statusFilter === 'not_started' ? 'active' : ''}" data-lark-status="not_started">🔴 Chưa bắt đầu (${s.notStarted ?? s.incomplete})</button>
        <button type="button" class="filter-pill-btn ${filterState.statusFilter === 'completed' ? 'active' : ''}" data-lark-status="completed">✅ Đã hoàn thành (${s.completed})</button>
        <button type="button" class="filter-pill-btn ${filterState.statusFilter === 'all' ? 'active' : ''}" data-lark-status="all">Tất cả (${s.total})</button>
        ${
          filterState.assigneeFilter !== 'all'
            ? `<button type="button" class="chip-btn" data-lark-assignee="all">✕ Bỏ lọc: ${escapeHtml(filterState.assigneeFilter)}</button>`
            : ''
        }
      </div>
      <input type="text" id="larkSearchInput" class="media-search-input" placeholder="Tìm mã ${isMedia ? 'MD' : 'DS'}, tiêu đề, deadline..." value="${escapeHtml(filterState.search)}" />
    </div>

    <div style="display:flex;flex-direction:column;gap:9px;">
      ${
        filtered.length === 0
          ? `<div class="ceramic-card"><p>Không có ấn phẩm nào khớp với bộ lọc hiện tại.</p></div>`
          : filtered
              .map((item) => {
                const statusClass = item.isDone ? 'done' : item.isPending ? 'warn' : 'pending-start';
                const dlState = item.deadlineState || 'none';
                return `
                  <div class="lark-item-card ${item.isDone ? 'done' : 'incomplete'}">
                    <div style="flex:1;min-width:0;">
                      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:7px;margin-bottom:4px;">
                        <span class="tag-pill code">${escapeHtml(item.id || 'N/A')}</span>
                        <span class="tag-pill ${statusClass}">${escapeHtml(item.status)}</span>
                        <span class="tag-pill">${escapeHtml(item.assignee)}</span>
                        ${!item.isDone && item.deadlineLabel ? `<span class="dl-badge ${escapeHtml(dlState)}">${escapeHtml(item.deadlineLabel)}</span>` : ''}
                        ${item.type ? `<span class="tag-pill neutral">${escapeHtml(item.type)}</span>` : ''}
                      </div>
                      <div class="lark-item-title">${escapeHtml(item.title)}</div>
                      ${item.briefPreview ? `<div class="lark-brief-preview">${escapeHtml(item.briefPreview)}</div>` : ''}
                      <div class="work-meta" style="margin-top:6px;font-size:0.74rem;color:var(--text-muted);font-weight:600;">
                        ${item.deadline ? `<span>⏰ Deadline: <strong style="color:var(--text);">${escapeHtml(item.deadline)}</strong></span>` : '<span>⏰ Chưa gắn deadline</span>'}
                        ${item.requester ? `<span>· Order: ${escapeHtml(item.requester)}</span>` : ''}
                        ${item.sourceTask ? `<span>· Nguồn: ${escapeHtml(item.sourceTask)}</span>` : ''}
                      </div>
                    </div>
                    <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end;">
                      ${
                        item.id
                          ? `<button type="button" class="drive-link-btn" data-lark-send-chatgpt="${escapeHtml(item.id)}" style="background:#fff7ed;border-color:rgba(249,115,22,0.45);color:#ea580c;cursor:pointer;">🤖 Làm trên ChatGPT ↗</button>`
                          : ''
                      }
                      ${item.acceptanceUrl ? `<a class="drive-link-btn" href="${escapeHtml(item.acceptanceUrl)}" target="_blank" rel="noopener">Nghiệm thu ↗</a>` : ''}
                      ${item.kbUrl ? `<a class="drive-link-btn" href="${escapeHtml(item.kbUrl)}" target="_blank" rel="noopener">KB / Link ↗</a>` : ''}
                      ${item.refUrl && !item.acceptanceUrl ? `<a class="drive-link-btn" href="${escapeHtml(item.refUrl)}" target="_blank" rel="noopener">Ref ↗</a>` : ''}
                    </div>
                  </div>
                `;
              })
              .join('')
      }
    </div>
  `;
}

function bindLarkReportEvents(teamKey) {
  const filterState = teamKey === 'design' ? state.designReport : state.mediaReport;
  const rerender = () => (teamKey === 'design' ? renderDesignWorkspace() : renderMediaWorkspace());

  els.workspaceInner.querySelectorAll('[data-lark-status]').forEach((btn) => {
    btn.addEventListener('click', () => {
      filterState.statusFilter = btn.dataset.larkStatus;
      rerender();
    });
  });

  els.workspaceInner.querySelectorAll('[data-lark-assignee]').forEach((el) => {
    el.addEventListener('click', () => {
      const val = el.dataset.larkAssignee;
      filterState.assigneeFilter = filterState.assigneeFilter === val ? 'all' : val;
      rerender();
    });
  });

  els.workspaceInner.querySelectorAll('[data-switch-report]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetDept = btn.dataset.switchReport;
      if (targetDept === 'design') state.designTab = 'deadline';
      if (targetDept === 'media') state.mediaTab = 'deadline';
      navigateToDepartment(targetDept, { preserveTab: true });
    });
  });

  const searchInput = els.workspaceInner.querySelector('#larkSearchInput');
  searchInput?.addEventListener('input', () => {
    filterState.search = searchInput.value;
    const pos = searchInput.selectionStart;
    rerender();
    const nextEl = els.workspaceInner.querySelector('#larkSearchInput');
    if (nextEl) {
      nextEl.focus();
      nextEl.setSelectionRange(pos, pos);
    }
  });
}

function renderOperationsWorkspace() {
  return renderUnifiedOtherDepartmentWorkspace('operations');
}

function renderUnifiedOtherDepartmentWorkspace(deptId) {
  const dept = state.departments.find((d) => d.id === deptId) || {
    id: deptId,
    name: deptId,
    subtitle: 'Phòng ban trong hệ sinh thái Luna',
    description: 'Sẵn sàng tiếp nhận công việc, báo cáo Deadline và tài liệu bàn giao.',
    quickPrompts: [],
  };

  const activeRems = (state.reminders || []).filter((r) => !r.done);
  const driveDept = state.driveData?.[deptId] || null;
  const driveDeadlines = driveDept?.deadlines || [];
  const totalBadgeCount = driveDeadlines.length + activeRems.length;
  const activeTab = state.otherDeptTab || 'overview';
  const ico = DEPT_ICONS_EMOJI[deptId] || '🏢';

  const navItems = [
    { id: 'overview', icon: 'overview', label: 'Tổng quan' },
    { id: 'deadline', icon: 'deadline', label: 'Báo cáo Deadline', badge: String(totalBadgeCount) },
    ...(deptId === 'marketing'
      ? [{
          id: 'orders',
          icon: 'orders',
          label: 'Order nội bộ',
          badge: String((state.larkReports?.design?.stats?.incomplete || 0) + (state.larkReports?.media?.stats?.incomplete || 0)),
        }]
      : []),
    { id: 'projects', icon: 'projects', label: 'Tài liệu Drive' },
    { id: 'templates', icon: 'templates', label: 'Quy trình' },
    { id: 'brand', icon: 'brand', label: 'Thương hiệu' },
  ];

  const opsTiles =
    deptId === 'operations'
      ? `
      <div class="dept-sec-head"><h2>Tiện ích Điều khiển Hệ thống Windows</h2></div>
      <div class="grid-3">
        ${[
          { ico: '💻', title: 'Thông tin máy & Pin', sub: 'Xem giờ, RAM & pin', cmd: 'Xem thông tin máy tính' },
          { ico: '📸', title: 'Chụp ảnh màn hình', sub: 'Lưu nhanh vào Screenshots', cmd: 'Chụp màn hình' },
          { ico: '🔊', title: 'Tăng âm lượng', sub: 'Tăng loa +10%', cmd: 'Tăng âm lượng' },
          { ico: '🌤️', title: 'Thời tiết TP.HCM', sub: 'Dự báo trực tiếp', cmd: 'Thời tiết ở Hồ Chí Minh' },
          { ico: '📰', title: 'Điểm tin mới nhất', sub: '5 tin tức nổi bật', cmd: 'Đọc tin tức mới nhất' },
          { ico: '📝', title: 'Mở Notepad', sub: 'Ghi chú nhanh trên Windows', cmd: 'Mở Notepad' },
        ]
          .map(
            (t) => `
          <button type="button" class="action-tile" data-cmd="${escapeHtml(t.cmd)}">
            <span class="tile-ico">${t.ico}</span>
            <span><strong>${escapeHtml(t.title)}</strong><small>${escapeHtml(t.sub)}</small></span>
          </button>
        `
          )
          .join('')}
      </div>
    `
      : '';

  const kpiPillsHtml = driveDept?.kpis?.length
    ? driveDept.kpis
        .map((k) => `<span class="dl-metric-pill ${escapeHtml(k.state || '')}">${escapeHtml(k.label)}: <strong>${escapeHtml(k.value)}</strong></span>`)
        .join('')
    : `<span class="dl-metric-pill done">✅ Trạng thái: Đang trực tuyến</span>`;

  const driveDeadlineRowsHtml = driveDeadlines
    .map(
      (item) => `
      <div class="dl-task-row ${escapeHtml(item.deadlineState || 'upcoming')}">
        <div class="dl-task-main">
          <div class="dl-task-top">
            <span class="tag-pill code">${escapeHtml(item.code)}</span>
            <span class="dl-badge ${escapeHtml(item.deadlineState || 'upcoming')}">⏰ ${escapeHtml(item.deadlineLabel)} · ${escapeHtml(item.deadline)}</span>
            <span class="tag-pill neutral">${escapeHtml(item.assignee)}</span>
          </div>
          <div class="dl-task-title" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</div>
        </div>
        ${item.url ? `<a class="drive-link-btn" href="${escapeHtml(item.url)}" target="_blank" rel="noopener">Drive ↗</a>` : ''}
      </div>
    `
    )
    .join('');

  const reminderRowsHtml = activeRems
    .map((r) => {
      const due = new Date(r.dueAt).toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
      });
      return `
        <div class="rem-row">
          <div><strong>${escapeHtml(r.title)}</strong><small>⏰ Nhắc hẹn: ${due}</small></div>
          <button type="button" class="rem-del" data-del-rem="${escapeHtml(r.id)}" title="Đánh dấu xong">✕</button>
        </div>
      `;
    })
    .join('');

  const deadlineCardHtml = `
    <section class="dept-deadline-section">
      <div class="dept-sec-head">
        <div class="dept-sec-title-wrap">
          <h2>Báo cáo công việc &amp; Deadline · Phòng ${escapeHtml(dept.name)}</h2>
          <span class="tag-pill">Đồng bộ My Drive · ${escapeHtml(state.driveMeta?.syncedAt || '14/12/2026')}</span>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          ${
            deptId === 'marketing'
              ? `<button type="button" class="chip-btn" data-open-exec-report="tiktok" style="border-color:rgba(249,115,22,0.42);color:#c2410c;background:#fff2e6;">
                  🎵 Kênh TikTok @looran
                </button>`
              : ''
          }
          <button type="button" class="chip-btn" data-open-exec-report="${escapeHtml(deptId)}" style="border-color:rgba(249,115,22,0.42);color:#ea580c;background:#fff7ed;">
            📊 Báo cáo Chỉ số
          </button>
          <button type="button" class="chip-btn" data-cmd="Nhắc tôi sau 15 phút kiểm tra tiến độ Phòng ${escapeHtml(dept.name)}">＋ Thêm nhắc việc</button>
        </div>
      </div>
      <div class="deadline-overview-card">
        <div class="dl-kpi-strip">
          <div class="dl-kpi-metrics">
            ${kpiPillsHtml}
          </div>
          ${
            driveDept?.masterFolderUrl
              ? `<a class="drive-link-btn" href="${escapeHtml(driveDept.masterFolderUrl)}" target="_blank" rel="noopener">📂 Mở Drive Phòng ${escapeHtml(dept.name)} ↗</a>`
              : ''
          }
        </div>
        ${driveDeadlines.length ? `<div class="dl-task-list">${driveDeadlineRowsHtml}</div>` : ''}
        ${reminderRowsHtml ? `<div style="display:flex;flex-direction:column;gap:8px;">${reminderRowsHtml}</div>` : ''}
      </div>
    </section>
  `;

  const driveFilesSectionHtml = driveDept?.files?.length
    ? `
      <section class="dept-recent-section">
        <div class="dept-sec-head">
          <h2>Tài liệu &amp; Thư mục đã đồng bộ từ Google Drive (${driveDept.files.length})</h2>
          ${
            driveDept.masterFolderUrl
              ? `<a class="dept-sec-link" href="${escapeHtml(driveDept.masterFolderUrl)}" target="_blank" rel="noopener">Mở thư mục gốc <span>→</span></a>`
              : ''
          }
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${driveDept.files
            .map(
              (f) => `
            <div class="work-row">
              <div>
                <strong style="font-size:0.88rem;color:var(--text);">📄 ${escapeHtml(f.title)}</strong>
                <div class="work-meta">
                  <span class="tag-pill">${escapeHtml(f.tag)}</span>
                  <span class="tag-pill neutral">marketing.looranjsc@gmail.com</span>
                </div>
              </div>
              <a class="drive-link-btn" href="${escapeHtml(f.url)}" target="_blank" rel="noopener">Mở trên Drive ↗</a>
            </div>
          `
            )
            .join('')}
        </div>
      </section>
    `
    : '';

  const highlightsCardHtml = driveDept?.highlights?.length
    ? `
      <div class="ceramic-card accent">
        <span class="card-kicker">Tổng hợp dữ liệu thực tế trên Google Drive (${escapeHtml(state.driveMeta?.company || 'SOLMIRA · LOORAN')})</span>
        <h3>Điểm nhấn &amp; Quy chế trọng tâm Phòng ${escapeHtml(dept.name)}</h3>
        <ul class="bullet-list">
          ${driveDept.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
        </ul>
      </div>
    `
    : '';

  let mainHtml = '';
  if (activeTab === 'orders' && deptId === 'marketing') {
    mainHtml = '<div class="oh-embed" id="orderHubMount"></div>';
  } else if (activeTab === 'brand') {
    mainHtml = buildBrandGuidelineHtml();
  } else if (activeTab === 'deadline') {
    mainHtml = `${deadlineCardHtml} ${highlightsCardHtml}`;
  } else if (activeTab === 'projects') {
    mainHtml = `${driveFilesSectionHtml} ${highlightsCardHtml}`;
  } else if (activeTab === 'templates') {
    mainHtml = `
      ${highlightsCardHtml}
      <div class="ceramic-card">
        <span class="card-kicker">Gợi ý lệnh giọng nói nhanh với Luna</span>
        <h3>Tra cứu &amp; Điều hành Phòng ${escapeHtml(dept.name)}</h3>
        <p>${escapeHtml(dept.description)}</p>
        ${
          dept.quickPrompts?.length
            ? `<div class="prompt-bar" style="margin-top:12px;">
                ${dept.quickPrompts
                  .map((q) => `<button type="button" class="prompt-chip" data-prompt="${escapeHtml(q)}">🎙️ ${escapeHtml(q)}</button>`)
                  .join('')}
              </div>`
            : ''
        }
      </div>
    `;
  } else {
    mainHtml = `
      <div class="dept-hero-card">
        <div class="dept-hero-copy">
          <h1>Phòng ${escapeHtml(dept.name)}</h1>
          <p>${escapeHtml(driveDept?.heroSubtitle || dept.subtitle)}</p>
          <div class="dept-hero-actions">
            <button type="button" class="hero-btn-primary" id="heroAssignBtn">
              <span>＋</span> Giao việc mới
            </button>
            <button type="button" class="hero-btn-upload" id="heroUploadBtn">
              <span>↑</span> Tải tệp lên
            </button>
          </div>
        </div>
        <div class="dept-hero-art">
          <div class="dept-hero-generic-art">
            <div class="generic-3d-pedestal">${ico}</div>
            <div class="generic-3d-trace"></div>
            <div class="generic-3d-chip">🌙</div>
          </div>
        </div>
      </div>

      ${buildDeptZaloDigestHtml(deptId)}
      ${deadlineCardHtml}
      ${opsTiles}
      ${highlightsCardHtml}
      ${driveFilesSectionHtml}
    `;
  }

  els.workspaceInner.innerHTML = `
    ${buildSidebarHtml(navItems, activeTab)}
    <div class="dept-main">
      <div class="dept-canvas">
        ${mainHtml}
      </div>
    </div>
  `;

  els.workspaceInner.querySelector('#wsBackBtn')?.addEventListener('click', () => navigateToDepartment('hub'));
  if (activeTab === 'orders' && deptId === 'marketing') {
    els.workspaceInner.querySelector('.dept-main')?.classList.add('oh-mode');
    els.workspaceInner.querySelector('.dept-canvas')?.classList.add('oh-mode');
    window.LunaOrderHub?.mount(els.workspaceInner.querySelector('#orderHubMount'), state.orderHubTable);
    state.orderHubTable = null;
  } else {
    window.LunaOrderHub?.unmount?.();
  }
  els.workspaceInner.querySelectorAll('[data-nav-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.otherDeptTab = btn.dataset.navTab;
      renderUnifiedOtherDepartmentWorkspace(deptId);
    });
  });
  els.workspaceInner.querySelector('#heroAssignBtn')?.addEventListener('click', () => {
    if (els.textInput) {
      els.textInput.value = `Đặt deadline cho Phòng ${dept.name}: `;
      els.textInput.focus();
    }
  });
  els.workspaceInner.querySelector('#heroUploadBtn')?.addEventListener('click', triggerDeptFileUpload);
  els.workspaceInner.querySelectorAll('[data-prompt]').forEach((btn) => {
    btn.addEventListener('click', () => sendMessage(btn.dataset.prompt));
  });
  els.workspaceInner.querySelectorAll('[data-cmd]').forEach((btn) => {
    btn.addEventListener('click', () => sendMessage(btn.dataset.cmd));
  });
  els.workspaceInner.querySelectorAll('[data-del-rem]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const res = await fetch(`/api/reminders/${btn.dataset.delRem}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.reminders) {
        state.reminders = data.reminders;
        renderUnifiedOtherDepartmentWorkspace(deptId);
      }
    });
  });
}

/* =========================================================
   VOICE TTS ENGINE — GUARANTEED VIETNAMESE FEMALE VOICE
========================================================= */
function stopSpeaking() {
  if (state.currentAudio) {
    try {
      state.currentAudio.pause();
      state.currentAudio.currentTime = 0;
    } catch {
      // ignore
    }
    state.currentAudio = null;
  }
  if (state.currentAudioUrl) {
    URL.revokeObjectURL(state.currentAudioUrl);
    state.currentAudioUrl = null;
  }
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function parseClientElevenVoiceId(raw) {
  const s = String(raw || '').trim();
  if (!s) return 'WFDoCi084FlAxSbpBEfC';
  const m = s.match(/voices\/([A-Za-z0-9]{15,30})/) || s.match(/voiceId=([A-Za-z0-9]{15,30})/);
  return m ? m[1] : s;
}

async function speakText(text, previewOverrides = null) {
  const clean = String(text || '').trim();
  if (!clean) return;
  stopSpeaking();

  const engine = previewOverrides?.engine || state.settings.ttsEngine || 'luna-clone';
  const geminiTtsVoice = previewOverrides?.geminiTtsVoice || state.settings.geminiTtsVoice || 'Zephyr';
  const elevenlabsVoiceId = parseClientElevenVoiceId(
    previewOverrides?.elevenlabsVoiceId || state.settings.elevenlabsVoiceId || 'WFDoCi084FlAxSbpBEfC'
  );
  const elevenlabsModel = previewOverrides?.elevenlabsModel || state.settings.elevenlabsModel || 'eleven_flash_v2_5';
  const elevenlabsApiKey = previewOverrides?.elevenlabsApiKey || undefined;
  const fptVoice = previewOverrides?.fptVoice || state.settings.fptVoice || 'linhsan';
  const strictPreview = Boolean(previewOverrides?.strictPreview);

  // Primary: Server-side Expressive Southern Vietnamese Female Audio (ElevenLabs Saigon Lily / Gemini / FPT)
  try {
    setVoiceStatus('Luna đang nói...', 'speaking');
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: clean,
        engine,
        geminiTtsVoice,
        elevenlabsApiKey,
        elevenlabsVoiceId,
        elevenlabsModel,
        fptVoice,
        strictPreview,
      }),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `HTTP ${res.status}`);
    }

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    state.currentAudioUrl = url;

    const audio = new Audio(url);
    audio.playbackRate = Number(state.settings.ttsRate || 1.0);
    state.currentAudio = audio;

    audio.onended = () => {
      stopSpeaking();
      setVoiceStatus(state.wakeMode ? 'Chờ "Hey Luna"' : '', 'idle');
    };
    audio.onerror = () => {
      stopSpeaking();
      setVoiceStatus('', 'idle');
    };
    await audio.play();
    return;
  } catch (err) {
    if (strictPreview) {
      setVoiceStatus('', 'idle');
      if (els.elevenlabsKeyStatus) {
        els.elevenlabsKeyStatus.textContent = `⚠️ ${err.message}`;
        els.elevenlabsKeyStatus.style.color = '#dc2626';
      }
      showReplyToast(`⚠️ ${err.message}`);
      return;
    }
    console.warn('[TTS] Server female TTS failed, fallback browser:', err.message);
  }

  // Fallback: Browser Web Speech API (explicitly excluding Windows male "Microsoft An" / "NamMinh")
  if (!('speechSynthesis' in window)) return;
  const spokenText = clean
    .replace(/@?looran\.official\b/gi, 'Lô Rừn chấm official')
    .replace(/@?\blooran\b/gi, 'Lô Rừn');
  const utter = new SpeechSynthesisUtterance(spokenText);
  utter.lang = 'vi-VN';
  utter.rate = Number(state.settings.ttsRate || 1.02);
  utter.pitch = 1.15;

  const voices = window.speechSynthesis.getVoices();
  const viVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('vi'));
  const isMale = (n) => /microsoft\s*an\b|namminh|nam minh|\bmale\b|\bman\b/i.test(n);
  const femaleVi = viVoices.filter((v) => !isMale(v.name));
  const chosen =
    femaleVi.find((v) => /hoaimy|hoài my|google\s*tiếng việt|linh|mai|ngọc/i.test(v.name)) ||
    femaleVi[0];
  if (chosen) utter.voice = chosen;

  utter.onstart = () => setVoiceStatus('Luna đang nói...', 'speaking');
  utter.onend = () => setVoiceStatus(state.wakeMode ? 'Chờ "Hey Luna"' : '', 'idle');
  utter.onerror = () => setVoiceStatus('', 'idle');
  window.speechSynthesis.speak(utter);
}

/* =========================================================
   CHAT & SPEECH RECOGNITION
========================================================= */
function addMessage(role, text, actions = []) {
  const div = document.createElement('div');
  div.className = `msg ${role}`;
  let html = `<div>${escapeHtml(text).replace(/\n/g, '<br>')}</div>`;
  if (actions.length > 0) {
    html += `<div class="tool-badges">${actions
      .map((a) => `<span class="tool-badge">⚡ ${escapeHtml(a.tool)}</span>`)
      .join('')}</div>`;
  }
  div.innerHTML = html;
  els.chatMessages.appendChild(div);
  els.chatMessages.scrollTop = els.chatMessages.scrollHeight;

  state.msgCount += 1;
  els.msgCountBadge.textContent = String(state.msgCount);
  els.msgCountBadge.classList.remove('hidden');
}

function applyFreshLarkReports(freshReports) {
  if (!freshReports) return;
  state.larkReports = freshReports;
  if (state.larkReports?.design?.stats) {
    const ds = state.larkReports.design.stats;
    const tag = document.getElementById('designHubTag');
    if (tag) tag.textContent = `${ds.completed}/${ds.total}`;
  }
  if (state.larkReports?.media?.stats) {
    const ms = state.larkReports.media.stats;
    const tag = document.getElementById('mediaHubTag');
    if (tag) tag.textContent = `${ms.completed}/${ms.total}`;
  }
  if (state.activeDept === 'design') renderDesignWorkspace();
  if (state.activeDept === 'media') renderMediaWorkspace();
  window.LunaAnalyticsDashboard?.refreshIfOpen?.();
}

async function triggerManualLarkSync(btnEl = null) {
  const origText = btnEl?.textContent;
  if (btnEl) btnEl.textContent = '⏳ Đang đồng bộ...';
  try {
    const res = await fetch('/api/lark/sync', { method: 'POST' });
    const data = await res.json();
    if (data.reports) applyFreshLarkReports(data.reports);
    if (data.reply) {
      showReplyToast(data.reply);
      if (state.settings.ttsEnabled) speakText(data.reply);
    }
  } catch (err) {
    showReplyToast(`⚠️ Không thể đồng bộ Lark: ${err.message}`);
  } finally {
    if (btnEl && origText) btnEl.textContent = origText;
  }
}

async function handleLarkCsvFileImport(csvFile) {
  try {
    const csvText = await csvFile.text();
    const res = await fetch('/api/lark/upload-csv', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csvText, fileName: csvFile.name }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || 'Lỗi nhập file CSV Lark');
    if (data.reports) applyFreshLarkReports(data.reports);
    showReplyToast(data.message);
    if (state.settings.ttsEnabled) speakText(data.message);
  } catch (err) {
    showReplyToast(`⚠️ ${err.message}`);
  }
}

function showReplyToast(text, actionLink = null) {
  els.liveReplyText.textContent = text;
  let extBtn = document.getElementById('toastExtLaunchLink');
  if (actionLink?.url) {
    if (!extBtn) {
      extBtn = document.createElement('a');
      extBtn.id = 'toastExtLaunchLink';
      extBtn.target = '_blank';
      extBtn.rel = 'noopener';
      extBtn.className = 'toast-link';
      extBtn.style.cssText = 'background:#f97316;color:#fff;padding:4px 11px;border-radius:999px;text-decoration:none;font-weight:700;white-space:nowrap;';
      els.liveReplyToast.insertBefore(extBtn, els.toastOpenChatBtn);
    }
    extBtn.href = actionLink.url;
    extBtn.textContent = actionLink.label || '🚀 Mở AI ↗';
    extBtn.style.display = 'inline-block';
  } else if (extBtn) {
    extBtn.style.display = 'none';
  }
  els.liveReplyToast.classList.remove('hidden');
}

function setVoiceStatus(label, mode = 'idle') {
  if (label) {
    els.voiceStatus.textContent = label;
    els.voiceStatus.classList.remove('hidden');
  } else {
    els.voiceStatus.classList.add('hidden');
  }

  els.micBtn.classList.toggle('listening', mode === 'listening');
  els.hubCoreBtn.classList.toggle('listening', mode === 'listening');
  els.hubCoreBtn.classList.toggle('speaking', mode === 'speaking');

  if (mode === 'listening') {
    els.coreStatusSub.textContent = 'Đang nghe...';
  } else if (mode === 'speaking') {
    els.coreStatusSub.textContent = 'Đang trả lời...';
  } else {
    els.coreStatusSub.textContent = state.isAwake ? 'Nhấn để nói' : '🌙 Nhấn để khởi động Luna';
  }
}

async function sendMessage(text) {
  const trimmed = String(text || '').trim();
  if (!trimmed || state.isBusy) return;

  if (!state.isAwake) {
    wakeUpLuna({ greet: false });
  }

  state.isBusy = true;
  addMessage('user', trimmed);
  setVoiceStatus('Đang xử lý...', 'thinking');

  // When running on a remote machine (not localhost), pre-open a blank tab synchronously on user gesture
  // if the command clearly dispatches to ChatGPT / Gemini Web so browser popup blockers don't block it!
  const isRemoteBrowser = !['localhost', '127.0.0.1'].includes(window.location.hostname);
  const looksLikeWebAiDispatch =
    /chat\s*gpt|chát\s*gpt|\bgpt\b|gemini/i.test(trimmed) &&
    /(?:làm|bỏ\s*vào|đưa\s*vào|đưa\s*qua|quăng|gửi|ném|chạy|thiết\s*kế|tke|tạo|vẽ|\b(?:ds|md|ct)\s*[-_.]?\s*\d+)/i.test(trimmed);
  let pendingRemoteWin = null;
  if (isRemoteBrowser && looksLikeWebAiDispatch && navigator.userActivation?.isActive) {
    try {
      pendingRemoteWin = window.open('about:blank', '_blank');
    } catch {
      pendingRemoteWin = null;
    }
  }

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: trimmed, sessionId: state.sessionId }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Lỗi kết nối máy chủ');

    if (data.mode) {
      els.modeBadge.textContent =
        data.mode === 'local-fallback' ? 'Giọng nữ tiếng Việt · Chế độ cơ bản' : `Luna AI: ${data.mode}`;
    }

    if (data.freshLarkReports) {
      applyFreshLarkReports(data.freshLarkReports);
    }
    if (data.freshTikTokReport) {
      window.LunaAnalyticsDashboard?.applyFreshTikTokData?.(data.freshTikTokReport);
    }
    if (data.freshZaloUpdates) {
      zaloState.updates = data.freshZaloUpdates;
      refreshActiveWorkspaceIfNeeded();
      if (!els.zaloModal?.classList.contains('hidden')) renderZaloModal();
    }
    if (data.openZaloModal) {
      if (data.zaloDepartmentFilter) zaloState.deptFilter = data.zaloDepartmentFilter;
      openZaloModal();
    }

    if (Array.isArray(data.reminders)) {
      state.reminders = data.reminders;
      if (state.activeDept === 'operations') renderOperationsWorkspace();
    }

    addMessage('assistant', data.reply, data.actions || []);
    const launchBadge =
      data.designResult?.launchUrl
        ? {
            url: data.designResult.launchUrl,
            label: `🚀 Mở ${data.designResult.target || 'ChatGPT'}${data.designResult.larkCode ? ` (${data.designResult.larkCode})` : ''} ↗`,
          }
        : null;
    showReplyToast(data.reply, launchBadge);

    if (data.designResult) {
      if (data.designResult.brief) state.studio.brief = data.designResult.brief;
      if (data.designResult.ratio) state.studio.ratio = data.designResult.ratio;
      if (data.designResult.prompt) {
        state.studio.lastPrompt = data.designResult.prompt;
        navigator.clipboard?.writeText?.(data.designResult.prompt).catch(() => {});
      }
      state.studio.statusMsg = data.designResult.message || data.designResult.error || '';

      // If accessed from a remote PC/phone (or if pendingRemoteWin was opened), launch ChatGPT/Gemini tab right in this browser!
      if (data.designResult.launchUrl && (data.designResult.remoteLaunch || isRemoteBrowser)) {
        if (pendingRemoteWin && !pendingRemoteWin.closed) {
          pendingRemoteWin.location.href = data.designResult.launchUrl;
          pendingRemoteWin = null;
        } else {
          window.open(data.designResult.launchUrl, '_blank', 'noopener');
        }
      } else if (pendingRemoteWin && !pendingRemoteWin.closed) {
        pendingRemoteWin.close();
        pendingRemoteWin = null;
      }
    } else if (pendingRemoteWin && !pendingRemoteWin.closed) {
      pendingRemoteWin.close();
      pendingRemoteWin = null;
    }

    if (data.openOrderHub) {
      window.LunaOrderHub?.open(data.openOrderHub);
    } else if (data.openAnalyticsDashboard) {
      window.LunaAnalyticsDashboard?.openWithMotion(data.openAnalyticsDashboard, {
        period: data.analyticsPeriod || '30d',
        speak: false,
      });
    } else if (data.navigateTo) {
      let hasExplicitTab = false;
      if (data.navigateTo === 'design') {
        const lower = trimmed.toLowerCase();
        if (data.openDesignTab) {
          state.designTab = normalizeDesignTab(data.openDesignTab);
          if (data.reportFilter) state.designReport.statusFilter = data.reportFilter;
          hasExplicitTab = true;
        } else if (lower.includes('báo cáo') || lower.includes('tiến độ') || lower.includes('lark') || lower.includes('chưa hoàn thành')) {
          state.designTab = 'deadline';
          hasExplicitTab = true;
        } else if (lower.includes('phiếu duyệt') || lower.includes('qa') || lower.includes('tỷ lệ') || lower.includes('4:5') || lower.includes('9:16') || lower.includes('lá bài') || lower.includes('giỏ hàng') || lower.includes('12.12') || lower.includes('bố cục')) {
          state.designTab = 'templates';
          hasExplicitTab = true;
        } else if (lower.includes('khóa') || lower.includes('người mẫu') || lower.includes('tách nền') || lower.includes('giá trị') || lower.includes('tagline')) {
          state.designTab = 'brand';
          hasExplicitTab = true;
        } else if (lower.includes('diếp cá') || lower.includes('sản phẩm') || lower.includes('mặt nạ') || lower.includes('serum') || lower.includes('kem')) {
          state.designTab = 'library';
          hasExplicitTab = true;
        } else {
          state.designTab = 'overview';
        }
        if (state.activeDept === 'design') renderDesignWorkspace();
      }
      if (data.navigateTo === 'media') {
        if (data.openMediaTab && data.openMediaTab !== 'overview') {
          state.mediaTab = normalizeMediaTab(data.openMediaTab);
          if (data.reportFilter) state.mediaReport.statusFilter = data.reportFilter;
          hasExplicitTab = true;
        } else {
          state.mediaTab = 'overview';
        }
        if (data.mediaCreatorFilter) state.mediaCreatorFilter = data.mediaCreatorFilter;
        if (state.activeDept === 'media') renderMediaWorkspace();
      }
      navigateToDepartment(data.navigateTo, { announce: false, preserveTab: hasExplicitTab });
    }

    if (state.settings.ttsEnabled) {
      speakText(data.reply);
    } else {
      setVoiceStatus('', 'idle');
    }
  } catch (err) {
    if (pendingRemoteWin && !pendingRemoteWin.closed) {
      try { pendingRemoteWin.close(); } catch {}
    }
    const msg = `Lỗi: ${err.message}`;
    addMessage('assistant', msg);
    showReplyToast(msg);
    setVoiceStatus('', 'idle');
  } finally {
    state.isBusy = false;
  }
}

const VOICE_SILENCE_AUTO_SUBMIT_MS = 2000;

function clearVoiceSilenceTimers() {
  if (state.voiceSilenceTimer) {
    clearTimeout(state.voiceSilenceTimer);
    state.voiceSilenceTimer = null;
  }
  if (state.voiceCountdownTimer) {
    clearTimeout(state.voiceCountdownTimer);
    state.voiceCountdownTimer = null;
  }
}

function resetVoiceTranscriptBuffers() {
  state.voiceCarriedTranscript = '';
  state.voiceFinalTranscript = '';
  state.voiceInterimTranscript = '';
}

function getCombinedVoiceTranscript() {
  return [state.voiceCarriedTranscript, state.voiceFinalTranscript, state.voiceInterimTranscript]
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cancelActiveVoiceRecording() {
  clearVoiceSilenceTimers();
  resetVoiceTranscriptBuffers();
  if (state.isListening) {
    state.voiceManualStop = true;
    try {
      state.recognition?.stop();
    } catch {
      // ignore
    }
  }
}

function commitRecordedVoiceCommand() {
  clearVoiceSilenceTimers();
  const fullText = getCombinedVoiceTranscript() || els.textInput.value.trim();
  resetVoiceTranscriptBuffers();

  if (state.isListening) {
    if (!state.wakeMode) state.voiceManualStop = true;
    try {
      state.recognition?.stop();
    } catch {
      // ignore
    }
  }

  if (!fullText) {
    if (!state.wakeMode && !state.isBusy) setVoiceStatus('', 'idle');
    return;
  }

  if (state.wakeMode) {
    const lower = fullText.toLowerCase();
    const wakeHit = (state.settings.wakeWords || ['hey luna', 'luna']).find((w) => lower.includes(w.toLowerCase()));
    if (!wakeHit) {
      els.textInput.value = '';
      setVoiceStatus('Chờ "Hey Luna"...', 'listening');
      return;
    }
    const command = fullText.replace(new RegExp(wakeHit, 'i'), '').trim();
    els.textInput.value = '';
    if (command) {
      sendMessage(command);
    } else {
      const promptReply = 'Dạ có em đây anh Hiếu ơi, anh cần mở phòng ban nào nè?';
      showReplyToast(promptReply);
      if (state.settings.ttsEnabled) speakText(promptReply);
    }
    return;
  }

  els.textInput.value = '';
  sendMessage(fullText);
}

function scheduleVoiceAutoSearch(delayMs = VOICE_SILENCE_AUTO_SUBMIT_MS) {
  clearVoiceSilenceTimers();
  setVoiceStatus('Đang nghe · Tự tìm sau 2s...', 'listening');

  state.voiceCountdownTimer = setTimeout(() => {
    if (state.voiceSilenceTimer) {
      setVoiceStatus('Đang nghe · Tự tìm sau 1s...', 'listening');
    }
  }, 1000);

  state.voiceSilenceTimer = setTimeout(() => {
    state.voiceSilenceTimer = null;
    commitRecordedVoiceCommand();
  }, delayMs);
}

function initSpeechRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) return;
  const rec = new SpeechRecognition();
  rec.lang = 'vi-VN';
  rec.interimResults = true;
  rec.continuous = true;

  rec.onstart = () => {
    state.isListening = true;
    state.voiceManualStop = false;
    if (!state.voiceSilenceTimer) {
      setVoiceStatus(state.wakeMode ? 'Chờ "Hey Luna"...' : 'Đang nghe...', 'listening');
    }
  };

  rec.onresult = (event) => {
    let finalPart = '';
    let interimPart = '';
    for (let i = 0; i < event.results.length; i++) {
      const piece = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalPart += piece + ' ';
      } else {
        interimPart += piece;
      }
    }
    state.voiceFinalTranscript = finalPart.trim();
    state.voiceInterimTranscript = interimPart.trim();

    const combined = getCombinedVoiceTranscript();
    if (!combined) return;

    if (state.wakeMode) {
      const lower = combined.toLowerCase();
      const wakeHit = (state.settings.wakeWords || ['hey luna', 'luna']).find((w) => lower.includes(w.toLowerCase()));
      if (!wakeHit) return;
    }

    els.textInput.value = combined;
    // Reset 2-second silence countdown: if no further speech arrives within 2s, auto-execute the recorded command!
    scheduleVoiceAutoSearch(VOICE_SILENCE_AUTO_SUBMIT_MS);
  };

  rec.onerror = (event) => {
    state.isListening = false;
    if (event?.error === 'no-speech' && state.voiceSilenceTimer) {
      return;
    }
    if (!state.voiceSilenceTimer) {
      setVoiceStatus('', 'idle');
    }
  };

  rec.onend = () => {
    state.isListening = false;

    // If the 2-second silence timer is still counting down, preserve spoken words & keep mic open until 2s expires
    if (state.voiceSilenceTimer && !state.voiceManualStop) {
      state.voiceCarriedTranscript = getCombinedVoiceTranscript();
      state.voiceFinalTranscript = '';
      state.voiceInterimTranscript = '';
      try {
        rec.start();
      } catch {
        // If browser blocks immediate restart, the active 2s timer will still auto-submit the captured command!
      }
      return;
    }

    if (state.wakeMode && !state.voiceManualStop) {
      setTimeout(() => {
        if (state.wakeMode && !state.isListening) {
          try {
            rec.start();
          } catch {
            // ignore
          }
        }
      }, 450);
    } else if (!state.isBusy && !state.voiceSilenceTimer) {
      setVoiceStatus('', 'idle');
    }
  };

  state.recognition = rec;
}

function toggleVoiceListening() {
  // First click while Luna is asleep wakes her up (opens her eyes & greets)!
  if (!state.isAwake) {
    wakeUpLuna({ greet: true });
    return;
  }
  if (!state.recognition) {
    showReplyToast('Trình duyệt này chưa hỗ trợ Mic nhận diện giọng nói. Bạn dùng Chrome/Edge hoặc nhập lệnh ở ô bên dưới nha.');
    return;
  }
  if (state.isListening || state.voiceSilenceTimer) {
    // Clicking mic while recording stops recording; if a command was already spoken, execute it immediately!
    if (getCombinedVoiceTranscript()) {
      commitRecordedVoiceCommand();
    } else {
      cancelActiveVoiceRecording();
      setVoiceStatus('', 'idle');
    }
  } else {
    stopSpeaking();
    clearVoiceSilenceTimers();
    resetVoiceTranscriptBuffers();
    state.voiceManualStop = false;
    try {
      state.recognition.start();
    } catch {
      // ignore
    }
  }
}

/* =========================================================
   LOAD DATA & EVENTS
========================================================= */
function syncFptRowVisibility() {
  const engine = els.ttsEngineSelect.value;
  els.fptSettingsRow.style.display = engine === 'fpt-south' ? 'grid' : 'none';
  if (els.geminiVoiceRow) {
    els.geminiVoiceRow.style.display = engine === 'gemini-south' ? 'flex' : 'none';
  }
  if (els.elevenlabsSection) {
    els.elevenlabsSection.style.display = engine === 'elevenlabs' ? 'flex' : 'none';
  }
}

async function loadRemoteTunnelInfo() {
  try {
    const res = await fetch('/api/remote');
    const data = await res.json();
    if (!res.ok || !data.ok) return;

    const urlToShare = data.magicUrl || data.publicUrl || '';
    if (data.status === 'online' && data.publicUrl) {
      els.remoteAccessBtn?.classList.add('active');
      if (els.remoteStatusLabel) {
        els.remoteStatusLabel.textContent = `🟢 Đang trực tuyến: ${data.publicUrl}`;
      }
      if (els.remoteMagicUrlInput) els.remoteMagicUrlInput.value = urlToShare;
      if (els.remoteQrImg && urlToShare) {
        els.remoteQrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(urlToShare)}`;
        els.remoteQrImg.style.display = 'block';
      }
    } else if (data.status === 'starting') {
      if (els.remoteStatusLabel) els.remoteStatusLabel.textContent = '⏳ Đang khởi tạo đường hầm Cloudflare HTTPS (3–5s)...';
      setTimeout(loadRemoteTunnelInfo, 2500);
    } else {
      if (els.remoteStatusLabel) els.remoteStatusLabel.textContent = `⚠️ Đường hầm tạm dừng: ${data.error || 'Chưa kết nối'}`;
    }

    if (data.fixedMagicUrl && els.remoteFixedRow) {
      els.remoteFixedRow.style.display = 'flex';
      if (els.remoteFixedUrlInput) els.remoteFixedUrlInput.value = data.fixedMagicUrl;
      if (els.remoteFixedPassHint) {
        els.remoteFixedPassHint.textContent = data.fixedTunnelPassword
          ? `🔑 Lần đầu mở trên máy mới nếu hỏi Tunnel Password, nhập IP: ${data.fixedTunnelPassword} (chỉ nhập 1 lần cho 7 ngày)`
          : '';
      }
    }

    if (data.isRemoteClient && els.remotePinRow) {
      els.remotePinRow.style.display = 'none';
    } else if (els.remotePinInput && typeof data.remotePin === 'string') {
      els.remotePinInput.value = data.remotePin;
    }
    const cfBox = document.getElementById('cfFixedBox');
    if (cfBox) {
      cfBox.style.display = data.isRemoteClient ? 'none' : '';
      const u = document.getElementById('cfFixedUrlInput');
      const t = document.getElementById('cfTokenInput');
      if (u && !u.value) u.value = data.fixedPublicUrl || '';
      if (t) t.placeholder = data.namedTunnel ? '•••••• (đã lưu token — để trống nếu giữ nguyên)' : 'Token từ Cloudflare Zero Trust (dán 1 lần)';
      const h = document.getElementById('cfHint');
      if (h) h.textContent = data.namedTunnel ? (data.status === 'online' ? '🟢 Link cố định đang hoạt động' : `⏳ ${data.error || 'Đang kết nối...'}`) : '';
    }

    if (els.remoteLanInfo && Array.isArray(data.lanUrls) && data.lanUrls.length && !data.isCloud) {
      els.remoteLanInfo.textContent = `Mạng nội bộ LAN: ${data.lanUrls.join(' · ')} (dùng link HTTPS ở trên để bật được Mic)`;
    }
    loadRemoteAccountsList();
  } catch {
    // ignore
  }
}

async function loadRemoteAccountsList() {
  const listEl = document.getElementById('remoteAccountsList');
  const secEl = document.getElementById('remoteAccountsSection');
  if (!listEl || !secEl) return;
  try {
    const res = await fetch('/api/auth/accounts');
    const data = await res.json();
    if (!res.ok || !data.ok) {
      secEl.style.display = 'none';
      return;
    }
    secEl.style.display = '';
    const accounts = data.accounts || [];
    if (!accounts.length) {
      listEl.innerHTML = '<div style="color:var(--text-secondary);">Chưa có tài khoản nào.</div>';
      return;
    }
    listEl.innerHTML = accounts
      .map((a) => {
        const isAdm = a.role === 'admin';
        const roleBadge = isAdm
          ? '<span style="padding:2px 7px;border-radius:999px;background:#fff7ed;color:#c2410c;border:1px solid #fdba74;font-weight:700;font-size:0.7rem;">👑 Admin</span>'
          : '<span style="padding:2px 7px;border-radius:999px;background:#f1f5f9;color:#475569;font-weight:600;font-size:0.7rem;">Nhân viên</span>';
        const statusTxt = a.hasPin
          ? `<code style="background:#f1f5f9;padding:2px 6px;border-radius:6px;font-weight:700;color:#0f172a;">${escapeHtml(a.username)}</code>`
          : '<span style="color:#94a3b8;font-size:0.73rem;">chưa cấp PIN</span>';
        const roleBtn = !a.isOwner
          ? `<button type="button" class="chip-btn" style="padding:4px 8px;font-size:0.71rem;" data-racct="role" data-n="${escapeHtml(a.name)}" data-r="${isAdm ? 'staff' : 'admin'}">${isAdm ? '⬇ Hạ NV' : '👑 Lên Admin'}</button>`
          : '';
        const pinBtn = `<button type="button" class="chip-btn" style="padding:4px 9px;font-size:0.71rem;" data-racct="pin" data-n="${escapeHtml(a.name)}" data-u="${escapeHtml(a.username || '')}" data-s="${escapeHtml(a.suggest || '')}" data-r="${escapeHtml(a.role)}">${a.hasPin ? 'Đổi PIN' : 'Cấp PIN'}</button>`;
        const rmBtn = a.hasPin && !a.isOwner
          ? `<button type="button" class="chip-btn" style="padding:4px 8px;font-size:0.71rem;color:#be123c;" data-racct="rm" data-n="${escapeHtml(a.name)}">Thu hồi</button>`
          : '';
        return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:11px;background:#f8fafc;border:1px solid #e2e8f0;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:160px;flex:1;">
            <strong style="color:#1e293b;">${escapeHtml(a.name)}</strong>
            ${roleBadge}
            ${statusTxt}
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">${roleBtn}${pinBtn}${rmBtn}</div>
        </div>`;
      })
      .join('');
  } catch {
    // ignore
  }
}

async function promptCreateOrUpdateRemoteAccount({ name = '', username = '', suggest = '', role = 'staff', isNew = false } = {}) {
  let finalName = name;
  if (isNew) {
    finalName = window.prompt(
      role === 'admin'
        ? '👑 Nhập Họ tên + Chức danh của ADMIN mới (toàn quyền Luna giống anh Hiếu):'
        : '👤 Nhập Họ tên + Chức danh của Nhân viên mới (chỉ vào Order nội bộ + View TikTok):',
      ''
    );
    if (!finalName || !finalName.trim()) return;
    finalName = finalName.trim();
  }
  let finalUser = username;
  if (!finalUser) {
    finalUser = window.prompt(
      `Tên tài khoản đăng nhập cho "${finalName}" (chữ không dấu, số, dấu chấm; 3–30 ký tự):`,
      suggest || ''
    );
    if (finalUser === null) return;
    finalUser = finalUser.trim();
  }
  const pin = window.prompt(
    `Mã PIN cho tài khoản "${finalUser || 'tự đặt'}" (4–10 chữ số).\nĐể trống = Luna tự tạo ngẫu nhiên 6 số:`,
    ''
  );
  if (pin === null) return;
  try {
    const res = await fetch('/api/auth/set-pin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: finalName, username: finalUser, pin: pin.trim(), role }),
    });
    const j = await res.json();
    if (!res.ok || !j.ok) throw new Error(j.error || 'Không tạo được tài khoản');
    const banner = document.getElementById('remoteNewPinBanner');
    if (banner) {
      banner.style.display = 'block';
      banner.innerHTML = `${j.role === 'admin' ? '👑 <b>Đã cấp tài khoản ADMIN</b>' : '✅ <b>Đã cấp tài khoản Nhân viên</b>'} cho <b>${escapeHtml(j.name || finalName)}</b><br/>Tài khoản: <code style="font-size:1.05em;font-weight:800">${escapeHtml(j.username)}</code> &nbsp;·&nbsp; Mã PIN: <code style="font-size:1.1em;font-weight:800">${escapeHtml(j.pin)}</code> <span style="color:#047857">(gửi riêng cho họ — Luna không hiển thị lại PIN)</span>`;
    }
    showReplyToast(j.role === 'admin' ? `👑 Đã cấp quyền Admin cho ${j.name || finalName}!` : `✅ Đã cấp tài khoản cho ${j.name || finalName}!`);
    loadRemoteAccountsList();
  } catch (err) {
    showReplyToast(`⚠️ ${err.message}`);
  }
}

async function loadInitialData() {
  const [settingsRes, deptRes, remRes, galRes, voiceHistRes] = await Promise.all([
    fetch('/api/settings').then((r) => r.json()),
    fetch('/api/departments').then((r) => r.json()),
    fetch('/api/reminders').then((r) => r.json()),
    fetch('/api/design/gallery').then((r) => r.json()).catch(() => ({ images: [] })),
    fetch('/api/voice/history').then((r) => r.json()).catch(() => ({ items: [] })),
  ]);

  state.settings = { ...state.settings, ...settingsRes };
  state.departments = deptRes.departments || [];
  state.looran = deptRes.looran || null;
  state.media = deptRes.media || null;
  state.larkReports = deptRes.larkReports || null;
  state.driveData = deptRes.driveData || null;
  state.driveMeta = deptRes.driveMeta || null;

  if (state.larkReports?.design?.stats) {
    const ds = state.larkReports.design.stats;
    const tag = document.getElementById('designHubTag');
    if (tag) tag.textContent = `${ds.completed}/${ds.total}`;
  }
  if (state.larkReports?.media?.stats) {
    const ms = state.larkReports.media.stats;
    const tag = document.getElementById('mediaHubTag');
    if (tag) tag.textContent = `${ms.completed}/${ms.total}`;
  }
  state.reminders = remRes.reminders || [];
  state.studio.gallery = galRes.images || [];
  state.voiceStudio.history = voiceHistRes.items || [];
  if (state.voiceStudio.history.length > 0) {
    state.voiceStudio.latestItem = state.voiceStudio.history[0];
  }

  const name = state.settings.assistantName || 'Luna';
  els.assistantTitle.textContent = name;
  if (els.chipWordmark) els.chipWordmark.textContent = name;
  els.ttsToggleBtn.classList.toggle('active', Boolean(state.settings.ttsEnabled));
  els.providerSelect.value = state.settings.provider || 'gemini';
  els.assistantNameInput.value = name;
  els.defaultCityInput.value = state.settings.defaultCity || 'TP. Hồ Chí Minh';
  els.ttsEngineSelect.value = state.settings.ttsEngine || 'luna-clone';
  if (els.geminiTtsVoiceSelect) {
    els.geminiTtsVoiceSelect.value = state.settings.geminiTtsVoice || 'Zephyr';
  }
  if (els.elevenlabsModelSelect) {
    els.elevenlabsModelSelect.value = state.settings.elevenlabsModel || 'eleven_flash_v2_5';
  }
  if (els.elevenlabsVoiceIdInput) {
    els.elevenlabsVoiceIdInput.value = state.settings.elevenlabsVoiceId || 'WFDoCi084FlAxSbpBEfC';
  }
  if (els.elevenlabsVoiceSelect && state.settings.elevenlabsVoiceId) {
    els.elevenlabsVoiceSelect.value = state.settings.elevenlabsVoiceId;
  }
  if (els.elevenlabsKeyStatus) {
    els.elevenlabsKeyStatus.style.color = state.settings.hasElevenlabsKey ? '#15803d' : '#c2410c';
    els.elevenlabsKeyStatus.textContent = state.settings.hasElevenlabsKey
      ? `✅ Đã kết nối (${state.settings.elevenlabsApiKey}) · Giọng Saigon Lily`
      : '⚡ Đã gài sẵn Saigon Lily (WFDoCi084FlAxSbpBEfC) — Dán ElevenLabs API Key để kích hoạt!';
  }
  els.fptVoiceSelect.value = state.settings.fptVoice || 'linhsan';
  els.ttsRateInput.value = state.settings.ttsRate || 1.0;
  els.ttsRateVal.textContent = String(state.settings.ttsRate || 1.0);
  els.geminiKeyStatus.textContent = state.settings.hasGeminiKey ? `Đã lưu (${state.settings.geminiApiKey})` : 'Chưa thiết lập';
  els.openaiKeyStatus.textContent = state.settings.hasOpenaiKey ? `Đã lưu (${state.settings.openaiApiKey})` : 'Chưa thiết lập';
  els.fptKeyStatus.textContent = state.settings.hasFptKey ? `Đã lưu (${state.settings.fptApiKey})` : 'Tùy chọn (free tại fpt.ai)';
  syncFptRowVisibility();

  addMessage(
    'assistant',
    'Dạ chào anh Hiếu! Em là Luna đây ạ. Anh nhấn vào em để khởi động nhé, cần gọi phòng ban nào cứ nói với em một tiếng là em mở ngay cho anh!'
  );
  loadRemoteTunnelInfo();
  loadZaloStatus();
}

function startReminderWatcher() {
  setInterval(async () => {
    const now = Date.now();
    for (const r of state.reminders) {
      if (r.done || state.triggeredReminders.has(r.id)) continue;
      if (new Date(r.dueAt).getTime() <= now) {
        state.triggeredReminders.add(r.id);
        els.alarmText.textContent = r.title;
        els.alarmToast.classList.remove('hidden');
        if (state.settings.ttsEnabled) speakText(`Dạ đến giờ nhắc nhở rồi nha: ${r.title}`);
        await fetch(`/api/reminders/${r.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ done: true }),
        });
      }
    }
  }, 5000);
}

function bindEvents() {
  window.addEventListener('resize', computeBaseScale);

  // 3D Hotspots: hover illuminates that department when Luna is awake; click wakes Luna (if asleep) then runs 2-stage motion
  document.querySelectorAll('.dept-hotspot').forEach((hs) => {
    const deptId = hs.dataset.dept;
    hs.addEventListener('mouseenter', () => {
      if (state.activeDept === 'hub' && state.isAwake) setDepartmentIlluminated(deptId, true);
    });
    hs.addEventListener('mouseleave', () => {
      if (state.activeDept === 'hub') setDepartmentIlluminated(deptId, false);
    });
    hs.addEventListener('click', () => navigateToDepartment(deptId));
  });

  els.lunaPowerBtn?.addEventListener('click', () => {
    if (state.isAwake) {
      putLunaToSleep();
    } else {
      wakeUpLuna({ greet: true });
    }
  });

  // "+" Quick Department Popover (hidden by default so homepage stays 100% solo Luna)
  document.querySelectorAll('[data-qdept]').forEach((btn) => {
    btn.addEventListener('click', () => {
      els.quickDeptMenu?.classList.add('hidden');
      navigateToDepartment(btn.dataset.qdept);
    });
  });

  els.brandHomeBtn.addEventListener('click', () => navigateToDepartment('hub'));
  els.hubCoreBtn.addEventListener('click', toggleVoiceListening);
  els.micBtn.addEventListener('click', toggleVoiceListening);

  els.quickSuggestBtn.addEventListener('click', () => {
    els.quickDeptMenu?.classList.toggle('hidden');
  });

  els.attachFileBtn?.addEventListener('click', triggerDeptFileUpload);
  els.briefFileInput?.addEventListener('change', () => {
    const files = Array.from(els.briefFileInput.files || []);
    els.briefFileInput.value = '';
    if (files.length === 0) return;

    // Auto-detect Lark CSV export file (.csv) -> immediately import & refresh live Lark reports!
    const csvFile = files.find((f) => /\.csv$/i.test(f.name || ''));
    if (csvFile) {
      handleLarkCsvFileImport(csvFile);
      return;
    }

    // Auto-detect audio file (.mp3, .wav, .m4a, .ogg) -> immediately convert to Luna's voice!
    const audioFile = files.find(
      (f) => (f.type && f.type.startsWith('audio/')) || /\.(mp3|wav|m4a|ogg|aac)$/i.test(f.name || '')
    );
    if (audioFile) {
      runMp3ToLunaVoiceFile(audioFile);
      return;
    }

    for (const f of files) {
      state.attachedFiles.push({ name: f.name, size: f.size, type: f.type });
    }
    renderAttachedFilesBar();
    els.textInput?.focus();
  });

  els.chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    cancelActiveVoiceRecording();
    let val = els.textInput.value.trim();
    if (!val && state.attachedFiles.length === 0) return;
    if (state.attachedFiles.length > 0) {
      const names = state.attachedFiles.map((f) => f.name).join(', ');
      val = val ? `${val} (Tệp đính kèm: ${names})` : `Em nhận tệp đính kèm (${names}) cho phòng hiện tại nhé`;
      state.attachedFiles = [];
      renderAttachedFilesBar();
    }
    els.textInput.value = '';
    sendMessage(val);
  });

  els.wakeToggleBtn.addEventListener('click', () => {
    if (!state.isAwake) wakeUpLuna({ greet: false });
    state.wakeMode = !state.wakeMode;
    els.wakeToggleBtn.classList.toggle('active', state.wakeMode);
    if (state.wakeMode) {
      if (state.recognition && !state.isListening) {
        try {
          state.recognition.start();
        } catch {
          // ignore
        }
      }
      setVoiceStatus('Chờ "Hey Luna"', 'listening');
    } else {
      state.recognition?.stop();
      setVoiceStatus('', 'idle');
    }
  });

  els.ttsToggleBtn.addEventListener('click', () => {
    state.settings.ttsEnabled = !state.settings.ttsEnabled;
    els.ttsToggleBtn.classList.toggle('active', state.settings.ttsEnabled);
    if (!state.settings.ttsEnabled) stopSpeaking();
  });

  els.chatDrawerBtn.addEventListener('click', () => els.chatDrawer.classList.toggle('hidden'));
  els.closeDrawerBtn.addEventListener('click', () => els.chatDrawer.classList.add('hidden'));
  els.toastOpenChatBtn.addEventListener('click', () => {
    els.chatDrawer.classList.remove('hidden');
    els.liveReplyToast.classList.add('hidden');
  });
  els.toastCloseBtn.addEventListener('click', () => els.liveReplyToast.classList.add('hidden'));
  els.clearChatBtn.addEventListener('click', async () => {
    await fetch('/api/reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: state.sessionId }),
    });
    els.chatMessages.innerHTML = '';
    state.msgCount = 0;
    els.msgCountBadge.classList.add('hidden');
  });

  const closeRemote = () => els.remoteModal?.classList.add('hidden');
  els.remoteAccessBtn?.addEventListener('click', () => {
    els.remoteModal?.classList.remove('hidden');
    loadRemoteTunnelInfo();
  });
  els.closeRemoteBtn?.addEventListener('click', closeRemote);
  els.remoteBackdrop?.addEventListener('click', closeRemote);
  document.getElementById('addAdminAcctBtn')?.addEventListener('click', () => {
    promptCreateOrUpdateRemoteAccount({ role: 'admin', isNew: true });
  });
  document.getElementById('addStaffAcctBtn')?.addEventListener('click', () => {
    promptCreateOrUpdateRemoteAccount({ role: 'staff', isNew: true });
  });
  document.getElementById('remoteAccountsList')?.addEventListener('click', async (ev) => {
    const btn = ev.target.closest('[data-racct]');
    if (!btn) return;
    const act = btn.dataset.racct;
    const name = btn.dataset.n || '';
    if (act === 'pin') {
      promptCreateOrUpdateRemoteAccount({
        name,
        username: btn.dataset.u || '',
        suggest: btn.dataset.s || '',
        role: btn.dataset.r || 'staff',
        isNew: false,
      });
    } else if (act === 'role') {
      const nextRole = btn.dataset.r === 'admin' ? 'admin' : 'staff';
      const ok = window.confirm(
        nextRole === 'admin'
          ? `👑 Nâng "${name}" lên quyền ADMIN (toàn quyền sử dụng Luna giống anh Hiếu)?`
          : `Chuyển "${name}" về quyền NHÂN VIÊN (chỉ vào Order nội bộ & xem kênh TikTok)?`
      );
      if (!ok) return;
      try {
        const res = await fetch('/api/auth/set-role', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, role: nextRole }),
        });
        const j = await res.json();
        if (!res.ok || !j.ok) throw new Error(j.error || 'Lỗi đổi quyền');
        showReplyToast(nextRole === 'admin' ? `👑 Đã nâng ${name} lên Admin!` : `Đã chuyển ${name} về Nhân viên.`);
        loadRemoteAccountsList();
      } catch (err) {
        showReplyToast(`⚠️ ${err.message}`);
      }
    } else if (act === 'rm') {
      if (!window.confirm(`Thu hồi tài khoản của "${name}"? Họ sẽ bị đăng xuất ngay.`)) return;
      try {
        const res = await fetch('/api/auth/remove-pin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name }),
        });
        const j = await res.json();
        if (!res.ok || !j.ok) throw new Error(j.error || 'Lỗi thu hồi');
        showReplyToast(`Đã thu hồi tài khoản của ${name}`);
        loadRemoteAccountsList();
      } catch (err) {
        showReplyToast(`⚠️ ${err.message}`);
      }
    }
  });

  const closeZalo = () => els.zaloModal?.classList.add('hidden');
  els.zaloTopBtn?.addEventListener('click', () => openZaloModal());
  // Order Hub thay đổi dữ liệu -> làm mới ngay báo cáo phòng Thiết kế / Media & Dashboard
  window.addEventListener('luna:reports-updated', (ev) => applyFreshLarkReports(ev.detail));
  // Order nội bộ nằm trong Phòng Marketing: lệnh giọng nói / nút mở đều dẫn vào đúng tab đó
  window.LunaOpenMarketingOrders = (team) => {
    state.orderHubTable = ['design', 'media', 'content'].includes(team) ? team : null;
    state.otherDeptTab = 'orders';
    if (state.activeDept === 'marketing') {
      renderUnifiedOtherDepartmentWorkspace('marketing');
      return;
    }
    navigateToDepartment('marketing', { preserveTab: true, announce: false });
  };
  els.closeZaloBtn?.addEventListener('click', closeZalo);
  els.zaloBackdrop?.addEventListener('click', closeZalo);
  els.refreshRemoteBtn?.addEventListener('click', () => loadRemoteTunnelInfo());
  els.copyRemoteUrlBtn?.addEventListener('click', async () => {
    const val = els.remoteMagicUrlInput?.value?.trim();
    if (!val) return;
    try {
      await navigator.clipboard.writeText(val);
      showReplyToast('✅ Đã copy link vào thẳng tức thì vào Clipboard!');
    } catch {
      els.remoteMagicUrlInput?.select();
    }
  });
  els.copyRemoteFixedBtn?.addEventListener('click', async () => {
    const val = els.remoteFixedUrlInput?.value?.trim();
    if (!val) return;
    try {
      await navigator.clipboard.writeText(val);
      showReplyToast('✅ Đã copy link CỐ ĐỊNH không hết hạn vào Clipboard!');
    } catch {
      els.remoteFixedUrlInput?.select();
    }
  });
  document.getElementById('cfSaveBtn')?.addEventListener('click', async () => {
    const url = document.getElementById('cfFixedUrlInput')?.value?.trim() || '';
    const token = document.getElementById('cfTokenInput')?.value?.trim() || '';
    if (!url) return showReplyToast('Anh nhập link cố định (VD https://luna.ten-mien.vn) trước nhé.');
    const hint = document.getElementById('cfHint');
    if (hint) hint.textContent = '⏳ Đang kích hoạt...';
    const body = { fixedPublicUrl: url };
    if (token) body.cloudflareTunnelToken = token;
    try {
      const res = await fetch('/api/remote/config', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Lỗi');
      document.getElementById('cfTokenInput').value = '';
      showReplyToast('📌 Đã lưu link cố định — Luna đang kết nối Cloudflare...');
      setTimeout(loadRemoteTunnelInfo, 3500);
    } catch (err) {
      if (hint) hint.textContent = `⚠️ ${err.message}`;
    }
  });
  els.saveRemotePinBtn?.addEventListener('click', async () => {
    const pin = els.remotePinInput?.value?.trim() || '';
    const res = await fetch('/api/remote/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ remotePin: pin }),
    });
    const data = await res.json();
    if (data.ok) {
      showReplyToast(pin ? `🔒 Đã lưu mã PIN truy cập từ xa (${pin})!` : '🔓 Đã tắt mã PIN truy cập từ xa.');
      loadRemoteTunnelInfo();
    }
  });

  const closeModal = () => els.settingsModal.classList.add('hidden');
  els.settingsBtn.addEventListener('click', () => els.settingsModal.classList.remove('hidden'));
  els.closeSettingsBtn.addEventListener('click', closeModal);
  els.cancelSettingsBtn.addEventListener('click', closeModal);
  els.modalBackdrop.addEventListener('click', closeModal);
  els.ttsEngineSelect.addEventListener('change', syncFptRowVisibility);
  els.ttsRateInput.addEventListener('input', () => {
    els.ttsRateVal.textContent = els.ttsRateInput.value;
  });
  els.elevenlabsVoiceSelect?.addEventListener('change', () => {
    if (els.elevenlabsVoiceIdInput) {
      els.elevenlabsVoiceIdInput.value = els.elevenlabsVoiceSelect.value;
    }
  });

  els.loadElevenVoicesBtn?.addEventListener('click', async () => {
    try {
      els.loadElevenVoicesBtn.textContent = '⏳...';
      const res = await fetch('/api/tts/elevenlabs/voices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: els.elevenlabsKeyInput?.value?.trim() || '' }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Không tải được danh sách giọng');
      if (Array.isArray(data.voices) && data.voices.length > 0) {
        els.elevenlabsVoiceSelect.innerHTML = data.voices
          .map((v) => {
            const accent = [v.labels?.gender, v.labels?.accent, v.category].filter(Boolean).join(' · ');
            return `<option value="${escapeHtml(v.voice_id)}">${escapeHtml(v.name)}${accent ? ` (${escapeHtml(accent)})` : ''}</option>`;
          })
          .join('');
        els.elevenlabsVoiceIdInput.value = els.elevenlabsVoiceSelect.value;
        els.elevenlabsKeyStatus.textContent = `Đã tải ${data.voices.length} giọng từ tài khoản ElevenLabs!`;
      }
    } catch (err) {
      if (els.elevenlabsKeyStatus) els.elevenlabsKeyStatus.textContent = `Lỗi: ${err.message}`;
    } finally {
      els.loadElevenVoicesBtn.textContent = '🔄 Tải';
    }
  });

  els.testVoiceBtn.addEventListener('click', () => {
    state.settings.ttsRate = Number(els.ttsRateInput.value);
    const chosenElevenVoice = parseClientElevenVoiceId(
      els.elevenlabsVoiceIdInput?.value?.trim() || els.elevenlabsVoiceSelect?.value || 'WFDoCi084FlAxSbpBEfC'
    );
    if (els.elevenlabsVoiceIdInput) els.elevenlabsVoiceIdInput.value = chosenElevenVoice;
    speakText(
      'Chào anh Hiếu! Luna đã sẵn sàng. Mình bắt đầu nhé?',
      {
        engine: els.ttsEngineSelect.value,
        geminiTtsVoice: els.geminiTtsVoiceSelect?.value || 'Zephyr',
        elevenlabsApiKey: els.elevenlabsKeyInput?.value?.trim() || undefined,
        elevenlabsVoiceId: chosenElevenVoice,
        elevenlabsModel: els.elevenlabsModelSelect?.value || 'eleven_flash_v2_5',
        fptVoice: els.fptVoiceSelect.value,
        strictPreview: els.ttsEngineSelect.value === 'elevenlabs',
      }
    );
  });

  els.settingsForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const typedElevenKey = els.elevenlabsKeyInput?.value?.trim() || '';
    const chosenElevenVoice = parseClientElevenVoiceId(
      els.elevenlabsVoiceIdInput?.value?.trim() || els.elevenlabsVoiceSelect?.value || 'WFDoCi084FlAxSbpBEfC'
    );
    const chosenEngine = typedElevenKey ? 'elevenlabs' : els.ttsEngineSelect.value;

    const payload = {
      provider: els.providerSelect.value,
      geminiApiKey: els.geminiKeyInput.value.trim(),
      openaiApiKey: els.openaiKeyInput.value.trim(),
      elevenlabsApiKey: typedElevenKey,
      elevenlabsVoiceId: chosenElevenVoice,
      elevenlabsModel: els.elevenlabsModelSelect?.value || 'eleven_flash_v2_5',
      fptApiKey: els.fptKeyInput.value.trim(),
      fptVoice: els.fptVoiceSelect.value,
      geminiTtsVoice: els.geminiTtsVoiceSelect?.value || 'Leda',
      ttsEngine: chosenEngine,
      assistantName: els.assistantNameInput.value.trim() || 'Luna',
      defaultCity: els.defaultCityInput.value.trim() || 'TP. Hồ Chí Minh',
      ttsRate: Number(els.ttsRateInput.value),
      ttsEnabled: state.settings.ttsEnabled,
    };
    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (data.ok) {
      state.settings = { ...state.settings, ...data.settings };
      els.assistantTitle.textContent = state.settings.assistantName;
      if (els.chipWordmark) els.chipWordmark.textContent = state.settings.assistantName;
      els.geminiKeyInput.value = '';
      els.openaiKeyInput.value = '';
      if (els.elevenlabsKeyInput) els.elevenlabsKeyInput.value = '';
      els.fptKeyInput.value = '';
      closeModal();
      showReplyToast('Dạ, Luna đã lưu cài đặt xong rồi nha!');
    }
  });

  els.dismissAlarmBtn.addEventListener('click', () => els.alarmToast.classList.add('hidden'));
}

initSpeechRecognition();
bindEvents();
computeBaseScale();
loadInitialData();
startReminderWatcher();

window.LunaAnalyticsDashboard?.init({
  getState: () => state,
  applyCameraTransform,
  applyCustomCameraZoom,
  fireEnergyPulse,
  setDepartmentIlluminated,
  clearAllIlluminations,
  ensureAwakeSilent: () => wakeUpLuna({ greet: false }),
  navigateToDepartment,
  speakText: (txt) => {
    if (state.settings.ttsEnabled) speakText(txt);
  },
  stopSpeaking,
  showReplyToast,
});

document.addEventListener('click', (e) => {
  const reportBtn = e.target.closest('[data-open-exec-report]');
  if (reportBtn) {
    const teamKey = reportBtn.dataset.openExecReport || 'all';
    window.LunaAnalyticsDashboard?.openWithMotion(teamKey, { speak: true });
    return;
  }
  const larkGptBtn = e.target.closest('[data-lark-send-chatgpt]');
  if (larkGptBtn) {
    const code = larkGptBtn.dataset.larkSendChatgpt;
    if (code) {
      sendMessage(`Em vào Lark lấy ${code} rồi bỏ vào ChatGPT làm nhé`);
    }
    return;
  }
  const syncLarkBtn = e.target.closest('[data-sync-lark-now]');
  if (syncLarkBtn) {
    triggerManualLarkSync(syncLarkBtn);
    return;
  }
  const openZaloDeptBtn = e.target.closest('[data-open-zalo-dept]');
  if (openZaloDeptBtn) {
    zaloState.deptFilter = openZaloDeptBtn.dataset.openZaloDept || 'all';
    openZaloModal();
    return;
  }
  const syncZaloDeptBtn = e.target.closest('[data-sync-zalo-dept]');
  if (syncZaloDeptBtn) {
    triggerZaloSync(syncZaloDeptBtn.dataset.syncZaloDept || 'all');
  }
});

/* =========================================================
   ZALO WORK GROUPS COMMAND CENTER (PRIVACY WHITELIST + AI DIGEST)
========================================================= */
const ZALO_DEPT_OPTIONS = {
  design: '🎨 Phòng Thiết kế',
  media: '🎬 Phòng Media',
  marketing: '📣 Phòng Marketing',
  sales: '📈 Phòng Kinh doanh',
  accounting: '🧮 Phòng Kế toán',
  warehouse: '📦 Phòng Kho vận',
  operations: '⚙️ Phòng Vận hành',
  hr: '👥 Phòng Nhân sự',
  general: '🌐 Chung toàn công ty',
};

const zaloState = {
  loggedIn: false,
  browserRunning: false,
  tab: 'digest', // 'digest' | 'whitelist'
  deptFilter: 'all',
  qrDataUrl: '',
  statusMsg: '',
  isBusy: false,
  groups: [],
  updates: { syncedAt: '', overallSummary: '', groups: [] },
};

function refreshActiveWorkspaceIfNeeded() {
  if (state.activeDept === 'hub') return;
  if (state.activeDept === 'design') renderDesignWorkspace();
  else if (state.activeDept === 'media') renderMediaWorkspace();
  else renderGenericDepartmentWorkspace(state.activeDept);
}

async function loadZaloStatus() {
  try {
    const res = await fetch('/api/zalo/status');
    const data = await res.json();
    if (!res.ok || !data.ok) return;
    zaloState.loggedIn = Boolean(data.loggedIn);
    zaloState.browserRunning = Boolean(data.browserRunning);
    zaloState.groups = Array.isArray(data.config?.groups) ? data.config.groups : [];
    zaloState.updates = data.updates || zaloState.updates;
    if (zaloState.loggedIn) {
      els.zaloTopBtn?.classList.add('active');
    }
    refreshActiveWorkspaceIfNeeded();
  } catch {
    // ignore
  }
}

function openZaloModal() {
  els.zaloModal?.classList.remove('hidden');
  if (!zaloState.updates?.groups?.length && zaloState.groups.filter((g) => g.enabled).length === 0) {
    zaloState.tab = 'whitelist';
  }
  renderZaloModal();
  loadZaloStatus().then(() => renderZaloModal());
}

function buildDeptZaloDigestHtml(deptId) {
  // Ẩn bản tin Zalo khỏi các phòng (dùng chung dễ lộ thông tin) — chỉ hiện khi anh Hiếu gọi "nhóm Zalo" (cửa sổ Zalo riêng)
  if (!zaloState.revealDigest) return '';
  const list = (zaloState.updates?.groups || []).filter(
    (g) => g.department === deptId || g.department === 'general'
  );
  const configuredForDept = (zaloState.groups || []).filter(
    (g) => g.enabled && (g.department === deptId || g.department === 'general')
  );

  if (!list.length && !configuredForDept.length) {
    return '';
  }

  return `
    <div class="ceramic-card accent" style="border-color:rgba(249,115,22,0.35);">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px;">
        <div>
          <span class="card-kicker" style="margin-bottom:2px;">💬 Đồng bộ Nhóm Zalo Công việc ${
            zaloState.updates?.syncedAt ? `· ${escapeHtml(zaloState.updates.syncedAt)}` : ''
          }</span>
          <h3 style="margin-bottom:0;">Bản tin Tóm tắt Nhóm Zalo của Phòng (${list.length || configuredForDept.length} nhóm)</h3>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="chip-btn" data-sync-zalo-dept="${escapeHtml(deptId)}" style="background:#fff2e6;color:#c2410c;border-color:rgba(249,115,22,0.4);">
            🔄 Cập nhật Zalo phòng này
          </button>
          <button type="button" class="chip-btn" data-open-zalo-dept="${escapeHtml(deptId)}">
            💬 Mở Trung tâm Zalo →
          </button>
        </div>
      </div>
      ${
        list.length
          ? `<div style="display:flex;flex-direction:column;gap:10px;">
              ${list
                .map(
                  (g) => `
                <div style="padding:10px 12px;border-radius:14px;background:#ffffff;border:1px solid var(--border);">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;">
                    <strong style="font-size:0.88rem;color:var(--text);">💬 ${escapeHtml(g.name)}</strong>
                    <span class="tag-pill neutral">${escapeHtml(g.memberCount || 'Nhóm')} · ${g.messageCount || 0} tin</span>
                  </div>
                  <p style="font-size:0.82rem;color:var(--text-secondary);line-height:1.5;margin:0;">${escapeHtml(g.summary)}</p>
                  ${
                    g.pendingForBoss?.length
                      ? `<div class="zalo-pending-alert" style="margin-top:6px;">
                          <strong>⚠️ Cần anh Hiếu xem/duyệt:</strong> ${g.pendingForBoss.map(escapeHtml).join(' · ')}
                        </div>`
                      : ''
                  }
                </div>
              `
                )
                .join('')}
            </div>`
          : `<p style="font-size:0.82rem;color:var(--text-secondary);margin:0;">Đã gắn ${configuredForDept.length} nhóm Zalo cho phòng này. Anh bấm "🔄 Cập nhật Zalo phòng này" để Luna đọc tin nhắn mới nhất nhé!</p>`
      }
    </div>
  `;
}

async function triggerZaloSync(department = 'all') {
  if (zaloState.isBusy) return;
  zaloState.isBusy = true;
  zaloState.statusMsg = '⏳ Luna đang mở Zalo Web đọc các nhóm được cấp quyền & tóm tắt bằng AI...';
  if (!els.zaloModal?.classList.contains('hidden')) renderZaloModal();
  showReplyToast(zaloState.statusMsg);

  try {
    const res = await fetch('/api/zalo/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ department }),
    });
    const data = await res.json();
    if (data.qrDataUrl) zaloState.qrDataUrl = data.qrDataUrl;
    if (data.config?.groups) zaloState.groups = data.config.groups;
    if (data.updates) zaloState.updates = data.updates;
    if (data.liveSynced) {
      zaloState.loggedIn = true;
      zaloState.qrDataUrl = '';
      zaloState.tab = 'digest';
      els.zaloTopBtn?.classList.add('active');
    } else if (data.needsGroupSelection) {
      zaloState.tab = 'whitelist';
    }
    zaloState.statusMsg = data.reply || 'Đã hoàn tất kiểm tra Zalo.';
    refreshActiveWorkspaceIfNeeded();
    if (data.reply) {
      showReplyToast(data.reply);
      if (state.settings.ttsEnabled) speakText(data.reply);
    }
  } catch (err) {
    zaloState.statusMsg = `Lỗi đồng bộ Zalo: ${err.message}`;
    showReplyToast(zaloState.statusMsg);
  } finally {
    zaloState.isBusy = false;
    if (!els.zaloModal?.classList.contains('hidden')) renderZaloModal();
  }
}

async function persistZaloGroupsConfig() {
  try {
    const res = await fetch('/api/zalo/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ groups: zaloState.groups }),
    });
    const data = await res.json();
    if (data.ok && data.config?.groups) {
      zaloState.groups = data.config.groups;
      refreshActiveWorkspaceIfNeeded();
    }
  } catch {
    // ignore
  }
}

function renderZaloModal() {
  if (!els.zaloModalBody) return;
  const enabledCount = zaloState.groups.filter((g) => g.enabled).length;
  const updatesList = (zaloState.updates?.groups || []).filter(
    (g) => zaloState.deptFilter === 'all' || g.department === zaloState.deptFilter
  );

  const qrBlockHtml = zaloState.qrDataUrl
    ? `
      <div class="zalo-qr-box">
        <img src="${escapeHtml(zaloState.qrDataUrl)}" alt="Mã QR Đăng nhập Zalo Web" class="zalo-qr-img" />
        <div style="flex:1;min-width:220px;display:flex;flex-direction:column;gap:8px;">
          <strong style="font-size:0.95rem;color:#c2410c;">📱 Quét mã QR Zalo bằng điện thoại (1 lần duy nhất)</strong>
          <p style="font-size:0.81rem;color:var(--text-secondary);line-height:1.5;margin:0;">
            Anh Hiếu mở ứng dụng <strong>Zalo trên điện thoại</strong> → quét mã QR bên trái (hoặc trên cửa sổ Chrome phụ tá ở máy chủ). Không làm văng phần mềm Zalo PC đang mở trên máy!
          </p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;">
            <button type="button" class="btn-primary" id="zaloAfterQrScanBtn" ${zaloState.isBusy ? 'disabled' : ''}>
              ✅ Đã quét xong → Quét danh sách Nhóm
            </button>
            <button type="button" class="chip-btn" id="zaloRefreshQrBtn" ${zaloState.isBusy ? 'disabled' : ''}>
              🔄 Tải lại mã QR
            </button>
          </div>
        </div>
      </div>
    `
    : '';

  const digestViewHtml = `
    <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <button type="button" class="chip-btn ${zaloState.deptFilter === 'all' ? 'active' : ''}" data-zalo-dfilter="all" style="${zaloState.deptFilter === 'all' ? 'background:var(--orange);color:#fff;border-color:var(--orange);' : ''}">
          Tất cả (${zaloState.updates?.groups?.length || 0})
        </button>
        ${Object.entries(ZALO_DEPT_OPTIONS)
          .map(
            ([k, lbl]) => `
          <button type="button" class="chip-btn" data-zalo-dfilter="${k}" style="${zaloState.deptFilter === k ? 'background:var(--orange);color:#fff;border-color:var(--orange);' : ''}">
            ${escapeHtml(lbl)}
          </button>
        `
          )
          .join('')}
      </div>
      ${
        updatesList.length
          ? `<button type="button" class="chip-btn" id="zaloSpeakDigestBtn" style="background:#fff2e6;color:#c2410c;">🔊 Luna đọc bản tin</button>`
          : ''
      }
    </div>

    ${
      updatesList.length
        ? `<div style="display:flex;flex-direction:column;gap:11px;">
            ${updatesList
              .map(
                (g) => `
              <article class="zalo-digest-card">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    <strong style="font-size:0.96rem;color:var(--text);">💬 ${escapeHtml(g.name)}</strong>
                    <span class="tag-pill">${escapeHtml(ZALO_DEPT_OPTIONS[g.department] || g.departmentLabel || 'Chung')}</span>
                    <span class="tag-pill neutral">${escapeHtml(g.memberCount || 'Nhóm')} · ${g.messageCount || 0} tin</span>
                  </div>
                  <small style="color:var(--text-muted);font-weight:700;">Cập nhật: ${escapeHtml(g.syncedAt || '')}</small>
                </div>

                <p style="font-size:0.85rem;color:#1e293b;line-height:1.55;margin:0;font-weight:500;">
                  ${escapeHtml(g.summary)}
                </p>

                ${
                  g.pendingForBoss?.length
                    ? `<div class="zalo-pending-alert">
                        <strong>⚠️ Việc cần anh Hiếu xem / duyệt:</strong>
                        <ul style="margin:4px 0 0 18px;padding:0;">
                          ${g.pendingForBoss.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}
                        </ul>
                      </div>`
                    : ''
                }

                ${
                  g.highlights?.length
                    ? `<ul class="bullet-list" style="margin:2px 0 0;">
                        ${g.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
                      </ul>`
                    : ''
                }

                ${
                  g.linksAndFiles?.length
                    ? `<div style="padding-top:6px;border-top:1px dashed var(--border);font-size:0.78rem;color:var(--text-secondary);">
                        <strong>🔗 Link &amp; Tệp gửi trong nhóm:</strong>
                        <ul style="margin:4px 0 0 18px;">
                          ${g.linksAndFiles
                            .map((lf) => {
                              const urlMatch = String(lf).match(/https?:\/\/[^\s)]+/);
                              return urlMatch
                                ? `<li><a href="${escapeHtml(urlMatch[0])}" target="_blank" rel="noopener" style="color:#ea580c;font-weight:700;">${escapeHtml(lf)} ↗</a></li>`
                                : `<li>${escapeHtml(lf)}</li>`;
                            })
                            .join('')}
                        </ul>
                      </div>`
                    : ''
                }

                ${
                  g.recentMessages?.length
                    ? `<details style="margin-top:4px;font-size:0.77rem;color:var(--text-secondary);">
                        <summary style="cursor:pointer;font-weight:700;color:#64748b;">Xem ${g.recentMessages.length} tin nhắn gốc gần nhất</summary>
                        <div style="margin-top:6px;padding:8px 10px;border-radius:10px;background:#f8fafc;display:flex;flex-direction:column;gap:4px;">
                          ${g.recentMessages
                            .map(
                              (m) =>
                                `<div><strong>${escapeHtml(m.sender || 'Thành viên')}</strong> ${m.time ? `<small style="color:#94a3b8;">(${escapeHtml(m.time)})</small>` : ''}: ${escapeHtml(m.text)}</div>`
                            )
                            .join('')}
                        </div>
                      </details>`
                    : ''
                }
              </article>
            `
              )
              .join('')}
          </div>`
        : `<div class="ceramic-card" style="text-align:center;padding:24px 16px;">
            <p style="font-size:0.88rem;color:var(--text-secondary);margin-bottom:10px;">
              Chưa có bản tin Zalo nào cho bộ lọc hiện tại. Anh Hiếu bấm <strong>"📱 Lấy mã QR / Mở Zalo"</strong> → <strong>"🛡️ Cấp quyền Nhóm Đọc"</strong> → <strong>"🔄 Cập nhật Tin mới"</strong> nhé!
            </p>
            <button type="button" class="btn-primary" id="zaloJumpToWhitelistBtn">🛡️ Chọn Nhóm Zalo cho phép Luna đọc →</button>
          </div>`
    }
  `;

  const whitelistViewHtml = `
    <div class="ceramic-card" style="padding:12px 14px;">
      <label style="display:block;font-size:0.78rem;font-weight:800;color:var(--text-secondary);margin-bottom:6px;">
        ＋ Thêm nhanh tên Nhóm Zalo chính xác (Luna sẽ tự tìm đúng tên nhóm này trên Zalo Web)
      </label>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <input
          type="text"
          id="zaloManualNameInput"
          placeholder="Ví dụ: LOORAN - Team Thiết kế, Marketing LOORAN, Media LOORAN..."
          style="flex:1;min-width:220px;padding:9px 13px;border-radius:12px;border:1px solid var(--border);font-family:inherit;font-size:0.84rem;"
        />
        <select id="zaloManualDeptSelect" class="zalo-dept-select">
          ${Object.entries(ZALO_DEPT_OPTIONS)
            .map(([k, lbl]) => `<option value="${k}">${escapeHtml(lbl)}</option>`)
            .join('')}
        </select>
        <button type="button" class="btn-primary" id="zaloAddManualGroupBtn">＋ Thêm &amp; Bật</button>
      </div>
    </div>

    <div style="display:flex;flex-direction:column;gap:8px;">
      ${
        zaloState.groups.length
          ? zaloState.groups
              .map(
                (g, idx) => `
            <div class="zalo-whitelist-row ${g.enabled ? 'checked' : ''}">
              <label style="display:flex;align-items:center;gap:10px;cursor:pointer;flex:1;min-width:220px;">
                <input type="checkbox" data-zalo-toggle-idx="${idx}" ${g.enabled ? 'checked' : ''} style="width:17px;height:17px;accent-color:#f97316;cursor:pointer;" />
                <div>
                  <strong style="font-size:0.88rem;color:var(--text);display:block;">💬 ${escapeHtml(g.name)}</strong>
                  ${g.lastPreview ? `<small style="font-size:0.74rem;color:var(--text-muted);">${escapeHtml(g.lastPreview)}</small>` : ''}
                </div>
              </label>
              <div style="display:flex;align-items:center;gap:8px;">
                <select class="zalo-dept-select" data-zalo-dept-idx="${idx}">
                  ${Object.entries(ZALO_DEPT_OPTIONS)
                    .map(([k, lbl]) => `<option value="${k}" ${g.department === k ? 'selected' : ''}>${escapeHtml(lbl)}</option>`)
                    .join('')}
                </select>
                <button type="button" class="icon-btn small" data-zalo-del-idx="${idx}" title="Xóa khỏi danh sách">✕</button>
              </div>
            </div>
          `
              )
              .join('')
          : `<p style="font-size:0.83rem;color:var(--text-secondary);text-align:center;padding:16px;">
              Danh sách nhóm đang trống. Sau khi đăng nhập QR Zalo Web, anh bấm <strong>"🔍 Quét danh sách Nhóm"</strong> ở thanh trên (hoặc gõ tên nhóm vào ô Thêm nhanh) nhé!
            </p>`
      }
    </div>
  `;

  els.zaloModalBody.innerHTML = `
    <div class="zalo-conn-bar">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <span class="zalo-status-pill ${zaloState.loggedIn ? 'online' : 'offline'}">
          ${zaloState.loggedIn ? '🟢 Đã kết nối Zalo Web' : '🟠 Chưa đăng nhập Zalo Web'}
        </span>
        <span style="font-size:0.78rem;color:var(--text-secondary);font-weight:600;">
          Đang cấp quyền đọc: <strong>${enabledCount} nhóm công việc</strong>
        </span>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" class="chip-btn" id="zaloConnectQrBtn" ${zaloState.isBusy ? 'disabled' : ''}>
          ${zaloState.loggedIn ? '🔗 Kiểm tra Phiên Zalo' : '📱 Lấy mã QR / Mở Zalo'}
        </button>
        <button type="button" class="chip-btn" id="zaloScanGroupsBtn" ${zaloState.isBusy ? 'disabled' : ''}>
          🔍 Quét danh sách Nhóm
        </button>
        <button type="button" class="btn-primary" id="zaloSyncAllBtn" ${zaloState.isBusy ? 'disabled' : ''} style="padding:7px 15px;font-size:0.81rem;">
          ${zaloState.isBusy ? '⏳ Đang xử lý...' : '🔄 Cập nhật Tin mới'}
        </button>
      </div>
    </div>

    ${
      zaloState.statusMsg
        ? `<div style="padding:9px 13px;border-radius:12px;background:#f8fafc;border:1px solid var(--border);font-size:0.81rem;font-weight:600;color:#c2410c;">
            ${escapeHtml(zaloState.statusMsg)}
          </div>`
        : ''
    }

    ${qrBlockHtml}

    <div class="zalo-tabs-bar">
      <div style="display:flex;gap:8px;">
        <button
          type="button"
          class="chip-btn"
          id="zaloTabDigestBtn"
          style="${zaloState.tab === 'digest' ? 'background:#fff2e6;color:#c2410c;border-color:rgba(249,115,22,0.45);font-weight:800;' : ''}"
        >
          📰 Bản tin Tóm tắt AI (${zaloState.updates?.groups?.length || 0})
        </button>
        <button
          type="button"
          class="chip-btn"
          id="zaloTabWhitelistBtn"
          style="${zaloState.tab === 'whitelist' ? 'background:#fff2e6;color:#c2410c;border-color:rgba(249,115,22,0.45);font-weight:800;' : ''}"
        >
          🛡️ Cấp quyền Nhóm Đọc (${enabledCount}/${zaloState.groups.length})
        </button>
      </div>
      ${
        zaloState.updates?.syncedAt
          ? `<small style="color:var(--text-muted);font-weight:700;">Đồng bộ gần nhất: ${escapeHtml(zaloState.updates.syncedAt)}</small>`
          : ''
      }
    </div>

    ${zaloState.tab === 'whitelist' ? whitelistViewHtml : digestViewHtml}
  `;

  // Bind modal events
  const runConnectQr = async () => {
    zaloState.isBusy = true;
    zaloState.statusMsg = '⏳ Đang mở Zalo Web trên máy chủ & lấy mã QR cho anh Hiếu...';
    renderZaloModal();
    try {
      const res = await fetch('/api/zalo/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ showWindow: true }),
      });
      const data = await res.json();
      zaloState.loggedIn = Boolean(data.loggedIn);
      zaloState.qrDataUrl = data.qrDataUrl || '';
      zaloState.statusMsg = data.message || data.error || '';
      if (zaloState.loggedIn) els.zaloTopBtn?.classList.add('active');
    } catch (err) {
      zaloState.statusMsg = `Lỗi mở Zalo Web: ${err.message}`;
    } finally {
      zaloState.isBusy = false;
      renderZaloModal();
    }
  };

  const runScanGroups = async () => {
    zaloState.isBusy = true;
    zaloState.statusMsg = '⏳ Đang quét tên các nhóm công việc trên Zalo Web (bỏ qua tin nhắn cá nhân 1-1)...';
    renderZaloModal();
    try {
      const res = await fetch('/api/zalo/scan-groups', { method: 'POST' });
      const data = await res.json();
      zaloState.loggedIn = Boolean(data.loggedIn);
      zaloState.qrDataUrl = data.qrDataUrl || '';
      if (data.config?.groups) zaloState.groups = data.config.groups;
      if (zaloState.loggedIn) {
        zaloState.tab = 'whitelist';
        els.zaloTopBtn?.classList.add('active');
      }
      zaloState.statusMsg = data.message || data.error || '';
    } catch (err) {
      zaloState.statusMsg = `Lỗi quét nhóm Zalo: ${err.message}`;
    } finally {
      zaloState.isBusy = false;
      renderZaloModal();
    }
  };

  els.zaloModalBody.querySelector('#zaloConnectQrBtn')?.addEventListener('click', runConnectQr);
  els.zaloModalBody.querySelector('#zaloRefreshQrBtn')?.addEventListener('click', runConnectQr);
  els.zaloModalBody.querySelector('#zaloScanGroupsBtn')?.addEventListener('click', runScanGroups);
  els.zaloModalBody.querySelector('#zaloAfterQrScanBtn')?.addEventListener('click', runScanGroups);
  els.zaloModalBody.querySelector('#zaloSyncAllBtn')?.addEventListener('click', () => triggerZaloSync('all'));

  els.zaloModalBody.querySelector('#zaloTabDigestBtn')?.addEventListener('click', () => {
    zaloState.tab = 'digest';
    renderZaloModal();
  });
  els.zaloModalBody.querySelector('#zaloTabWhitelistBtn')?.addEventListener('click', () => {
    zaloState.tab = 'whitelist';
    renderZaloModal();
  });
  els.zaloModalBody.querySelector('#zaloJumpToWhitelistBtn')?.addEventListener('click', () => {
    zaloState.tab = 'whitelist';
    renderZaloModal();
  });

  els.zaloModalBody.querySelectorAll('[data-zalo-dfilter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      zaloState.deptFilter = btn.dataset.zaloDfilter || 'all';
      renderZaloModal();
    });
  });

  els.zaloModalBody.querySelector('#zaloSpeakDigestBtn')?.addEventListener('click', () => {
    const text = updatesList.map((g) => `Nhóm ${g.name}: ${g.summary}`).join(' ');
    if (text) {
      showReplyToast(text);
      speakText(text);
    }
  });

  // Manual group addition
  const addManualGroup = async () => {
    const inp = els.zaloModalBody.querySelector('#zaloManualNameInput');
    const sel = els.zaloModalBody.querySelector('#zaloManualDeptSelect');
    const name = inp?.value?.trim();
    if (!name) return;
    const existing = zaloState.groups.find((g) => g.name.toLowerCase() === name.toLowerCase());
    if (existing) {
      existing.enabled = true;
      existing.department = sel?.value || existing.department;
    } else {
      zaloState.groups.unshift({
        name,
        enabled: true,
        department: sel?.value || 'general',
        isGroupLikely: true,
        lastPreview: 'Anh Hiếu thêm trực tiếp',
      });
    }
    await persistZaloGroupsConfig();
    zaloState.statusMsg = `✅ Đã thêm và cấp quyền đọc nhóm "${name}".`;
    renderZaloModal();
  };
  els.zaloModalBody.querySelector('#zaloAddManualGroupBtn')?.addEventListener('click', addManualGroup);
  els.zaloModalBody.querySelector('#zaloManualNameInput')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addManualGroup();
    }
  });

  // Toggle checkboxes, department selects & delete buttons
  els.zaloModalBody.querySelectorAll('[data-zalo-toggle-idx]').forEach((cb) => {
    cb.addEventListener('change', async () => {
      const idx = Number(cb.dataset.zaloToggleIdx);
      if (zaloState.groups[idx]) {
        zaloState.groups[idx].enabled = cb.checked;
        await persistZaloGroupsConfig();
        renderZaloModal();
      }
    });
  });

  els.zaloModalBody.querySelectorAll('[data-zalo-dept-idx]').forEach((sel) => {
    sel.addEventListener('change', async () => {
      const idx = Number(sel.dataset.zaloDeptIdx);
      if (zaloState.groups[idx]) {
        zaloState.groups[idx].department = sel.value;
        await persistZaloGroupsConfig();
      }
    });
  });

  els.zaloModalBody.querySelectorAll('[data-zalo-del-idx]').forEach((delBtn) => {
    delBtn.addEventListener('click', async () => {
      const idx = Number(delBtn.dataset.zaloDelIdx);
      zaloState.groups.splice(idx, 1);
      await persistZaloGroupsConfig();
      renderZaloModal();
    });
  });
}
