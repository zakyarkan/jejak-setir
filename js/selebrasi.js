'use strict';
/* =========================================================
   POPUP BADGE: animasi badge baru & info badge
   ========================================================= */

let celebQueue = [];

/* Dipanggil setelah simpan kalau ada badge baru terbuka */
function celebrate(list) {
  celebQueue.push(...list);
  if (!$('#celebrate').classList.contains('show')) nextCeleb();
}

function nextCeleb() {
  const b = celebQueue.shift();
  if (!b) { $('#celebrate').classList.remove('show'); return; }
  const confetti = Array.from({length: 36}, (_, i) =>
    `<i style="left:${Math.random() * 100}%;background:${CONFETTI_COLORS[i % CONFETTI_COLORS.length]};animation-delay:${Math.random() * .5}s;animation-duration:${1.4 + Math.random()}s"></i>`
  ).join('');
  $('#cbox').innerHTML = `<div class="confetti">${confetti}</div>
    <div class="label new">Badge baru terbuka!</div>
    ${medalHTML(b)}
    <h3>${esc(b.title)}</h3>
    <p class="cdesc">${esc(b.desc)}</p>
    <button class="btn primary block" id="cOk">${celebQueue.length ? `Lanjut (${celebQueue.length} lagi)` : 'Mantap!'}</button>`;
  $('#celebrate').classList.add('show');
  if (navigator.vibrate) navigator.vibrate([40, 60, 40]);
  $('#cOk').onclick = nextCeleb;
}

/* Saat badge di halaman Koleksi diketuk */
function showBadgeInfo(b, r) {
  const un = !!r.unlockedAt;
  $('#cbox').innerHTML = `<div class="label">${un ? 'Sudah terbuka' : 'Belum terbuka'}</div>
    <div class="${un ? '' : 'locked'}">${medalHTML(b)}</div>
    <h3>${esc(b.title)}</h3>
    <p class="cdesc tight">${esc(b.desc)}</p>
    <p class="cprog">${un ? 'Didapat ' + fmtDate(r.unlockedAt) : `Progres: ${fmt(Math.min(r.value, b.goal))} / ${fmt(b.goal, 0)} ${UNITS[b.type]}`}</p>
    <button class="btn dark block" id="cOk">Tutup</button>`;
  $('#celebrate').classList.add('show');
  $('#cOk').onclick = () => $('#celebrate').classList.remove('show');
}
