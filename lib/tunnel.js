import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import https from 'node:https';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { getSettings } from './storage.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const CLOUDFLARED_EXE = path.join(ROOT_DIR, 'bin', 'cloudflared.exe');
const SSH_EXE = 'C:\\WINDOWS\\System32\\OpenSSH\\ssh.exe';
const TUNNEL_KEY = path.join(ROOT_DIR, 'data', 'tunnel_key');
const FIXED_SUBDOMAIN = 'luna-looran';

let tunnelProc = null;
let tunnelUrl = '';
let tunnelProvider = '';
let tunnelStatus = 'stopped'; // 'starting' | 'online' | 'error' | 'stopped'
let tunnelError = '';

let fixedTunnelUrl = '';
let fixedTunnelPassword = '';
let fixedTunnelActive = false;
let fixedSockets = new Set();
let fixedReconnectTimer = null;

function startFixedLocalTunnel(port = 3456, subdomain = FIXED_SUBDOMAIN) {
  if (fixedTunnelActive) return;
  fixedTunnelActive = true;

  const connectCluster = () => {
    if (!fixedTunnelActive) return;
    const req = https.get(`https://localtunnel.me/${encodeURIComponent(subdomain)}`, { timeout: 8000 }, (res) => {
      const endpointIp = String(res.headers['x-localtunnel-endpoint'] || '').trim();
      if (endpointIp) fixedTunnelPassword = endpointIp;

      let raw = '';
      res.on('data', (c) => {
        raw += c.toString('utf8');
      });
      res.on('end', () => {
        try {
          const info = JSON.parse(raw);
          if (!info || !info.port || !info.url) throw new Error('Invalid localtunnel response');
          // If localtunnel.me hasn't released our fixed subdomain from a just-restarted process yet, wait 6s and reclaim it!
          if (subdomain && info.id && info.id !== subdomain) {
            clearTimeout(fixedReconnectTimer);
            fixedReconnectTimer = setTimeout(connectCluster, 6000);
            return;
          }
          fixedTunnelUrl = info.url;
          console.log(
            `  📌 Link CỐ ĐỊNH không hết hạn (HTTPS): ${fixedTunnelUrl}${
              fixedTunnelPassword ? ` (Tunnel Password lần đầu: ${fixedTunnelPassword})` : ''
            }`
          );

          const maxConn = Math.min(Math.max(Number(info.max_conn_count) || 4, 2), 6);
          let deadCluster = false;

          const scheduleClusterReopen = () => {
            if (deadCluster || !fixedTunnelActive) return;
            deadCluster = true;
            for (const s of fixedSockets) {
              try {
                s.destroy();
              } catch {}
            }
            fixedSockets.clear();
            clearTimeout(fixedReconnectTimer);
            fixedReconnectTimer = setTimeout(connectCluster, 3000);
          };

          const openSlot = () => {
            if (deadCluster || !fixedTunnelActive) return;
            const remote = net.connect({ host: 'localtunnel.me', port: info.port });
            remote.setKeepAlive(true, 15000);
            fixedSockets.add(remote);

            let piped = false;
            let consecutiveErr = false;

            remote.once('data', (firstChunk) => {
              piped = true;
              remote.pause();
              const local = net.connect({ host: '127.0.0.1', port }, () => {
                local.write(firstChunk);
                remote.pipe(local);
                local.pipe(remote);
                remote.resume();
              });
              local.on('error', () => {
                try {
                  remote.destroy();
                } catch {}
              });
              local.on('close', () => {
                try {
                  remote.end();
                } catch {}
              });
            });

            remote.on('error', (err) => {
              consecutiveErr = err?.code === 'ECONNREFUSED' || err?.code === 'ETIMEDOUT';
            });

            remote.on('close', () => {
              fixedSockets.delete(remote);
              if (deadCluster || !fixedTunnelActive) return;
              if (consecutiveErr && fixedSockets.size === 0) {
                scheduleClusterReopen();
                return;
              }
              setTimeout(openSlot, piped ? 50 : 1200);
            });
          };

          for (let i = 0; i < maxConn; i++) {
            openSlot();
          }
        } catch {
          clearTimeout(fixedReconnectTimer);
          fixedReconnectTimer = setTimeout(connectCluster, 5000);
        }
      });
    });

    req.on('error', () => {
      clearTimeout(fixedReconnectTimer);
      fixedReconnectTimer = setTimeout(connectCluster, 5000);
    });
    req.on('timeout', () => {
      req.destroy();
    });
  };

  connectCluster();
}

export function getLanAddresses(port = 3456) {
  const nets = os.networkInterfaces();
  const urls = [];
  for (const list of Object.values(nets)) {
    for (const net of list || []) {
      if (net.family === 'IPv4' && !net.internal) {
        urls.push(`http://${net.address}:${port}`);
      }
    }
  }
  return urls;
}

function startSshLocalhostRunTunnel(port = 3456) {
  if (!fs.existsSync(SSH_EXE) || !fs.existsSync(TUNNEL_KEY)) {
    tunnelStatus = 'error';
    tunnelError = 'Không tìm thấy OpenSSH hoặc tunnel_key để mở đường hầm HTTPS.';
    return;
  }

  tunnelStatus = 'starting';
  tunnelProvider = 'localhost.run';
  tunnelError = '';

  const proc = spawn(
    SSH_EXE,
    [
      '-T',
      '-i',
      TUNNEL_KEY,
      '-o',
      'BatchMode=yes',
      '-o',
      'StrictHostKeyChecking=no',
      '-o',
      'UserKnownHostsFile=NUL',
      '-o',
      'ServerAliveInterval=30',
      '-R',
      `80:127.0.0.1:${port}`,
      'nokey@localhost.run',
    ],
    {
      cwd: ROOT_DIR,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    }
  );
  tunnelProc = proc;

  const handleChunk = (chunk) => {
    const text = chunk.toString('utf8');
    const matches = text.match(/https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.lhr\.life/gi);
    if (matches && matches.length > 0) {
      const latest = matches[matches.length - 1];
      if (latest !== tunnelUrl) {
        tunnelUrl = latest;
        tunnelStatus = 'online';
        console.log(`  🌐 Link truy cập Luna đa thiết bị (HTTPS): ${tunnelUrl}`);
      }
    }
  };

  proc.stdout.on('data', handleChunk);
  proc.stderr.on('data', handleChunk);

  proc.on('error', (err) => {
    tunnelStatus = 'error';
    tunnelError = err.message;
    tunnelProc = null;
  });

  proc.on('exit', (code) => {
    tunnelProc = null;
    if (tunnelStatus !== 'stopped') {
      tunnelStatus = 'error';
      tunnelError = `Tunnel SSH tạm đóng (mã ${code})`;
      // Auto-reconnect after 3s if unexpected disconnect
      setTimeout(() => {
        if (!tunnelProc && tunnelStatus !== 'stopped') {
          startSshLocalhostRunTunnel(port);
        }
      }, 3000);
    }
  });
}

function normalizePublicUrl(u) {
  let s = String(u || '').trim();
  if (!s) return '';
  if (!/^https?:\/\//i.test(s)) s = `https://${s}`;
  return s.replace(/\/+$/, '');
}

// Link CỐ ĐỊNH: Cloudflare Named Tunnel (token từ Cloudflare Zero Trust) → https://luna.<tên-miền-công-ty>
function startNamedCloudflareTunnel(port, token, publicUrl) {
  tunnelStatus = 'starting';
  tunnelProvider = 'cloudflare-named';
  tunnelError = '';
  tunnelUrl = publicUrl;

  const proc = spawn(CLOUDFLARED_EXE, ['tunnel', '--no-autoupdate', '--protocol', 'http2', 'run'], {
    cwd: ROOT_DIR,
    windowsHide: true,
    env: { ...process.env, TUNNEL_TOKEN: token },
  });
  tunnelProc = proc;

  const onText = (chunk) => {
    const text = chunk.toString('utf8');
    if (/Registered tunnel connection/i.test(text) && tunnelStatus !== 'online') {
      tunnelStatus = 'online';
      tunnelError = '';
      console.log(`  📌 Link CỐ ĐỊNH (Cloudflare): ${publicUrl || '(chưa đặt link trong cài đặt)'}`);
    }
    if (/token is not valid|Unauthorized|invalid tunnel/i.test(text)) {
      tunnelStatus = 'error';
      tunnelError = 'Token Cloudflare không hợp lệ — kiểm tra lại token trong Cloudflare Zero Trust.';
    }
  };
  proc.stdout.on('data', onText);
  proc.stderr.on('data', onText);
  proc.on('error', (err) => {
    tunnelProc = null;
    tunnelStatus = 'error';
    tunnelError = err.message;
  });
  proc.on('exit', (code) => {
    tunnelProc = null;
    if (tunnelStatus === 'stopped') return;
    if (!tunnelError) tunnelError = `Link cố định tạm ngắt (mã ${code}), đang tự kết nối lại...`;
    tunnelStatus = 'error';
    setTimeout(() => {
      if (!tunnelProc && tunnelStatus !== 'stopped') startCloudflareTunnel(port);
    }, 4000);
  });
}

export function startCloudflareTunnel(port = 3456) {
  const cfg = getSettings();
  if (cfg.cloudflareTunnelToken && fs.existsSync(CLOUDFLARED_EXE)) {
    if (tunnelProc && !tunnelProc.killed) return;
    startNamedCloudflareTunnel(port, cfg.cloudflareTunnelToken.trim(), normalizePublicUrl(cfg.fixedPublicUrl));
    return;
  }

  // Always start permanent fixed subdomain tunnel (https://luna-looran.loca.lt) in parallel!
  startFixedLocalTunnel(port, FIXED_SUBDOMAIN);

  if (tunnelProc && !tunnelProc.killed) {
    return;
  }

  // Prefer cloudflared first; if Cloudflare quick-tunnel returns 429, auto-failover to built-in SSH HTTPS tunnel!
  if (!fs.existsSync(CLOUDFLARED_EXE)) {
    startSshLocalhostRunTunnel(port);
    return;
  }

  tunnelStatus = 'starting';
  tunnelProvider = 'cloudflare';
  tunnelError = '';
  tunnelUrl = '';
  let saw429 = false;

  const proc = spawn(
    CLOUDFLARED_EXE,
    ['tunnel', '--url', `http://127.0.0.1:${port}`, '--no-autoupdate', '--protocol', 'http2'],
    {
      cwd: ROOT_DIR,
      windowsHide: true,
    }
  );
  tunnelProc = proc;

  const handleChunk = (chunk) => {
    const text = chunk.toString('utf8');
    if (text.includes('429') || text.includes('Tunnelstore request failed')) {
      saw429 = true;
    }
    const match = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
    if (match && !tunnelUrl) {
      tunnelUrl = match[0];
      tunnelStatus = 'online';
      console.log(`  🌐 Link truy cập Luna đa thiết bị (HTTPS): ${tunnelUrl}`);
    }
  };

  proc.stdout.on('data', handleChunk);
  proc.stderr.on('data', handleChunk);

  proc.on('error', () => {
    tunnelProc = null;
    startSshLocalhostRunTunnel(port);
  });

  proc.on('exit', (code) => {
    tunnelProc = null;
    if (tunnelStatus === 'stopped') return;
    if (saw429) {
      startSshLocalhostRunTunnel(port);
      return;
    }
    tunnelStatus = 'error';
    tunnelError = `Tunnel tạm ngắt (mã ${code}), đang tự kết nối lại...`;
    setTimeout(() => {
      if (!tunnelProc && tunnelStatus !== 'stopped') {
        startCloudflareTunnel(port);
      }
    }, 3000);
  });
}

export function restartCloudflareTunnel(port = 3456) {
  if (tunnelProc && !tunnelProc.killed) {
    tunnelStatus = 'stopped';
    try {
      tunnelProc.kill();
    } catch {
      // ignore
    }
    tunnelProc = null;
  }
  setTimeout(() => startCloudflareTunnel(port), 400);
}

export function getTunnelState(port = 3456, remotePin = '6868') {
  const magicUrl = tunnelUrl && remotePin ? `${tunnelUrl}/?pin=${encodeURIComponent(remotePin)}` : tunnelUrl;
  const fixedMagicUrl =
    fixedTunnelUrl && remotePin ? `${fixedTunnelUrl}/?pin=${encodeURIComponent(remotePin)}` : fixedTunnelUrl;
  return {
    status: tunnelStatus === 'online' || fixedTunnelUrl ? 'online' : tunnelStatus,
    provider: tunnelProvider,
    publicUrl: tunnelUrl || fixedTunnelUrl,
    magicUrl: magicUrl || fixedMagicUrl,
    fixedUrl: fixedTunnelUrl,
    fixedMagicUrl,
    fixedTunnelPassword,
    lanUrls: getLanAddresses(port),
    error: tunnelError,
    hasPin: Boolean(remotePin),
    remotePin,
  };
}

const INSTANCE_SECRET = crypto.randomBytes(24).toString('hex');

export function makePinCookieToken(pin) {
  return crypto
    .createHash('sha256')
    .update(`luna_remote::${INSTANCE_SECRET}::${String(pin || '')}`)
    .digest('hex');
}

export function parseCookies(cookieHeader) {
  const out = {};
  const raw = String(cookieHeader || '');
  for (const part of raw.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const k = part.slice(0, eq).trim();
    const v = part.slice(eq + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

export function isRemoteRequest(req) {
  if (process.env.LUNA_CLOUD === '1') return true;
  const host = String(req.headers?.host || '').toLowerCase();
  if (host && !host.startsWith('localhost') && !host.startsWith('127.0.0.1')) {
    return true;
  }
  if (req.headers['cf-connecting-ip'] || req.headers['cf-ray'] || req.headers['x-forwarded-for']) {
    return true;
  }
  const addr = String(req.socket?.remoteAddress || '');
  if (addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1') {
    return false;
  }
  return true;
}

export function buildRemotePinLoginHtml(errorMsg = '') {
  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Luna — Đăng nhập Truy cập Đa thiết bị</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Segoe UI', system-ui, sans-serif; }
    body {
      min-height: 100vh;
      display: grid;
      place-items: center;
      background: #ececf0;
      color: #222834;
      padding: 20px;
    }
    .card {
      width: min(400px, 100%);
      background: #ffffff;
      border-radius: 26px;
      padding: 30px 26px;
      box-shadow: 0 24px 54px -18px rgba(30, 41, 59, 0.18);
      text-align: center;
      border: 1.5px solid #ffffff;
    }
    .logo {
      width: 58px; height: 58px; margin: 0 auto 14px;
      border-radius: 18px;
      background: linear-gradient(135deg, #fff2e6, #ffe3c8);
      display: grid; place-items: center;
      font-size: 1.7rem;
      box-shadow: 0 10px 20px -8px rgba(249, 115, 22, 0.35);
    }
    h1 { font-size: 1.35rem; font-weight: 800; margin-bottom: 6px; }
    p { font-size: 0.86rem; color: #566175; margin-bottom: 20px; line-height: 1.5; }
    input {
      width: 100%;
      padding: 13px 16px;
      border-radius: 14px;
      border: 1.5px solid rgba(148, 163, 184, 0.45);
      font-size: 1.15rem;
      font-weight: 700;
      text-align: center;
      letter-spacing: 0.2em;
      outline: none;
      margin-bottom: 14px;
    }
    input:focus { border-color: #f97316; }
    button {
      width: 100%;
      padding: 13px 18px;
      border: none;
      border-radius: 999px;
      background: linear-gradient(180deg, #ff8f35 0%, #f76b11 100%);
      color: #fff;
      font-size: 0.95rem;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 10px 22px -6px rgba(249, 115, 22, 0.55);
    }
    .err { color: #dc2626; font-size: 0.82rem; font-weight: 700; margin-bottom: 12px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="logo">🌙</div>
    <h1>Trung tâm Trợ lý ảo Luna</h1>
    <p>Nhập mã PIN bảo mật của anh Hiếu để điều khiển Luna từ thiết bị này.</p>
    ${errorMsg ? `<div class="err">${errorMsg}</div>` : ''}
    <form method="GET" action="/">
      <input type="password" name="pin" inputmode="numeric" placeholder="••••" autofocus required />
      <button type="submit">Mở khóa Luna →</button>
    </form>
  </div>
</body>
</html>`;
}
