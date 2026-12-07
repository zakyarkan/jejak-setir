'use strict';
/* =========================================================
   PENYIMPANAN DATA di browser (localStorage)
   ========================================================= */

function loadState() {
  try {
    const s = JSON.parse(localStorage.getItem(LS_KEY));
    if (s && Array.isArray(s.trips)) {
      return {
        trips: s.trips,
        vehicles: (s.vehicles && s.vehicles.length) ? s.vehicles : [...DEFAULT_VEHICLES],
        lastBackup: s.lastBackup || null
      };
    }
  } catch (e) { /* data rusak → mulai kosong */ }
  return {trips: [], vehicles: [...DEFAULT_VEHICLES], lastBackup: null};
}

let state = loadState();

function persist() {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(state));
    return true;
  } catch (e) {
    toast('Gagal menyimpan. Memori browser mungkin penuh.');
    return false;
  }
}

/* Minta browser tidak menghapus data otomatis */
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
