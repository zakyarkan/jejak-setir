'use strict';
/* =========================================================
   FUNGSI BANTU: format angka, tanggal, jarak, toast
   ========================================================= */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* Hindari teks dari pengguna dibaca sebagai HTML */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));

/* Angka gaya Indonesia: 1.234,5 */
const fmt = (n, d = 1) => Number(n || 0).toLocaleString('id-ID', {maximumFractionDigits: d});

/* Baca isi kolom km (menerima "12,5" atau "12.5") */
const parseKm = v => {
  v = String(v || '').trim();
  if (!v) return NaN;
  if (v.includes(',')) v = v.replace(/\./g, '').replace(',', '.');
  return parseFloat(v);
};
const kmToInput = n => (Math.round(n * 10) / 10).toFixed(1).replace('.', ',');

/* ---------- Tanggal (format "YYYY-MM-DDTHH:mm", waktu lokal) ---------- */
const pad = n => String(n).padStart(2, '0');
const toLocalInput = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const parseLocal = s => {
  const [a, b = '00:00'] = String(s).split('T');
  const [y, m, d] = a.split('-').map(Number);
  const [h, mi] = b.split(':').map(Number);
  return new Date(y, m - 1, d, h || 0, mi || 0);
};
const dayKey = s => String(s).slice(0, 10);
const addDays = (key, n) => { const d = parseLocal(key + 'T00:00'); d.setDate(d.getDate() + n); return toLocalInput(d).slice(0, 10); };
const todayKey = () => toLocalInput(new Date()).slice(0, 10);

const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const fmtDate = s => { const d = parseLocal(s); return `${d.getDate()} ${BLN[d.getMonth()]} ${d.getFullYear()}`; };
const fmtDateTime = s => { const d = parseLocal(s); return `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()} · ${pad(d.getHours())}.${pad(d.getMinutes())}`; };

/* ID unik untuk tiap perjalanan */
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* Jarak garis lurus antar dua titik (km), dipakai kalau rute jalan gagal */
function haversine(a, b) {
  const R = 6371, rad = x => x * Math.PI / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/* "Parakan, Temanggung" → "Parakan" */
const short = n => String(n).split(',')[0].trim();

/* Ambil nilai variabel warna dari css/tema.css */
const cssVar = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

/* Notifikasi singkat di bawah layar */
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}
