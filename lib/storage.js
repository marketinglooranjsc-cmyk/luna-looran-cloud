import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const REMINDERS_FILE = path.join(DATA_DIR, 'reminders.json');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadEnvFile() {
  const envPath = path.join(ROOT_DIR, '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}

const DEFAULT_SETTINGS = {
  provider: 'gemini',
  geminiApiKey: '',
  geminiModel: 'gemini-3.5-flash-lite',
  openaiApiKey: '',
  openaiModel: 'gpt-4o-mini',
  assistantName: 'Luna',
  wakeWords: ['hey luna', 'luna', 'luna ơi', 'ơi luna'],
  defaultCity: 'TP. Hồ Chí Minh',
  ttsEnabled: true,
  ttsEngine: 'luna-clone',
  geminiTtsVoice: 'Zephyr',
  elevenlabsApiKey: '',
  elevenlabsVoiceId: 'WFDoCi084FlAxSbpBEfC',
  elevenlabsModel: 'eleven_flash_v2_5',
  fptApiKey: '',
  fptVoice: 'linhsan',
  ttsRate: 1.0,
  ttsVoice: '',
  remotePin: '6868',
  larkAppId: '',
  larkAppSecret: '',
  cloudflareTunnelToken: '',
  fixedPublicUrl: '',
};

export function getSettings() {
  ensureDataDir();
  let fileSettings = {};
  if (fs.existsSync(SETTINGS_FILE)) {
    try {
      fileSettings = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'));
    } catch {
      fileSettings = {};
    }
  }

  const merged = {
    ...DEFAULT_SETTINGS,
    provider: process.env.AI_PROVIDER || DEFAULT_SETTINGS.provider,
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    geminiModel: process.env.GEMINI_MODEL || DEFAULT_SETTINGS.geminiModel,
    openaiApiKey: process.env.OPENAI_API_KEY || '',
    openaiModel: process.env.OPENAI_MODEL || DEFAULT_SETTINGS.openaiModel,
    elevenlabsApiKey: process.env.ELEVENLABS_API_KEY || '',
    fptApiKey: process.env.FPT_TTS_API_KEY || '',
    larkAppId: process.env.LARK_APP_ID || '',
    larkAppSecret: process.env.LARK_APP_SECRET || '',
    ...fileSettings,
  };
  if (merged.assistantName === 'Jarvis') merged.assistantName = 'Luna';
  if (merged.geminiModel === 'gemini-2.5-flash') merged.geminiModel = 'gemini-3.5-flash-lite';
  // Upgrade old robotic 'cloud-female' default to expressive 'gemini-south'
  if (merged.ttsEngine === 'cloud-female') {
    merged.ttsEngine = 'luna-clone';
  }
  if (merged.ttsEngine === 'elevenlabs' && !merged.elevenlabsApiKey) {
    merged.ttsEngine = 'luna-clone';
  }
  return merged;
}

export function saveSettings(partial) {
  ensureDataDir();
  const current = getSettings();
  const next = { ...current, ...partial };
  if (typeof next.wakeWords === 'string') {
    next.wakeWords = next.wakeWords
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
  }
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(next, null, 2), 'utf8');
  return next;
}

export function getPublicSettings({ isRemote = false } = {}) {
  const s = getSettings();
  return {
    ...s,
    remotePin: isRemote ? '••••' : (s.remotePin || '6868'),
    hasGeminiKey: Boolean(s.geminiApiKey),
    hasOpenaiKey: Boolean(s.openaiApiKey),
    hasElevenlabsKey: Boolean(s.elevenlabsApiKey),
    hasFptKey: Boolean(s.fptApiKey),
    hasLarkApi: Boolean(s.larkAppId && s.larkAppSecret),
    hasCloudflareTunnel: Boolean(s.cloudflareTunnelToken),
    cloudflareTunnelToken: s.cloudflareTunnelToken ? maskKey(s.cloudflareTunnelToken) : '',
    geminiApiKey: s.geminiApiKey ? maskKey(s.geminiApiKey) : '',
    openaiApiKey: s.openaiApiKey ? maskKey(s.openaiApiKey) : '',
    elevenlabsApiKey: s.elevenlabsApiKey ? maskKey(s.elevenlabsApiKey) : '',
    fptApiKey: s.fptApiKey ? maskKey(s.fptApiKey) : '',
    larkAppSecret: s.larkAppSecret ? maskKey(s.larkAppSecret) : '',
  };
}

function maskKey(key) {
  if (key.length <= 8) return '****';
  return `${key.slice(0, 4)}...${key.slice(-4)}`;
}

export function getReminders() {
  ensureDataDir();
  if (!fs.existsSync(REMINDERS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(REMINDERS_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function saveReminders(list) {
  ensureDataDir();
  fs.writeFileSync(REMINDERS_FILE, JSON.stringify(list, null, 2), 'utf8');
}

export function addReminder({ title, dueAt }) {
  const list = getReminders();
  const item = {
    id: crypto.randomUUID().slice(0, 8),
    title,
    dueAt,
    createdAt: new Date().toISOString(),
    done: false,
    notified: false,
  };
  list.push(item);
  list.sort((a, b) => new Date(a.dueAt) - new Date(b.dueAt));
  saveReminders(list);
  return item;
}

export function updateReminder(id, patch) {
  const list = getReminders();
  const idx = list.findIndex((r) => r.id === id);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], ...patch };
  saveReminders(list);
  return list[idx];
}

export function deleteReminder(id) {
  const list = getReminders();
  const next = list.filter((r) => r.id !== id);
  if (next.length === list.length) return false;
  saveReminders(next);
  return true;
}
