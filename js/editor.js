'use strict';
/* =========================================================
   HALAMAN CATAT: peta, pencarian tempat, rute, simpan
   ========================================================= */

let map = null, markers = [], routeLayers = [], routeSeq = 0, routeTimer = null;
const blankPoint = () => ({name: '', lat: null, lng: null});
const LOADING_NAME = 'Memuat nama lokasi…';

function newEditor() {
  return {
    id: null, createdAt: null,
    points: [blankPoint(), blankPoint()], // [awal, ...singgah, tujuan]
    active: 0,                            // titik yang diisi saat peta diketuk
    routeKm: null, geom: null, source: null,
    kmManual: false, round: false,
    date: toLocalInput(new Date()), vehicle: state.vehicles[0] || '',
    lesson: false, rating: 0, note: ''
  };
}
let ed = newEditor();

/* Pin peta (gaya di css/catat.css → .mk) */
function markerIcon(cls, tag) {
  return L.divIcon({className: '', html: `<div class="mk ${cls}"><span>${tag}</span></div>`, iconSize: [30, 30], iconAnchor: [15, 30]});
}
/* Gambar garis rute (warna dari --route & --route-casing di css/tema.css) */
function routeLines(geom, dashed, target, weight = 5) {
  return [
    L.polyline(geom, {color: cssVar('--route-casing', '#fff'), weight: weight + 4, opacity: .9, interactive: false}).addTo(target),
    L.polyline(geom, {color: cssVar('--route', '#1a73e8'), weight, dashArray: dashed ? '6 8' : null, interactive: false}).addTo(target)
  ];
}

/* ---------- Peta ---------- */
function initMap() {
  if (map) return;
  if (typeof L === 'undefined') {
    $('#map').innerHTML = '<div class="map-fail">Peta gagal dimuat. Periksa koneksi internet lalu muat ulang halaman.</div>';
    return;
  }
  const last = latestTrip();
  const lp = last && last.points && last.points[last.points.length - 1];
  map = L.map('map').setView(lp ? [lp.lat, lp.lng] : DEFAULT_CENTER, DEFAULT_ZOOM);
  L.tileLayer(TILE_URL, {attribution: TILE_ATTR, subdomains: 'abcd', maxZoom: 19}).addTo(map);
  map.on('click', e => setPoint(ed.active, e.latlng.lat, e.latlng.lng, null));
  drawMarkers();
  drawRoute();
}
const latestTrip = () => [...state.trips].sort((a, b) => b.date.localeCompare(a.date))[0];

function ptMeta(i) {
  const n = ed.points.length;
  if (i === 0) return {cls: 'start', tag: 'A', name: 'Titik awal'};
  if (i === n - 1) return {cls: 'end', tag: 'B', name: 'Tujuan'};
  return {cls: 'stop', tag: String(i), name: 'Singgah ' + i};
}

/* ---------- Daftar input titik ---------- */
function renderPoints() {
  const box = $('#pts');
  box.innerHTML = ed.points.map((p, i) => {
    const m = ptMeta(i), set = p.lat != null, isStop = m.cls === 'stop';
    const endBtn = isStop
      ? `<button class="pt-btn x" data-act="remove" aria-label="Hapus singgah">✕</button>`
      : (set ? `<button class="pt-btn x" data-act="clear" aria-label="Kosongkan">✕</button>` : '');
    return `<div class="pt ${m.cls} ${set ? 'set' : ''} ${ed.active === i ? 'active' : ''}" data-i="${i}">
      <span class="pt-dot">${m.tag}</span>
      <div class="pt-field"><input type="search" enterkeyhint="search" autocomplete="off" placeholder="${m.name}: cari tempat atau ketuk peta" value="${esc(p.name)}"><div class="results"></div></div>
      <button class="pt-btn" data-act="search" aria-label="Cari">🔍</button>${endBtn}
    </div>`;
  }).join('');

  box.querySelectorAll('.pt').forEach(row => {
    const i = +row.dataset.i, input = row.querySelector('input');
    input.addEventListener('focus', () => setActive(i));
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); search(i, input.value); } });
    row.querySelector('[data-act=search]').addEventListener('click', () => { setActive(i); search(i, input.value); });
    const rm = row.querySelector('[data-act=remove]');
    if (rm) rm.addEventListener('click', () => { ed.points.splice(i, 1); ed.active = Math.min(ed.active, ed.points.length - 1); afterPointsChange(); });
    const cl = row.querySelector('[data-act=clear]');
    if (cl) cl.addEventListener('click', () => { ed.points[i] = blankPoint(); ed.active = i; afterPointsChange(); });
    row.querySelector('.pt-dot').addEventListener('click', () => {
      setActive(i);
      const p = ed.points[i];
      if (p.lat != null && map) map.panTo([p.lat, p.lng]);
    });
  });
  updateHint();
  renderQuick();
}

function setActive(i) {
  ed.active = i;
  document.querySelectorAll('.pt').forEach(r => r.classList.toggle('active', +r.dataset.i === i));
  updateHint();
}
function updateHint() {
  $('#mapHint').innerHTML = `Ketuk peta untuk mengisi <b>${ptMeta(ed.active).name}</b>`;
}

/* ---------- Pintasan: tujuan terakhir, ulangi rute, tempat favorit ---------- */
function renderQuick() {
  const q = $('#quickPicks');
  const chips = [];
  const filled = ed.points.some(p => p.lat != null);
  const last = latestTrip();
  if (!filled && last && last.points && last.points.length) {
    const lp = last.points[last.points.length - 1];
    chips.push({label: `📍 Mulai dari ${short(lp.name || 'tujuan terakhir')}`, fn: () => setPoint(0, lp.lat, lp.lng, lp.name)});
    chips.push({label: '↩︎ Ulangi rute terakhir', fn: () => {
      ed.points = last.points.map(p => ({...p}));
      ed.round = !!last.round; $('#inRound').checked = ed.round;
      ed.active = ed.points.length - 1;
      afterPointsChange();
    }});
  }
  if (!filled) {
    const freq = new Map();
    state.trips.forEach(t => (t.points || []).forEach(p => {
      if (!p.name) return;
      const k = short(p.name), f = freq.get(k) || {n: 0, p};
      f.n++; freq.set(k, f);
    }));
    [...freq.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 4).forEach(([k, f]) => {
      if (!chips.some(c => c.label.includes(k))) chips.push({label: k, fn: () => setPoint(ed.active, f.p.lat, f.p.lng, f.p.name)});
    });
  }
  q.innerHTML = chips.map((c, i) => `<button data-q="${i}">${esc(c.label)}</button>`).join('');
  q.style.display = chips.length ? 'flex' : 'none';
  q.querySelectorAll('button').forEach(b => b.onclick = () => chips[+b.dataset.q].fn());
}

/* ---------- Mengisi titik ---------- */
function setPoint(i, lat, lng, name) {
  if (i == null || i >= ed.points.length) i = ed.points.length - 1;
  ed.points[i] = {name: name || LOADING_NAME, lat, lng};
  const nextEmpty = ed.points.findIndex((p, j) => p.lat == null && j !== i);
  ed.active = nextEmpty >= 0 ? nextEmpty : i;
  afterPointsChange();
  if (!name) reverseName(i, lat, lng);
}

function afterPointsChange() {
  renderPoints();
  drawMarkers();
  scheduleRoute();
}

/* Cari nama lokasi dari koordinat (setelah peta diketuk) */
async function reverseName(i, lat, lng) {
  let label = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  try {
    const r = await fetch(`${NOMINATIM}reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=16&addressdetails=1&accept-language=id`);
    const j = await r.json();
    const a = j.address || {};
    const parts = [j.name, a.road, a.village || a.suburb || a.neighbourhood || a.hamlet, a.town || a.city || a.municipality || a.county].filter(Boolean);
    const uniq = [...new Set(parts)].slice(0, 2);
    if (uniq.length) label = uniq.join(', ');
  } catch (e) { /* pakai koordinat */ }
  const p = ed.points[i];
  if (p && p.lat === lat && p.lng === lng) { p.name = label; renderPoints(); }
}

/* Cari tempat dari nama */
async function search(i, q) {
  q = String(q || '').trim();
  const row = document.querySelector(`.pt[data-i="${i}"]`);
  if (!row) return;
  const res = row.querySelector('.results');
  res.classList.add('show');
  if (q.length < 2) { res.innerHTML = '<div class="info">Ketik minimal 2 huruf, lalu tekan 🔍</div>'; return; }
  res.innerHTML = '<div class="info">Mencari…</div>';
  try {
    let url = `${NOMINATIM}search?format=jsonv2&q=${encodeURIComponent(q)}&countrycodes=${SEARCH_COUNTRY}&limit=6&accept-language=id&addressdetails=1`;
    if (map) {
      const b = map.getBounds().pad(1.5);
      url += `&viewbox=${b.getWest()},${b.getNorth()},${b.getEast()},${b.getSouth()}&bounded=0`;
    }
    const arr = await (await fetch(url)).json();
    if (!arr.length) { res.innerHTML = '<div class="info">Tidak ditemukan. Coba nama lain, atau ketuk langsung di peta.</div>'; return; }
    res.innerHTML = arr.map((x, k) => `<button data-k="${k}"><b>${esc(x.name || x.display_name.split(',')[0])}</b><span>${esc(x.display_name)}</span></button>`).join('');
    res.querySelectorAll('button').forEach(btn => btn.addEventListener('click', ev => {
      ev.stopPropagation();
      const x = arr[+btn.dataset.k], a = x.address || {};
      const title = x.name || x.display_name.split(',')[0];
      const area = a.town || a.city || a.municipality || a.county || '';
      setPoint(i, +x.lat, +x.lon, area && area !== title ? `${title}, ${area}` : title);
      if (map) map.setView([+x.lat, +x.lon], Math.max(map.getZoom(), 14));
    }));
  } catch (e) {
    res.innerHTML = '<div class="info">Pencarian gagal. Periksa koneksi internet.</div>';
  }
}
// tutup hasil pencarian kalau mengetuk di luar
document.addEventListener('click', e => {
  if (!e.target.closest('.pt-field') && !e.target.closest('[data-act=search]')) {
    document.querySelectorAll('.results.show').forEach(r => r.classList.remove('show'));
  }
});

/* ---------- Pin & rute di peta ---------- */
function drawMarkers() {
  if (!map) return;
  markers.forEach(m => map.removeLayer(m));
  markers = [];
  ed.points.forEach((p, i) => {
    if (p.lat == null) return;
    const m = ptMeta(i);
    const mk = L.marker([p.lat, p.lng], {icon: markerIcon(m.cls, m.tag), draggable: true}).addTo(map);
    mk.on('dragend', () => {
      const ll = mk.getLatLng();
      ed.points[i] = {name: LOADING_NAME, lat: ll.lat, lng: ll.lng};
      afterPointsChange();
      reverseName(i, ll.lat, ll.lng);
    });
    mk.on('click', () => setActive(i));
    markers.push(mk);
  });
}

function scheduleRoute() { clearTimeout(routeTimer); routeTimer = setTimeout(computeRoute, 350); }
function setStatus(msg) { const s = $('#mapStatus'); s.textContent = msg || ''; s.classList.toggle('show', !!msg); }

async function computeRoute() {
  const pts = ed.points.filter(p => p.lat != null);
  const seq = ++routeSeq;
  if (pts.length < 2) { ed.routeKm = null; ed.geom = null; ed.source = null; drawRoute(); updateKm(); return; }
  setStatus('Menghitung rute…');
  const coords = pts.map(p => `${p.lng.toFixed(6)},${p.lat.toFixed(6)}`).join(';');
  try {
    const j = await (await fetch(`${OSRM}${coords}?overview=full&geometries=geojson`)).json();
    if (seq !== routeSeq) return;
    if (j.code !== 'Ok' || !j.routes || !j.routes.length) throw new Error(j.code);
    ed.routeKm = j.routes[0].distance / 1000;
    ed.geom = j.routes[0].geometry.coordinates.map(([x, y]) => [y, x]);
    ed.source = 'jalan';
    setStatus('');
  } catch (e) {
    if (seq !== routeSeq) return;
    // cadangan: garis lurus
    let km = 0;
    for (let k = 1; k < pts.length; k++) km += haversine(pts[k - 1], pts[k]);
    ed.routeKm = km; ed.geom = pts.map(p => [p.lat, p.lng]); ed.source = 'lurus';
    setStatus('Rute jalan gagal dimuat, sementara pakai garis lurus');
    setTimeout(() => setStatus(''), 4000);
  }
  drawRoute(); updateKm(); fitAll();
}

function drawRoute() {
  if (!map) return;
  routeLayers.forEach(l => map.removeLayer(l));
  routeLayers = [];
  if (ed.geom && ed.geom.length >= 2) routeLayers = routeLines(ed.geom, ed.source === 'lurus', map);
}
function fitAll() {
  if (!map) return;
  const ll = ed.geom && ed.geom.length ? ed.geom : ed.points.filter(p => p.lat != null).map(p => [p.lat, p.lng]);
  if (ll.length >= 2) map.fitBounds(L.latLngBounds(ll), {padding: [36, 36], maxZoom: 16});
}

/* ---------- Kotak km ---------- */
const autoKm = () => ed.routeKm == null ? null : ed.routeKm * (ed.round ? 2 : 1);
function updateKm() {
  const a = autoKm(), calc = $('#kmCalc');
  if (a == null) {
    calc.innerHTML = 'Pilih titik awal dan tujuan untuk menghitung km.';
  } else {
    const src = ed.source === 'lurus' ? 'Jarak garis lurus' : 'Jarak rute jalan';
    calc.innerHTML = ed.round ? `${src}: <b>${fmt(ed.routeKm)} km</b> × 2 (PP) = <b>${fmt(a)} km</b>` : `${src}: <b>${fmt(a)} km</b>`;
    if (ed.kmManual) calc.innerHTML += ' · <span class="edited">diedit manual</span>';
  }
  if (!ed.kmManual) $('#inKm').value = a == null ? '' : kmToInput(a);
  $('#btnKmReset').classList.toggle('show', ed.kmManual && a != null);
}
$('#inKm').addEventListener('input', () => { ed.kmManual = true; updateKm(); });
$('#btnKmReset').addEventListener('click', () => { ed.kmManual = false; updateKm(); });
$('#inRound').addEventListener('change', e => { ed.round = e.target.checked; updateKm(); });
$('#btnAddStop').addEventListener('click', () => {
  ed.points.splice(ed.points.length - 1, 0, blankPoint());
  ed.active = ed.points.length - 2;
  afterPointsChange();
  setTimeout(() => { const inp = document.querySelector(`.pt[data-i="${ed.active}"] input`); if (inp) inp.focus(); }, 30);
});
$('#btnSwap').addEventListener('click', () => { ed.points.reverse(); afterPointsChange(); });

/* ---------- Rating bintang ---------- */
function renderStars() {
  $('#stars').innerHTML = [1, 2, 3, 4, 5].map(n => `<button type="button" class="${n <= ed.rating ? 'on' : ''}" data-n="${n}" aria-label="${n} bintang">⭐</button>`).join('');
  $('#starsCap').textContent = STAR_CAP[ed.rating] || 'Opsional, ketuk lagi untuk menghapus';
  $('#stars').querySelectorAll('button').forEach(b => b.onclick = () => {
    const n = +b.dataset.n;
    ed.rating = ed.rating === n ? 0 : n;
    renderStars();
  });
}

function fillVehicleSelect(selected) {
  const opts = [...state.vehicles];
  if (selected && !opts.includes(selected)) opts.push(selected);
  $('#inVehicle').innerHTML = opts.map(v => `<option ${v === selected ? 'selected' : ''}>${esc(v)}</option>`).join('');
}

/* ---------- Isi form dari data editor ---------- */
function loadEditorToForm() {
  $('#inRound').checked = ed.round;
  $('#inDate').value = ed.date;
  fillVehicleSelect(ed.vehicle);
  $('#inLesson').checked = ed.lesson;
  $('#inNote').value = ed.note;
  $('#editingBar').classList.toggle('show', !!ed.id);
  $('#btnSave').textContent = ed.id ? 'Simpan perubahan' : 'Simpan perjalanan';
  renderStars(); renderPoints(); drawMarkers(); drawRoute(); updateKm();
}
function resetEditor() { ed = newEditor(); loadEditorToForm(); setStatus(''); }
$('#btnCancelEdit').addEventListener('click', () => { resetEditor(); show('history'); });

/* Kurangi titik garis rute supaya hemat penyimpanan */
function simplify(geom, maxPts = 300) {
  if (!geom) return null;
  const step = Math.max(1, Math.ceil(geom.length / maxPts));
  const out = geom.filter((_, i) => i % step === 0);
  const lastP = geom[geom.length - 1];
  if (out[out.length - 1] !== lastP) out.push(lastP);
  return out.map(([a, b]) => [+a.toFixed(5), +b.toFixed(5)]);
}

/* ---------- Simpan ---------- */
$('#btnSave').addEventListener('click', () => {
  const pts = ed.points.filter(p => p.lat != null);
  if (pts.length < 2) { toast('Isi titik awal dan tujuan dulu'); return; }
  const km = parseKm($('#inKm').value);
  if (!(km > 0)) { toast('Jarak km belum valid'); return; }
  const date = $('#inDate').value;
  if (!date) { toast('Isi tanggal & jam'); return; }

  const before = compute(state.trips).res;
  const trip = {
    id: ed.id || uid(), createdAt: ed.createdAt || Date.now(), date,
    points: pts.map(p => ({
      name: p.name === LOADING_NAME ? `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}` : p.name,
      lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6)
    })),
    round: ed.round,
    routeKm: ed.routeKm != null ? +ed.routeKm.toFixed(2) : null,
    source: ed.source,
    km: Math.round(km * 10) / 10,
    kmManual: ed.kmManual,
    vehicle: $('#inVehicle').value,
    lesson: $('#inLesson').checked,
    rating: ed.rating,
    note: $('#inNote').value.trim(),
    geom: simplify(ed.geom)
  };

  const wasEdit = !!ed.id;
  const idx = state.trips.findIndex(t => t.id === trip.id);
  if (idx >= 0) state.trips[idx] = trip; else state.trips.push(trip);
  if (!persist()) return;

  const after = compute(state.trips).res;
  const fresh = BADGES.filter(b => after[b.id].unlockedAt && !before[b.id].unlockedAt);
  resetEditor();
  show(wasEdit ? 'history' : 'home');
  toast(wasEdit ? 'Perubahan tersimpan' : `Perjalanan ${fmt(trip.km)} km tersimpan`);
  if (fresh.length) celebrate(fresh);
});
