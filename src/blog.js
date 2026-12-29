// История доски: что на ней пережито. Живёт внутри самой доски (bd.h) и уходит вместе с ней на стену. У магазинных досок своя запись в c.logs.
const TITLES = [['Чемпионская', (h) => h.wins >= 5], ['Штопаная', (h) => (h.fixed || 0) >= 6], ['Гроза обвалов', (h) => h.broken >= 8], ['Ходит понизу', (h) => h.under >= 8], ['Перелётная', (h) => h.hops >= 25], ['Обкатанная', (h) => h.races >= 3], ['Новая', () => true]];
const blank = () => ({ races: 0, wins: 0, hops: 0, passed: 0, hits: 0, under: 0, broken: 0, last: [] }), KEEP = 24;
export const day = (date = new Date()) => `${date.getDate()}.${String(date.getMonth() + 1).padStart(2, '0')}`;
export const titleOf = (h) => TITLES.find((t) => t[1](h))[0];
// запись доски id ('own' = своя). Старая общая запись c.blog один раз переезжает в свою доску
export function book(c, id = 'own') {
  let h; if (id === 'own' && c.bd) { if (!c.bd.h) { c.bd.h = c.blog || blank(); delete c.blog; } h = c.bd.h; } else h = (c.logs ||= {})[id] ||= blank();
  for (const k of ['falls', 'rocks', 'fixed', 'sea', 'dist', 'secs']) h[k] ??= 0; h.born ||= day(); h.ev ||= []; return h;
}
// событие жизни: born, hurt, fix, win, wax. Победы и раны помним дольше обычных дел
export function note(h, k, t) { h.ev.unshift({ k, t, d: day() }); if (h.ev.length > KEEP) { let i = h.ev.length - 1; while (i > 8 && h.ev[i].k === 'born') i--; h.ev.splice(i, 1); } }
export function logRide(c, ev, r, surge, date = new Date(), id = 'own') {
  const h = book(c, id), was = titleOf(h), s = surge || {};
  h.races++; if (r.place === 1) { h.wins++; note(h, 'win', `Победа: ${ev.name}`); } h.hops += r.hops || 0; h.passed += r.passed || 0; h.hits += r.hits || 0; h.under += s.under || 0; h.broken += s.broken || 0;
  h.last.unshift({ n: h.races, name: ev.name, place: r.place, under: s.under || 0, broken: s.broken || 0, hits: r.hits || 0, d: day(date) }); h.last.length = Math.min(h.last.length, 12);
  return { h, title: titleOf(h), fresh: titleOf(h) !== was };
}
export function logSea(c, dist, id = 'own') { const h = book(c, id); h.sea++; h.dist += Math.round(dist || 0); if (dist > (h.far || 0)) { h.far = Math.round(dist); if (dist > 1500) note(h, 'sea', `Дальний выход: ${(dist / 1000).toFixed(1).replace('.', ',')} км`); } }
