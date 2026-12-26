// История доски: что на ней пережито. Живёт в сохранении карьеры (c.blog) и не пропадает при переделке доски.
const TITLES = [['Чемпионская', (h) => h.wins >= 5], ['Гроза обвалов', (h) => h.broken >= 8], ['Ходит понизу', (h) => h.under >= 8], ['Перелётная', (h) => h.hops >= 25], ['Обкатанная', (h) => h.races >= 3], ['Новая', () => true]];
export const titleOf = (h) => TITLES.find((t) => t[1](h))[0];
export function logRide(c, ev, r, surge, date = new Date()) {
  const h = (c.blog ||= { races: 0, wins: 0, hops: 0, passed: 0, hits: 0, under: 0, broken: 0, last: [] }), was = titleOf(h), s = surge || {};
  h.races++; if (r.place === 1) h.wins++; h.hops += r.hops || 0; h.passed += r.passed || 0; h.hits += r.hits || 0; h.under += s.under || 0; h.broken += s.broken || 0;
  h.last.unshift({ n: h.races, name: ev.name, place: r.place, under: s.under || 0, broken: s.broken || 0, hits: r.hits || 0, d: `${date.getDate()}.${String(date.getMonth() + 1).padStart(2, '0')}` }); h.last.length = Math.min(h.last.length, 12);
  return { h, title: titleOf(h), fresh: titleOf(h) !== was };
}
