'use strict';
/* =========================================================
   APP: navigasi antar halaman & menjalankan aplikasi
   (file ini dimuat paling akhir)
   ========================================================= */

let currentView = 'home';

function show(view) {
  if (view === 'settings-open') { openSettings(); return; }
  currentView = view;
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
  document.querySelectorAll('.nav button').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  window.scrollTo(0, 0);
  if (view === 'add') {
    initMap();
    setTimeout(() => map && map.invalidateSize(), 60);
  }
  render();
}

document.querySelectorAll('.nav button').forEach(b => b.addEventListener('click', () => show(b.dataset.view)));
$('#btnSettings').addEventListener('click', openSettings);

/* ---------- Instal sebagai aplikasi (PWA) ---------- */
let installPrompt = null;
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
// Chrome Android memberi sinyal ini saat aplikasi siap diinstal
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installPrompt = e;
  render();
});
window.addEventListener('appinstalled', () => {
  installPrompt = null;
  toast('Jejak Setir terpasang di layar utama');
  render();
});
async function installApp() {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  render();
}

/* Mulai */
loadEditorToForm();
render();
