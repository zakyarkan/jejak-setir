'use strict';
/* =========================================================
   HITUNG STATISTIK & BADGE
   Membaca semua perjalanan, lalu menghitung total km,
   hari beruntun, dan kapan tiap badge terbuka.
   ========================================================= */

function compute(trips) {
  const sorted = [...trips].sort((a, b) => a.date.localeCompare(b.date) || (a.createdAt || 0) - (b.createdAt || 0));
  const c = {trips: 0, lessons: 0, km: 0, night: 0, longest: 0, rating5: 0, streak: 0};
  const res = {};
  BADGES.forEach(b => res[b.id] = {unlockedAt: null, value: 0});

  let lastDay = null, run = 0;
  const days = new Set();

  for (const t of sorted) {
    const km = +t.km || 0;
    c.trips++;
    if (t.lesson) c.lessons++;
    c.km += km;

    const hour = +String(t.date).slice(11, 13);
    if (hour >= 18 || hour < 5) c.night++;

    c.longest = Math.max(c.longest, km);
    if (t.rating === 5) c.rating5++;

    const dk = dayKey(t.date);
    days.add(dk);
    if (dk !== lastDay) {
      run = (lastDay && addDays(lastDay, 1) === dk) ? run + 1 : 1;
      lastDay = dk;
    }
    c.streak = Math.max(c.streak, run);

    // catat tanggal saat badge pertama kali tercapai
    for (const b of BADGES) {
      if (!res[b.id].unlockedAt && c[b.type] >= b.goal - 1e-6) res[b.id].unlockedAt = t.date;
    }
  }

  for (const b of BADGES) res[b.id].value = c[b.type];

  // hari beruntun saat ini (putus kalau kemarin & hari ini tidak nyetir)
  const tk = todayKey();
  const currentStreak = lastDay && (lastDay === tk || addDays(lastDay, 1) === tk) ? run : 0;

  return {res, totals: c, days: days.size, currentStreak, sorted};
}
