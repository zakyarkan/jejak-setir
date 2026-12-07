'use strict';
/* =========================================================
   KONFIGURASI
   Daftar badge, kendaraan default, posisi awal peta, dan
   alamat layanan peta. Aman diubah tanpa menyentuh file lain.
   ========================================================= */

/* Nama kunci penyimpanan di browser. JANGAN diubah, nanti data lama tidak terbaca. */
const LS_KEY = 'jejakSetir.v1';

/* Kendaraan yang muncul pertama kali (bisa ditambah lewat menu Backup) */
const DEFAULT_VEHICLES = ['Mobil manual', 'Mobil matic', 'Motor'];

/* Posisi awal peta kalau belum ada perjalanan [lintang, bujur] */
const DEFAULT_CENTER = [-7.3166, 110.1750]; // Temanggung
const DEFAULT_ZOOM = 12;

/* Gaya peta. Alternatif tampilan klasik OSM:
   'https://tile.openstreetmap.org/{z}/{x}/{y}.png' */
const TILE_URL = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
const TILE_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';

/* Layanan rute & pencarian tempat (gratis, tanpa API key) */
const OSRM = 'https://router.project-osrm.org/route/v1/driving/';
const NOMINATIM = 'https://nominatim.openstreetmap.org/';
const SEARCH_COUNTRY = 'id'; // batasi pencarian ke Indonesia

/* Pengingat backup muncul setelah sekian hari */
const BACKUP_REMINDER_DAYS = 14;

/* ---------------------------------------------------------
   DAFTAR BADGE
   type   : apa yang dihitung
            trips   = jumlah perjalanan
            lessons = jumlah sesi kursus
            km      = total km
            night   = perjalanan mulai 18.00–04.59
            streak  = hari berturut-turut
            longest = km satu perjalanan terjauh
            rating5 = perjalanan dengan rating 5
   goal   : target angka
   em/num : ikon emoji ATAU angka di tengah medali
   tone   : warna medali (lihat css/badge.css)
   extra  : true = masuk bagian "Badge bonus"
   --------------------------------------------------------- */
const BADGES = [
  {id:'day1',      type:'trips',   goal:1,    em:'🚗',  tone:'t-green',   title:'Hari Pertama',    desc:'Catat perjalanan mengemudi pertamamu'},
  {id:'lulus',     type:'lessons', goal:8,    em:'🎓',  tone:'t-purple',  title:'Lulus Kursus',    desc:'Selesaikan 8 pertemuan sekolah mengemudi'},
  {id:'km10',      type:'km',      goal:10,   num:'10',  tone:'t-bronze',  title:'10 km Pertama',   desc:'Tembus total 10 km'},
  {id:'km100',     type:'km',      goal:100,  num:'100', tone:'t-silver',  title:'100 km Pertama',  desc:'Tembus total 100 km'},
  {id:'km250',     type:'km',      goal:250,  num:'250', tone:'t-silver',  title:'250 km',          desc:'Tembus total 250 km'},
  {id:'km500',     type:'km',      goal:500,  num:'500', tone:'t-gold',    title:'500 km',          desc:'Tembus total 500 km'},
  {id:'km750',     type:'km',      goal:750,  num:'750', tone:'t-gold',    title:'750 km',          desc:'Tembus total 750 km'},
  {id:'km1000',    type:'km',      goal:1000, num:'1K',  tone:'t-diamond', title:'1.000 km',        desc:'Tembus total 1.000 km'},
  {id:'malam',     type:'night',   goal:1,    em:'🌙',  tone:'t-night',   title:'Nyetir Malam',    desc:'Perjalanan yang dimulai jam 18.00–04.59', extra:true},
  {id:'beruntun3', type:'streak',  goal:3,    em:'🔥',  tone:'t-fire',    title:'3 Hari Beruntun', desc:'Mengemudi 3 hari berturut-turut', extra:true},
  {id:'beruntun7', type:'streak',  goal:7,    em:'⚡',  tone:'t-fire',    title:'Seminggu Penuh',  desc:'Mengemudi 7 hari berturut-turut', extra:true},
  {id:'jauh50',    type:'longest', goal:50,   em:'🛣️', tone:'t-diamond', title:'Perjalanan Jauh', desc:'Satu perjalanan minimal 50 km', extra:true},
  {id:'pede',      type:'rating5', goal:3,    em:'⭐',  tone:'t-gold',    title:'Makin Pede',      desc:'Rating percaya diri 5 di 3 perjalanan', extra:true},
  {id:'trip20',    type:'trips',   goal:20,   em:'📒',  tone:'t-green',   title:'Rajin Mencatat',  desc:'20 perjalanan tercatat', extra:true},
];

/* Satuan yang tampil di progres badge */
const UNITS = {trips:'trip', lessons:'sesi', km:'km', night:'trip', streak:'hari', longest:'km', rating5:'trip'};

/* Keterangan rating bintang 1–5 */
const STAR_CAP = ['', 'Masih tegang banget', 'Agak grogi', 'Lumayan', 'Pede', 'Pede penuh, lancar!'];

/* Warna konfeti saat badge baru terbuka */
const CONFETTI_COLORS = ['#f2b705', '#1a73e8', '#1d9a57', '#d14343', '#9b74f0', '#ff7a36'];
