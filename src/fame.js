// Душа мира, правила: что герой сделал на самом деле и что из этого выросло. Экрана здесь нет.
// Известность растёт от редких дел, стиль от разных красивых приёмов, мастерство показывает, как ты ездишь сейчас (может и упасть).
// Каждая запись в хронике сделана по событию игры. Ничего не выдумываем.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// f: известность, s: стиль, cat: как это видят люди, top: важность для первой полосы
export const DEEDS = {
  giant: { f: 40, s: 8, cat: 'giant', top: 10 }, boss: { f: 30, s: 5, cat: 'win', top: 9 }, claim: { f: 24, s: 5, cat: 'win', top: 9 }, win: { f: 14, s: 3, cat: 'win', top: 6 },
  elite: { f: 10, s: 3, cat: 'win', top: 5 }, clutch: { f: 9, s: 5, cat: 'risk', top: 7 }, clean: { f: 7, s: 5, cat: 'flow', top: 5 }, flow: { f: 6, s: 8, cat: 'flow', top: 6 }, trick: { f: 4, s: 7, cat: 'trick', top: 4 },
  haul: { f: 4, s: 0, cat: 'safe', top: 3 }, duel: { f: 4, s: 2, cat: 'win', top: 3 }, wash: { f: 2, s: 1, cat: 'lose', top: 2 }, last: { f: 2, s: 0, cat: 'lose', top: 2 }, fail: { f: 3, s: 0, cat: 'lose', top: 4 },
};
export const RANKS = [[0, 'Никто не знает'], [30, 'Слышали на причале'], [90, 'Узнают на острове'], [200, 'Имя в газете'], [400, 'Знает весь архипелаг'], [800, 'Живая легенда']];
export const rankOf = (f) => { let i = 0; while (i + 1 < RANKS.length && f >= RANKS[i + 1][0]) i++; return i; };
// прозвище даёт то, чего в твоей езде больше всего
const STYLE = { air: ['Летучая Доска', 'живёт в воздухе'], wall: ['Живая Труба', 'исчезает под козырьком и выезжает сухим'], slip: ['Мокрое Мыло', 'переезжает гребни, будто их нет'], mage: ['Три Воды', 'ведёт воду рукой'], hunt: ['Гладкая Дуга', 'чертит линии, как циркулем'], speed: ['Без Тормозов', 'обходит всех по кромке'] };
const KIND = (n) => /[Тт]руб|козырёк/.test(n) ? 'wall' : /гребень|гребн/.test(n) ? 'slip' : /[Вв]одян|холма|чашу|Попутный|Закрутка/.test(n) ? 'mage' : /дуга|Карв|Катбэк|Срез|линия/.test(n) ? 'hunt' : /Обгон|Рывок|Соперник/.test(n) ? 'speed' : 'air';
export class Fame {
  constructor(save, keep) { this.keep = keep; this.d = Object.assign(save.soul ||= {}, { fame: 0, swag: 0, skill: 0, n: {}, moves: {}, mix: {}, log: [], like: {}, issue: 0, papers: [], told: {}, tone: {}, inv: null, runs: 0, ...save.soul }); this.last = []; this.run = null; }
  get rank() { return rankOf(this.d.fame); }
  get title() { return RANKS[this.rank][1]; }
  // прозвище появляется, когда стиль заметен, и меняется, если меняется езда
  get style() { const m = Object.entries(this.d.mix).sort((a, b) => b[1] - a[1])[0]; return this.d.swag >= 25 && m ? { id: m[0], nick: STYLE[m[0]][0], txt: STYLE[m[0]][1] } : null; }
  begin(kind, name) { this.run = { kind, name, t0: Date.now(), deeds: [], good: 0, bad: 0, moves: new Set(), swag: 0, fame: 0 }; this.last = []; }
  // приём: одно и то же раз за разом почти ничего не даёт
  move(name, val = 0) {
    const D = this.d, R = this.run; if (!R || !name) return 0; const again = this.last.filter((n) => n === name).length; this.last.push(name); if (this.last.length > 12) this.last.shift(); D.moves[name] = (D.moves[name] || 0) + 1; R.moves.add(name);
    const add = clamp(0.25 + val / 1800, 0.25, 2) * Math.pow(0.45, again) / (1 + D.moves[name] / 30); D.swag += add; R.swag += add; const k = KIND(name); for (const q in D.mix) D.mix[q] *= 0.997; D.mix[k] = (D.mix[k] || 0) + add * (k === 'air' ? 0.45 : 1); return add;
  }
  answer(ok) { if (this.run) this.run[ok ? 'good' : 'bad']++; }
  // дело. Повтор за делом того же рода стоит меньше: знаменитым нельзя стать на одном трюке
  deed(k, o = {}) {
    const Q = DEEDS[k], D = this.d, R = this.run; if (!Q || !R) return null; const n = (D.n[k] = (D.n[k] || 0) + 1), same = R.deeds.filter((e) => e.k === k).length, nov = 1 / (1 + 0.8 * same) / (1 + (n - 1) * 0.15); if (k === 'flow' && same || k === 'trick' && same > 1) return null;
    const e = { k, cat: Q.cat, top: Q.top * (n === 1 ? 1.25 : 1), n, at: R.name, d: Date.now(), ...o }, was = this.rank; D.fame += Q.f * nov; D.swag += Q.s * nov; R.fame += Q.f * nov; R.deeds.push(e); if (this.rank > was) e.up = this.rank; return e;
  }
  // конец заезда: мастерство это средняя оценка последних выездов, а не копилка
  end(score) { const D = this.d, R = this.run; if (!R) return null; D.runs++; const a = R.good + R.bad, q = clamp((score ?? 0.5) * 0.6 + (a ? R.good / a : score ?? 0.5) * 0.4, 0, 1) * 100; R.was = D.skill; D.skill = D.runs === 1 ? q * 0.5 : D.skill + (q - D.skill) * 0.25; const best = [...R.deeds].sort((x, y) => y.top - x.top); R.best = best[0] || null; D.log.unshift(...best.slice(0, 3)); D.log.length = Math.min(D.log.length, 24); this.done = R; this.run = null; this.keep(); return R; }
  // самое громкое из недавнего: о нём говорят на берегу и в эфире
  get talk() { return this.d.log.slice(0, 6).filter((e) => e.top >= 2).sort((a, b) => b.top - a.top)[0] || null; }
}
