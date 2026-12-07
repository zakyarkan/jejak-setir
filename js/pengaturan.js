'use strict';
/* =========================================================
   PANEL BACKUP & PENGATURAN
   Ekspor/impor data, daftar kendaraan, hapus semua data
   ========================================================= */

function openSettings() {
  const lb = state.lastBackup ? fmtDateTime(toLocalInput(new Date(state.lastBackup))) : 'Belum pernah';
  const canShare = !!(navigator.canShare && window.File);
  const vehicles = state.vehicles.map((v, i) =>
    `<div class="vi"><span class="veh-name">${esc(v)}</span>${state.vehicles.length > 1 ? `<button class="btn sm ghost" data-vdel="${i}">Hapus</button>` : ''}</div>`
  ).join('');

  $('#settingsBody').innerHTML = `<div class="grab"></div>
    <h2>Backup & pengaturan</h2>
    <div class="card">
      <div class="label">Backup data</div>
      <p class="settings-note">Data tersimpan di browser HP ini. Kalau cache browser dihapus atau ganti HP, data bisa hilang. Simpan file backup secara rutin (mis. ke Google Drive atau WhatsApp diri sendiri).</p>
      <div class="kv plain"><span>Backup terakhir</span><span>${lb}</span></div>
      <div class="btn-row">
        <button class="btn primary" id="sExport">⬇︎ Unduh backup</button>
        ${canShare ? '<button class="btn dark" id="sShare">↗︎ Bagikan</button>' : ''}
      </div>
      <button class="btn ghost block mt-10" id="sImport">⬆︎ Pulihkan dari file backup</button>
    </div>
    <div class="card">
      <div class="label">Daftar kendaraan</div>
      <div class="vlist">${vehicles}</div>
      <div class="veh-add"><input type="text" class="input" id="sVeh" placeholder="Mis. Avanza ayah"><button class="btn sm dark" id="sVehAdd">Tambah</button></div>
    </div>
    <div class="card">
      <div class="label">Zona bahaya</div>
      <button class="btn danger block" id="sWipe">Hapus semua data</button>
    </div>
    <p class="settings-foot">Peta & pencarian: OpenStreetMap / Nominatim · Rute: OSRM<br>${state.trips.length} perjalanan tersimpan</p>`;

  $('#settingsSheet').classList.add('show');

  $('#sExport').onclick = exportBackup;
  const sh = $('#sShare');
  if (sh) sh.onclick = shareBackup;
  $('#sImport').onclick = () => $('#importFile').click();

  $('#sVehAdd').onclick = () => {
    const v = $('#sVeh').value.trim();
    if (!v) return;
    if (!state.vehicles.includes(v)) state.vehicles.push(v);
    persist();
    fillVehicleSelect($('#inVehicle').value || ed.vehicle);
    openSettings();
  };
  document.querySelectorAll('[data-vdel]').forEach(b => b.onclick = () => {
    state.vehicles.splice(+b.dataset.vdel, 1);
    persist();
    fillVehicleSelect(state.vehicles[0]);
    openSettings();
  });

  $('#sWipe').onclick = () => {
    if (!confirm('Hapus SEMUA perjalanan dan badge? Tindakan ini tidak bisa dibatalkan.')) return;
    if (prompt('Ketik HAPUS untuk konfirmasi') !== 'HAPUS') { toast('Dibatalkan'); return; }
    state = {trips: [], vehicles: [...DEFAULT_VEHICLES], lastBackup: null};
    persist(); closeSheets(); resetEditor(); render();
    toast('Semua data dihapus');
  };
}

/* ---------- Ekspor ---------- */
const backupName = () => `jejak-setir-backup-${todayKey()}.json`;
function backupPayload() {
  return JSON.stringify({app: 'jejak-setir', version: 1, exportedAt: new Date().toISOString(), trips: state.trips, vehicles: state.vehicles}, null, 1);
}
function markBackup() { state.lastBackup = Date.now(); persist(); render(); }

function exportBackup() {
  const blob = new Blob([backupPayload()], {type: 'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = backupName();
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  markBackup();
  toast('File backup diunduh');
  openSettings();
}

/* Bagikan langsung ke Drive/WhatsApp lewat menu share HP */
async function shareBackup() {
  const file = new File([backupPayload()], backupName(), {type: 'application/json'});
  if (!navigator.canShare({files: [file]})) { exportBackup(); return; }
  try {
    await navigator.share({files: [file], title: 'Backup Jejak Setir'});
    markBackup();
    openSettings();
  } catch (e) {
    if (e.name !== 'AbortError') exportBackup();
  }
}

/* ---------- Impor (digabung, tidak menimpa) ---------- */
$('#importFile').addEventListener('change', async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (!data || !Array.isArray(data.trips)) throw new Error('format');
    const valid = data.trips.filter(t => t && t.id && t.date && isFinite(+t.km));
    const ids = new Set(state.trips.map(t => t.id));
    const added = valid.filter(t => !ids.has(t.id)).length;
    if (!confirm(`File berisi ${valid.length} perjalanan (${added} baru). Gabungkan dengan data di HP ini?`)) return;

    const byId = new Map(state.trips.map(t => [t.id, t]));
    valid.forEach(t => byId.set(t.id, t));
    state.trips = [...byId.values()];
    if (Array.isArray(data.vehicles)) data.vehicles.forEach(v => { if (v && !state.vehicles.includes(v)) state.vehicles.push(v); });

    persist(); closeSheets(); render(); fillVehicleSelect(ed.vehicle);
    toast(`${added} perjalanan baru dipulihkan`);
  } catch (err) {
    toast('File tidak valid. Pilih file backup Jejak Setir (.json)');
  }
});
