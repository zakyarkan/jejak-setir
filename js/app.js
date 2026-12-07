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

/* Mulai */
loadEditorToForm();
render();
