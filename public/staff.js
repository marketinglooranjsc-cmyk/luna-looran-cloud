(function () {
  'use strict';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (s) => document.querySelector(s);
  const fmt = (n) => Number(n || 0).toLocaleString('vi-VN');
  let tiktokLoaded = false;

  async function boot() {
    try {
      const me = await (await fetch('/api/auth/me')).json();
      $('#stUser').textContent = `${me.name}${me.role === 'admin' ? ' · Admin' : ''}`;
    } catch { /* ignore */ }
    window.LunaOrderHub.mount($('#stOrderMount'), 'content');
  }

  document.querySelectorAll('.st-tab').forEach((b) =>
    b.addEventListener('click', () => {
      document.querySelectorAll('.st-tab').forEach((x) => x.classList.toggle('active', x === b));
      document.querySelectorAll('.st-pane').forEach((p) => p.classList.toggle('active', p.id === `pane-${b.dataset.tab}`));
      if (b.dataset.tab === 'tiktok' && !tiktokLoaded) loadTikTok();
    })
  );

  $('#stLogout').addEventListener('click', async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    location.href = '/?t=' + Date.now();
  });

  const kpiVal = (k) => (k.rawVal ? esc(k.rawVal) : `${esc(k.prefix || '')}${fmt(k.num)}${esc(k.suffix || '')}`);

  function videoTable(title, rows, withSaves) {
    if (!rows?.length) return '';
    return `<div class="tk-sec">${esc(title)}</div><div class="tk-tablewrap"><table class="tk-table"><thead><tr>
      <th>Đăng lúc</th><th>Nội dung</th><th>Dài</th><th class="n">Lượt xem</th><th class="n">Thích</th>${withSaves ? '<th class="n">Lưu</th><th class="n">Follow mới</th>' : ''}</tr></thead><tbody>
      ${rows.map((v) => `<tr><td>${esc(v.posted)}</td><td class="t">${esc(v.title)}</td><td>${esc(v.dur)}</td><td class="n"><b>${fmt(v.views)}</b></td><td class="n">${esc(v.likes)}</td>${withSaves ? `<td class="n">${esc(v.saves)}</td><td class="n">${v.follows ? '+' + esc(v.follows) : '0'}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
  }

  async function loadTikTok() {
    const box = $('#stTikTok');
    try {
      const j = await (await fetch('/api/staff/tiktok')).json();
      if (!j.ok) throw new Error(j.error || 'Không tải được số liệu.');
      const d = j.dashboard;
      tiktokLoaded = true;
      const maxH = Math.max(...(d.hourlyFollowers || []).map((x) => x.v), 1);
      box.innerHTML = `
        <div class="tk-head"><h2>🎵 Kênh TikTok ${esc(d.channel)}</h2><span>${esc(d.weekLabel || '')} · cập nhật ${esc(d.syncedAt || '')} · ${fmt(d.totalPosts)} bài đăng</span></div>
        <div class="tk-grid4">${(d.kpis || []).map((k) => `<div class="tk-card tk-kpi"><small>${esc(k.title)}</small><strong>${kpiVal(k)}</strong><span class="d ${/^\s*(-|↘)/.test(String(k.delta)) ? 'neg' : ''}">${esc(k.delta)}</span><p>${esc(k.sub)}</p></div>`).join('')}</div>
        <div class="tk-two">
          <div class="tk-card"><h3>🧭 Nguồn lượt xem</h3>${(d.trafficSources || []).map((g) => `<div class="tk-grp"><b>${esc(g.group)}</b><small>${esc(g.note)}</small>
            <div class="tk-bar">${g.segments.map((s) => `<div class="tk-seg" style="width:${s.pct}%;background:${esc(s.color)}" title="${esc(s.label)} ${s.pct}%"></div>`).join('')}</div>
            <div class="tk-leg">${g.segments.map((s) => `<span><i style="background:${esc(s.color)}"></i>${esc(s.label)} <b>${s.pct}%</b></span>`).join('')}</div></div>`).join('')}</div>
          <div class="tk-card"><h3>⏰ Follower online theo giờ</h3><div class="tk-hours">${(d.hourlyFollowers || []).map((h) => `<div class="tk-hcol" title="${esc(h.h)}: ${h.v}"><div class="tk-hbar ${h.tag === 'peak' ? 'peak' : ''}" style="height:${Math.max(4, Math.round((h.v / maxH) * 100))}%"></div>${esc(h.h.replace('h', ''))}</div>`).join('')}</div></div>
        </div>
        <div class="tk-sec">📅 Diễn biến theo ngày</div>
        <div class="tk-tablewrap"><table class="tk-table"><thead><tr><th>Ngày</th><th class="n">Lượt xem</th><th class="n">Xem hồ sơ</th><th class="n">Thích</th><th class="n">Chia sẻ</th><th class="n">Follow ròng</th><th class="n">Follower</th><th class="n">Người xem</th></tr></thead><tbody>
          ${(d.dailyRows || []).map((r) => `<tr><td><b>${esc(r.date)}</b></td><td class="n"><b>${esc(r.views)}</b></td><td class="n">${esc(r.profileViews)}</td><td class="n">${esc(r.likes)}</td><td class="n">${esc(r.shares)}</td><td class="n">${esc(r.netFollow)}</td><td class="n">${esc(r.followers)}</td><td class="n">${esc(r.viewers)}</td></tr>`).join('')}</tbody></table></div>
        ${videoTable('🔥 Video nổi bật', d.topVideos, true)}
        ${videoTable('🌱 Video mới đăng', d.newVideos, false)}
        ${(d.coreInsights || []).length ? `<div class="tk-sec">💡 Nhận định</div><div class="tk-grid4">${d.coreInsights.map((c) => `<div class="tk-card tk-ins"><b>${esc(c.badge)}</b><h4>${esc(c.title)}</h4><p>${esc(c.desc)}</p></div>`).join('')}</div>` : ''}`;
    } catch (err) {
      box.innerHTML = `<div class="st-empty">${esc(err.message)}</div>`;
    }
  }

  boot();
})();
