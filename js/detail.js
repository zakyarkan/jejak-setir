'use strict';
/* =========================================================
   PANEL DETAIL PERJALANAN (dibuka dari Riwayat/Beranda)
   ========================================================= */

let detailMap = null;

function openDetail(id) {
  const t = state.trips.find(x => x.id === id);
  if (!t) return;
  const pts = t.points || [];
  const routeTxt = pts.map((p, i) => `${i === 0 ? '🟢' : i === pts.length - 1 ? '🔴' : '🔵'} ${esc(p.name)}`).join('<br>');

  $('#detailBody').innerHTML = `<div class="grab"></div>
    <h2 class="detail-title">${esc(routeLabel(t))}</h2>
    <div class="detail-date">${fmtDateTime(t.date)}</div>
    <div id="detailMap"></div>
    <div class="card detail-card">
      <div class="kv"><span>Jarak</span><span class="km-val">${fmt(t.km)} km</span></div>
      ${t.routeKm != null ? `<div class="kv"><span>Hitungan peta</span><span>${fmt(t.routeKm)} km ${t.source === 'lurus' ? '(garis lurus)' : '(rute jalan)'}${t.round ? ' × 2 PP' : ''}${t.kmManual ? ' · diedit' : ''}</span></div>` : ''}
      <div class="kv"><span>Rute</span><span>${routeTxt}</span></div>
      <div class="kv"><span>Kendaraan</span><span>${esc(t.vehicle || '-')}</span></div>
      <div class="kv"><span>Sesi kursus</span><span>${t.lesson ? '🎓 Ya' : 'Tidak'}</span></div>
      <div class="kv"><span>Percaya diri</span><span>${t.rating ? '⭐'.repeat(t.rating) + ' · ' + STAR_CAP[t.rating] : '-'}</span></div>
      ${t.note ? `<div class="kv note"><span>Catatan</span><span>${esc(t.note)}</span></div>` : ''}
    </div>
    <div class="btn-row"><button class="btn danger" id="dDel">Hapus</button><button class="btn dark wide" id="dEdit">Edit perjalanan</button></div>`;

  $('#detailSheet').classList.add('show');

  // peta mini
  if (detailMap) { detailMap.remove(); detailMap = null; }
  if (typeof L !== 'undefined' && pts.length) {
    setTimeout(() => {
      detailMap = L.map('detailMap', {zoomControl: false});
      L.tileLayer(TILE_URL, {attribution: TILE_ATTR, subdomains: 'abcd', maxZoom: 19}).addTo(detailMap);
      const g = t.geom && t.geom.length > 1 ? t.geom : pts.map(p => [p.lat, p.lng]);
      routeLines(g, t.source === 'lurus', detailMap, 4.5);
      pts.forEach((p, i) => {
        const cls = i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'stop';
        const tag = i === 0 ? 'A' : i === pts.length - 1 ? 'B' : i;
        L.marker([p.lat, p.lng], {icon: markerIcon(cls, tag)}).addTo(detailMap);
      });
      detailMap.fitBounds(L.latLngBounds(g), {padding: [30, 30], maxZoom: 15});
    }, 30);
  } else {
    $('#detailMap').style.display = 'none';
  }

  $('#dDel').onclick = () => {
    if (!confirm('Hapus perjalanan ini? Badge akan dihitung ulang.')) return;
    state.trips = state.trips.filter(x => x.id !== id);
    persist(); closeSheets(); render();
    toast('Perjalanan dihapus');
  };

  $('#dEdit').onclick = () => {
    ed = {
      id: t.id, createdAt: t.createdAt, points: pts.map(p => ({...p})), active: pts.length - 1,
      routeKm: t.routeKm, geom: t.geom, source: t.source, round: !!t.round,
      date: t.date, vehicle: t.vehicle, lesson: !!t.lesson, rating: t.rating || 0, note: t.note || ''
    };
    const auto = t.routeKm == null ? null : t.routeKm * (t.round ? 2 : 1);
    ed.kmManual = !!t.kmManual || auto == null || Math.abs(t.km - auto) > 0.06;
    closeSheets();
    show('add');
    loadEditorToForm();
    $('#inKm').value = kmToInput(t.km);
    setTimeout(fitAll, 120);
  };
}

function closeSheets() {
  document.querySelectorAll('.backdrop').forEach(b => b.classList.remove('show'));
  if (detailMap) { detailMap.remove(); detailMap = null; }
}
// ketuk area gelap untuk menutup panel
document.querySelectorAll('.backdrop').forEach(b => b.addEventListener('click', e => { if (e.target === b) closeSheets(); }));
