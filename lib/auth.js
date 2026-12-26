// Tài khoản & phân quyền cho thiết bị truy cập từ xa của Luna.
//  - Máy chủ gốc (localhost): toàn quyền như trước.
//  - Từ xa: đăng nhập bằng TÀI KHOẢN (username) + MÃ PIN do admin cấp — không có danh sách chọn tên.
//      admin  = "Minh - Content Leader" và "Lê Hiếu - Thiết Kế" → dùng được toàn bộ Luna.
//      staff  = mọi người còn lại → CHỈ vào Order nội bộ + xem kênh TikTok.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const SECRET_FILE = path.join(DATA_DIR, 'session_secret');
const DEFAULT_ADMINS = ['Minh - Content Leader', 'Lê Hiếu - Thiết Kế'];
const OWNER_ADMIN = 'Lê Hiếu - Thiết Kế';
const SESSION_DAYS = 30;
export const SESSION_COOKIE = 'luna_session';

const stripVi = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
const norm = (s) => String(s || '').trim().toLowerCase();

// "Bùi Thảo Ngọc - TTS Content" -> "bui.thao.ngoc"
export function suggestUsername(name) {
  const base = stripVi(String(name || '').split(' - ')[0]).toLowerCase().replace(/[^a-z0-9\s.]/g, '').trim().replace(/\s+/g, '.');
  return base || 'user';
}

function readDb() {
  try {
    if (fs.existsSync(USERS_FILE)) {
      const db = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
      db.users = db.users || [];
      // nâng cấp dữ liệu cũ (chưa có username)
      for (const u of db.users) {
        if (!u.username) u.username = /^Lê Hiếu/.test(u.name) ? 'hieu' : suggestUsername(u.name);
      }
      return db;
    }
  } catch {
    // ignore
  }
  return null;
}

function saveDb(db) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${USERS_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmp, USERS_FILE);
}

function secret() {
  if (process.env.LUNA_SESSION_SECRET && process.env.LUNA_SESSION_SECRET.trim().length >= 16) {
    return process.env.LUNA_SESSION_SECRET.trim();
  }
  try {
    if (fs.existsSync(SECRET_FILE)) return fs.readFileSync(SECRET_FILE, 'utf8').trim();
  } catch {
    // ignore
  }
  const s = crypto.randomBytes(32).toString('hex');
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(SECRET_FILE, s, 'utf8');
  return s;
}

const hashPin = (pin, salt) => crypto.scryptSync(String(pin), salt, 32).toString('hex');

function makeUser(username, name, pin, version = 1) {
  const salt = crypto.randomBytes(16).toString('hex');
  return { username, name, salt, hash: hashPin(pin, salt), v: version, updatedAt: new Date().toISOString() };
}

// Lần đầu: chuyển mã PIN chung cũ thành PIN của tài khoản "hieu" (Lê Hiếu - Thiết Kế) để anh Hiếu không bị khóa ngoài.
export function ensureUsersDb(legacyPin) {
  let db = readDb();
  if (!db) {
    db = { admins: [...DEFAULT_ADMINS], users: [], createdAt: new Date().toISOString() };
    if (legacyPin) db.users.push(makeUser('hieu', 'Lê Hiếu - Thiết Kế', legacyPin));
    saveDb(db);
  } else if (db.users.some((u) => !u.username) || !db.admins?.length) {
    saveDb(db);
  }
  db.admins = db.admins?.length ? db.admins : [...DEFAULT_ADMINS];
  return db;
}

export const isOwnerAdmin = (name) => norm(name) === norm(OWNER_ADMIN);

export function isAdminName(name) {
  if (isOwnerAdmin(name)) return true;
  const db = readDb() || { admins: DEFAULT_ADMINS };
  return (db.admins || DEFAULT_ADMINS).some((a) => norm(a) === norm(name));
}

export const roleOf = (name) => (isAdminName(name) ? 'admin' : 'staff');

// ───── chống dò PIN ─────
const attempts = new Map();
function checkLock(key) {
  const a = attempts.get(key);
  if (a && a.lockedUntil > Date.now()) return Math.ceil((a.lockedUntil - Date.now()) / 1000);
  return 0;
}
function noteFail(key) {
  const a = attempts.get(key) || { n: 0, lockedUntil: 0 };
  a.n += 1;
  if (a.n >= 5) { a.lockedUntil = Date.now() + 5 * 60 * 1000; a.n = 0; }
  attempts.set(key, a);
}

export function verifyLogin(username, pin, ip = '') {
  const uname = norm(username);
  const key = `${ip}|${uname}`;
  const wait = checkLock(key);
  if (wait) return { ok: false, error: `Nhập sai nhiều lần — thử lại sau ${Math.ceil(wait / 60)} phút.` };
  const db = readDb();
  const user = db?.users?.find((u) => norm(u.username) === uname);
  if (!user || !/^\d{4,10}$/.test(String(pin || ''))) {
    noteFail(key);
    return { ok: false, error: 'Tài khoản hoặc mã PIN chưa đúng.' };
  }
  const got = Buffer.from(hashPin(pin, user.salt), 'hex');
  const want = Buffer.from(user.hash, 'hex');
  if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) {
    noteFail(key);
    return { ok: false, error: 'Tài khoản hoặc mã PIN chưa đúng.' };
  }
  attempts.delete(key);
  return { ok: true, user };
}

// ───── phiên đăng nhập (cookie ký HMAC) ─────
const b64 = (s) => Buffer.from(s).toString('base64url');

export function makeSessionToken(user) {
  const payload = b64(JSON.stringify({ u: user.username, v: user.v, e: Date.now() + SESSION_DAYS * 86400000 }));
  const sig = crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function sessionCookieHeader(token, secure) {
  return `${SESSION_COOKIE}=${token}; Path=/; Max-Age=${SESSION_DAYS * 86400}; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`;
}
export const clearCookieHeader = () => `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`;

export function readSession(cookies) {
  const raw = cookies?.[SESSION_COOKIE];
  if (!raw || !raw.includes('.')) return null;
  const [payload, sig] = raw.split('.');
  const want = crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(want);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  let data;
  try { data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')); } catch { return null; }
  if (!data?.u || data.e < Date.now()) return null;
  const db = readDb();
  const user = db?.users?.find((x) => x.username === data.u);
  if (!user || user.v !== data.v) return null; // đổi / thu hồi PIN → phiên cũ tự hết hiệu lực
  return { name: user.name, username: user.username, role: roleOf(user.name), isLocal: false };
}

export const LOCAL_SESSION = { name: 'Lê Hiếu - Thiết Kế', username: 'hieu', role: 'admin', isLocal: true };

// ───── quản lý tài khoản (chỉ admin) ─────
export function listAccounts(memberNames = []) {
  const db = readDb() || { users: [] };
  const names = new Set([...memberNames, ...db.users.map((u) => u.name), ...(db.admins || DEFAULT_ADMINS)]);
  return [...names]
    .map((name) => {
      const u = db.users.find((x) => x.name === name);
      return {
        name,
        username: u?.username || '',
        suggest: u ? '' : suggestUsername(name),
        role: roleOf(name),
        isOwner: isOwnerAdmin(name),
        hasPin: Boolean(u),
      };
    })
    .sort((a, b) => (a.role === b.role ? a.name.localeCompare(b.name, 'vi') : a.role === 'admin' ? -1 : 1));
}

function applyRoleInDb(db, cleanName, role) {
  if (!role) return;
  db.admins = Array.isArray(db.admins) && db.admins.length ? db.admins : [...DEFAULT_ADMINS];
  const exists = db.admins.some((a) => norm(a) === norm(cleanName));
  if (role === 'admin') {
    if (!exists) db.admins.push(cleanName);
  } else if (role === 'staff') {
    if (isOwnerAdmin(cleanName)) throw new Error('Không thể hạ quyền tài khoản Chủ sở hữu của anh Hiếu.');
    db.admins = db.admins.filter((a) => norm(a) !== norm(cleanName));
  }
}

// Tạo / đổi PIN (và tên tài khoản + quyền admin/staff) cho 1 người. Không truyền pin = Luna tạo ngẫu nhiên 6 số.
export function setUserAccount(name, { username, pin, role } = {}) {
  const clean = String(name || '').trim();
  if (!clean) throw new Error('Thiếu họ tên người dùng.');
  const finalPin = pin ? String(pin).trim() : String(crypto.randomInt(100000, 999999));
  if (!/^\d{4,10}$/.test(finalPin)) throw new Error('PIN phải là 4–10 chữ số.');
  const db = ensureUsersDb('');
  const idx = db.users.findIndex((u) => norm(u.name) === norm(clean));
  const canonicalName = idx >= 0 ? db.users[idx].name : clean;
  let uname = norm(username || (idx >= 0 ? db.users[idx].username : suggestUsername(canonicalName)));
  if (!/^[a-z0-9._-]{3,30}$/.test(uname)) throw new Error('Tài khoản chỉ gồm chữ không dấu, số, dấu chấm / gạch (3–30 ký tự).');
  if (db.users.some((u, i) => i !== idx && norm(u.username) === uname)) {
    if (username) throw new Error(`Tài khoản "${uname}" đã có người dùng.`);
    let n = 2;
    while (db.users.some((u) => norm(u.username) === `${uname}${n}`)) n++;
    uname = `${uname}${n}`;
  }
  if (role === 'admin' || role === 'staff') {
    applyRoleInDb(db, canonicalName, role);
  }
  if (idx >= 0) db.users[idx] = makeUser(uname, canonicalName, finalPin, (db.users[idx].v || 1) + 1);
  else db.users.push(makeUser(uname, canonicalName, finalPin));
  saveDb(db);
  return { name: canonicalName, username: uname, pin: finalPin, role: roleOf(canonicalName) };
}

export function setUserRole(name, role) {
  const clean = String(name || '').trim();
  if (!clean) throw new Error('Thiếu họ tên người dùng.');
  if (role !== 'admin' && role !== 'staff') throw new Error('Quyền không hợp lệ (admin hoặc staff).');
  const db = ensureUsersDb('');
  const existing = db.users.find((u) => norm(u.name) === norm(clean));
  const canonicalName = existing ? existing.name : clean;
  applyRoleInDb(db, canonicalName, role);
  saveDb(db);
  return { name: canonicalName, role: roleOf(canonicalName) };
}

export function removeUser(name) {
  const clean = String(name || '').trim();
  if (isOwnerAdmin(clean)) throw new Error('Không thể thu hồi tài khoản Chủ sở hữu của anh Hiếu.');
  const db = ensureUsersDb('');
  const before = db.users.length;
  db.users = db.users.filter((u) => norm(u.name) !== norm(clean));
  if (!DEFAULT_ADMINS.some((a) => norm(a) === norm(clean))) {
    db.admins = (db.admins || []).filter((a) => norm(a) !== norm(clean));
  }
  saveDb(db);
  return before !== db.users.length;
}

// ───── trang đăng nhập (tài khoản + PIN, không liệt kê tên) ─────
export function buildLoginHtml(error = '') {
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  return `<!DOCTYPE html>
<html lang="vi"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Luna — Đăng nhập</title>
<style>
*{box-sizing:border-box;margin:0;padding:0;font-family:'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif}
body{min-height:100vh;display:grid;place-items:center;padding:20px;color:#222834;
 background:radial-gradient(circle at 15% 10%,rgba(251,146,60,.18),transparent 38%),radial-gradient(circle at 90% 90%,rgba(249,115,22,.12),transparent 40%),#ececf0}
.card{width:min(410px,100%);padding:30px 26px;border-radius:28px;text-align:center;background:linear-gradient(145deg,rgba(255,255,255,.92),rgba(255,244,234,.85));
 border:1.5px solid #fff;box-shadow:0 30px 70px -26px rgba(30,41,59,.3),0 12px 30px -16px rgba(249,115,22,.25)}
.orb{width:56px;height:56px;margin:0 auto 12px;border-radius:19px;display:grid;place-items:center;font-size:1.6rem;color:#fff;background:linear-gradient(145deg,#ffa95e,#f26a10);box-shadow:0 14px 26px -10px rgba(249,115,22,.7)}
h1{font-size:1.25rem;font-weight:800;margin-bottom:4px}p{font-size:.84rem;color:#566175;line-height:1.5;margin-bottom:18px}
input{width:100%;padding:12px 15px;border-radius:14px;border:1px solid rgba(148,163,184,.45);font-size:.95rem;font-weight:600;outline:none;background:#fff;margin-bottom:11px;text-align:center}
#p{letter-spacing:.3em;font-weight:800}
input:focus{border-color:#f97316;box-shadow:0 0 0 3px rgba(249,115,22,.15)}
button{width:100%;padding:13px;border:0;border-radius:999px;font-size:.95rem;font-weight:800;color:#fff;cursor:pointer;background:linear-gradient(180deg,#ff9b45,#f46b0e);box-shadow:0 14px 26px -10px rgba(249,115,22,.7)}
.err{color:#be123c;font-size:.82rem;font-weight:700;margin-bottom:10px;min-height:1em}small{display:block;margin-top:14px;color:#8a94a6;font-size:.72rem}
</style></head><body>
<form class="card" id="f"><div class="orb">🌙</div><h1>Luna · LOORAN</h1>
<p>Đăng nhập bằng tài khoản và mã PIN do quản lý cấp.</p>
<div class="err" id="e">${error ? esc(error) : ''}</div>
<input id="u" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="Tài khoản" required />
<input id="p" type="password" inputmode="numeric" autocomplete="current-password" placeholder="Mã PIN" required />
<button type="submit">Đăng nhập →</button><small>Chưa có tài khoản? Nhờ anh Hiếu hoặc anh Minh cấp.</small></form>
<script>
document.getElementById('f').addEventListener('submit',async(ev)=>{ev.preventDefault();const e=document.getElementById('e');e.textContent='';
try{const r=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:document.getElementById('u').value.trim(),pin:document.getElementById('p').value})});
const j=await r.json();if(!r.ok||!j.ok)throw new Error(j.error||'Không đăng nhập được');location.replace('/?t='+Date.now());}catch(err){e.textContent=err.message}});
</script></body></html>`;
}
