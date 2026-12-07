'use strict';
/* =========================================================
   TAMPILAN: Beranda, Riwayat, Koleksi Badge
   Isi HTML dibuat di sini; gayanya ada di folder css/.
   ========================================================= */

function render() {
  const C = compute(state.trips);
  renderHome(C);
  renderHistory();
  renderBadges(C);
}

/* Medali badge (warna dari class tone di css/badge.css) */
function medalHTML(b) {
  const inner = b.num ? `<span class="num">${b.num}<small>KM</small></span>` : `<span class="em">${b.em}</span>`;
  return `<div class="medal ${b.tone}">${inner}</div>`;
}

/* ================= BERANDA ================= */
function renderHome(C) {
  const total = C.totals.km;
  $('#odo').textContent = fmt(total);

  // progres jalan menuju target km berikutnya
  const kmGoals = BADGES.filter(b => b.type === 'km').map(b => b.goal);
  const next = kmGoals.find(g => total < g - 1e-6);
  const prev = [0, ...kmGoals].filter(g => g <= total + 1e-6).pop() || 0;
  let pct = 100;
  if (next) {
    pct = Math.max(0, Math.min(100, (total - prev) / (next - prev) * 100));
    $('#heroNext').innerHTML = `<b>${fmt(next - total)} km</b> lagi menuju badge ${fmt(next, 0)} km`;
  } else {
    $('#heroNext').innerHTML = `<b>Semua target km tercapai!</b> Kamu sudah lewat 1.000 km 🎉`;
  }
  $('#roadFill').style.width = pct + '%';
  $('#roadCar').style.left = Math.max(5, Math.min(95, pct)) + '%';

  // statistik
  $('#stTrips').textContent = C.totals.trips;
  $('#stDays').textContent = C.days;
  $('#stLessons').innerHTML = `${Math.min(C.totals.lessons, 99)}<small>/8</small>`;
  $('#lessonDots').innerHTML = Array.from({length: 8}, (_, i) => `<i class="${i < C.totals.lessons ? 'on' : ''}"></i>`).join('');
  $('#stStreak').innerHTML = `${C.currentStreak}<small> ${C.currentStreak ? '🔥' : ''}</small>`;

  const ym = todayKey().slice(0, 7);
  const monthKm = state.trips.filter(t => t.date.startsWith(ym)).reduce((s, t) => s + (+t.km || 0), 0);
  $('#monthKm').textContent = `${fmt(monthKm)} km bulan ini`;
  renderWeekChart();

  // badge terdekat
  const locked = BADGES.filter(b => !C.res[b.id].unlockedAt)
    .map(b => ({b, p: Math.min(1, C.res[b.id].value / b.goal)}))
    .sort((x, y) => y.p - x.p);
  const nb = $('#nextBadgeCard');
  if (!locked.length) {
    nb.innerHTML = `<div class="label">Badge</div><b>Semua badge sudah terkumpul. Luar biasa! 🏆</b>`;
  } else {
    const {b, p} = locked[0];
    nb.innerHTML = `<div class="label">Badge terdekat</div>
      <div class="next-badge">${medalHTML(b)}
        <div class="info"><b>${esc(b.title)}</b><div class="desc">${esc(b.desc)}</div>
          <div class="mini"><i style="width:${p * 100}%"></i></div>
          <div class="prog">${fmt(C.res[b.id].value)} / ${fmt(b.goal, 0)} ${UNITS[b.type]}</div>
        </div></div>`;
  }

  // perjalanan terakhir
  const last = C.sorted[C.sorted.length - 1];
  const box = $('#lastTripBox');
  box.innerHTML = last
    ? `<div class="label section-label">Perjalanan terakhir</div>${tripCard(last)}`
    : `<div class="card empty"><div class="big">🛞</div><b>Belum ada perjalanan</b>
        <p>Catat perjalanan pertamamu dan buka badge Hari Pertama.</p>
        <button class="btn primary" data-go="add">Catat perjalanan</button></div>`;
  bindTripCards(box);
  const go = box.querySelector('[data-go]');
  if (go) go.onclick = () => show('add');

  // pengingat backup
  const bb = $('#backupBanner');
  const stale = state.trips.length >= 3 && (!state.lastBackup || Date.now() - state.lastBackup > BACKUP_REMINDER_DAYS * 864e5);
  bb.innerHTML = stale
    ? `<div class="banner"><span class="ico">💾</span>
        <span class="txt">${state.lastBackup ? `Sudah lebih dari ${BACKUP_REMINDER_DAYS} hari sejak backup terakhir.` : 'Data kamu belum pernah di-backup.'} Simpan cadangan supaya aman.</span>
        <button class="btn sm dark" id="bbGo">Backup</button></div>`
    : '';
  const bbGo = $('#bbGo');
  if (bbGo) bbGo.onclick = openSettings;

  // tawaran instal aplikasi (muncul hanya di browser yang mendukung)
  const ib = $('#installBanner');
  const canInstall = typeof installPrompt !== 'undefined' && installPrompt;
  ib.innerHTML = canInstall
    ? `<div class="banner"><span class="ico">📲</span>
        <span class="txt">Pasang Jejak Setir di layar utama supaya bisa dibuka seperti aplikasi.</span>
        <button class="btn sm primary" id="ibGo">Instal</button></div>`
    : '';
  const ibGo = $('#ibGo');
  if (ibGo) ibGo.onclick = installApp;
}

/* Grafik batang km 8 minggu terakhir (warna di css/beranda.css) */
function renderWeekChart() {
  const weeks = 8, now = new Date();
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  const starts = Array.from({length: weeks}, (_, i) => { const d = new Date(monday); d.setDate(d.getDate() - 7 * (weeks - 1 - i)); return d; });
  const vals = starts.map(s => {
    const e = new Date(s); e.setDate(e.getDate() + 7);
    return state.trips.filter(t => { const d = parseLocal(t.date); return d >= s && d < e; }).reduce((a, t) => a + (+t.km || 0), 0);
  });
  const max = Math.max(...vals, 1);
  const W = 320, H = 130, top = 18, base = 104, bw = 26, gap = (W - bw * weeks) / (weeks - 1);

  let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik km per minggu">`;
  svg += `<line class="axis" x1="0" x2="${W}" y1="${base + .5}" y2="${base + .5}"/>`;
  vals.forEach((v, i) => {
    const x = i * (bw + gap), h = v ? Math.max(4, (base - top) * v / max) : 0, y = base - h;
    const isNow = i === weeks - 1;
    if (h) svg += `<rect class="bar ${isNow ? 'now' : ''}" x="${x}" y="${y}" width="${bw}" height="${h}" rx="5"/>`;
    else svg += `<rect class="bar zero" x="${x}" y="${base - 3}" width="${bw}" height="3" rx="1.5"/>`;
    if (v) svg += `<text class="val" x="${x + bw / 2}" y="${y - 5}" text-anchor="middle">${fmt(v, v < 10 ? 1 : 0)}</text>`;
    svg += `<text class="tick" x="${x + bw / 2}" y="${base + 16}" text-anchor="middle">${isNow ? 'Ini' : starts[i].getDate() + ' ' + BLN[starts[i].getMonth()]}</text>`;
  });
  $('#weekChart').innerHTML = svg + '</svg>';
}

/* ================= KARTU PERJALANAN ================= */
function routeLabel(t) {
  const p = t.points || [];
  if (!p.length) return 'Perjalanan';
  return `${short(p[0].name || 'Titik awal')} → ${short(p[p.length - 1].name || 'Tujuan')}`;
}

function tripCard(t) {
  const d = parseLocal(t.date);
  const stops = (t.points || []).length - 2;
  const chips = [
    t.lesson ? '<span class="chip y">🎓 Kursus</span>' : '',
    t.round ? '<span class="chip b">PP</span>' : '',
    stops > 0 ? `<span class="chip">+${stops} singgah</span>` : '',
    t.vehicle ? `<span class="chip">${esc(t.vehicle)}</span>` : '',
    t.rating ? `<span class="chip">${'★'.repeat(t.rating)}</span>` : ''
  ].join('');
  return `<button class="trip" data-id="${esc(t.id)}">
    <div class="d"><b>${d.getDate()}</b><small>${BLN[d.getMonth()]}</small></div>
    <div class="m"><div class="route">${esc(routeLabel(t))}</div><div class="sub">${chips}</div></div>
    <div class="km">${fmt(t.km)}<small>km</small></div></button>`;
}

function bindTripCards(root) {
  root.querySelectorAll('.trip').forEach(el => el.onclick = () => openDetail(el.dataset.id));
}

/* ================= RIWAYAT ================= */
function renderHistory() {
  const list = $('#historyList');
  if (!state.trips.length) {
    list.innerHTML = `<div class="card empty"><div class="big">🗺️</div><b>Riwayat masih kosong</b><p>Perjalanan yang kamu simpan akan muncul di sini.</p></div>`;
    return;
  }
  const sorted = [...state.trips].sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0));
  const groups = new Map();
  for (const t of sorted) {
    const k = t.date.slice(0, 7);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(t);
  }
  let html = '';
  for (const [k, arr] of groups) {
    const [y, m] = k.split('-').map(Number);
    const sum = arr.reduce((s, t) => s + (+t.km || 0), 0);
    html += `<div class="month"><span>${BULAN[m - 1]} ${y}</span><span>${fmt(sum)} km · ${arr.length} trip</span></div>`;
    html += arr.map(tripCard).join('');
  }
  list.innerHTML = html;
  bindTripCards(list);
}

/* ================= KOLEKSI BADGE ================= */
function renderBadges(C) {
  const card = b => {
    const r = C.res[b.id], un = !!r.unlockedAt, p = Math.min(1, r.value / b.goal);
    const info = un
      ? `<div class="bs">${fmtDate(r.unlockedAt)}</div>`
      : `<div class="mini"><i style="width:${p * 100}%"></i></div><div class="bs">${fmt(Math.min(r.value, b.goal))}/${fmt(b.goal, 0)} ${UNITS[b.type]}</div>`;
    return `<button class="bdg ${un ? '' : 'locked'}" data-b="${b.id}">${medalHTML(b)}<div class="bt">${esc(b.title)}</div>${info}</button>`;
  };
  $('#badgeMain').innerHTML = BADGES.filter(b => !b.extra).map(card).join('');
  $('#badgeExtra').innerHTML = BADGES.filter(b => b.extra).map(card).join('');

  const got = BADGES.filter(b => C.res[b.id].unlockedAt).length, all = BADGES.length;
  const R = 26, circ = 2 * Math.PI * R;
  $('#badgeSummary').innerHTML = `
    <svg class="ring" width="66" height="66" viewBox="0 0 66 66">
      <circle class="track" cx="33" cy="33" r="${R}" fill="none" stroke-width="8"/>
      <circle class="bar" cx="33" cy="33" r="${R}" fill="none" stroke-width="8" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${circ * (1 - got / all)}" transform="rotate(-90 33 33)"/>
      <text x="33" y="38" text-anchor="middle">${got}</text>
    </svg>
    <div><b>${got} dari ${all} badge</b><div class="muted">Ketuk badge untuk melihat syaratnya.</div></div>`;

  document.querySelectorAll('.bdg').forEach(el => el.onclick = () => {
    const b = BADGES.find(x => x.id === el.dataset.b);
    showBadgeInfo(b, C.res[b.id]);
  });
}
