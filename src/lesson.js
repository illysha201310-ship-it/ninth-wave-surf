// Урок и подсказки прямо на воде: одна клавиша, одно действие. Подсказка гаснет, когда действие сделано, а не когда прочитано.
import { AB, KIT } from './abilities.js';
import { fOf } from './ride.js';
const S = { // k клавиша, t что будет, f(R, m, dt) доля сделанного: 1 = готово
  up: { k: 'A', t: 'Вверх по стене', f: (R) => fOf(R.g.r.v) / 0.7 },
  down: { k: 'D', t: 'Вниз: там разгон', f: (R, m) => { m.v0 ??= R.g.r.V; const f9 = fOf(R.g.r.v); m.f0 = Math.max(m.f0 ?? f9, f9); m.ok ||= f9 < 0.34 || (f9 < m.f0 - 0.3 && R.g.r.th < 0); return m.ok ? 1 : (1 - fOf(R.g.r.v)) * 0.9; } },
  pump: { k: 'A D', t: 'Качай волну вверх и вниз, ход растёт', f: (R, m) => { const s = R.g.r.th > 0.3 ? 1 : R.g.r.th < -0.3 ? -1 : 0; if (s && s !== m.s) { m.s = s; m.n = (m.n || 0) + 1; } return (m.n || 0) / 5; } },
  jump: { k: 'Пробел', t: 'Прыжок. У гребня вылет выше', f: (R, m) => { const r = R.g.r; if (r.state === 'air' && r.air && !r.air.hop) m.a = Math.max(m.a || 0, r.air.t); return (m.a || 0) / 0.45; } },
  flip: { k: 'S E', t: 'В прыжке зажми S и нажми E: сальто', f: (R, m) => { const r = R.g.r; if (r.state === 'air' && r.air) m.a = Math.max(m.a || 0, Math.abs(r.air.flip || 0) / 4.5); return m.a || 0; } },
  hop: { k: 'Q', t: 'Перелети на соседний вал', f: (R) => R.hops },
  cross: { k: 'D', t: 'Можно и по воде: съедь вниз и отпусти D. Доска сама доплывёт до волны справа', f: (R, m) => { m.c ??= R.cross; return R.cross - m.c || (fOf(R.g.r.v) < 0 ? 0.5 : 0.1); } },
  back: { k: 'D Q', t: 'И обратно, на ближний', f: (R, m) => { m.h ??= R.hops; return R.hops - m.h; } },
  tuck: { k: 'W', t: 'Держи: сгруппируйся и лети быстрее', f: (R, m, dt) => { if (R.inp && R.inp.up) m.t = (m.t || 0) + dt; return (m.t || 0) / 1.6; } },
  turn: { k: 'A', t: 'Держи и не отпускай: доска крутит полный круг, ехать можно куда угодно', f: (R, m) => { const r = R.g.r; if (r.state === 'water') m.a = Math.max(m.a || 0, Math.abs(r.th || 0)); return (m.a || 0) / 2.3; } },
  eye: { k: 'H', t: 'Посмотри своими глазами и поверни голову. H ещё раз: обратно', f: (R, m) => { m.on ||= R.g.fp; return m.on ? 1 : 0; } },
  shield: { k: 'E', t: 'Щит. Подними его прямо перед ударом, и удар вернётся', f: (R, m) => { m.on ||= !!R.me.sh; return m.on ? 1 : 0; }, when: (R) => R.chg.can(R.me, 0) },
  el: { k: '1', t: 'Рывок стихии', cast: 0, n: 1 }, aim: { k: 'ЛКМ', t: 'Держи, целься, отпусти', cast: 1, n: 2 }, el2: { k: 'ПКМ', t: 'Меняет воду', cast: 2, n: 1 }, ult: { k: 'Shift', t: 'Сила полна', cast: 3, n: 1, when: (R) => R.g.flow >= 1 },
};
export const LISTS = { water: ['up', 'down', 'pump', 'jump', 'hop', 'cross', 'flip', 'turn', 'tuck', 'eye'], lmb: ['el', 'aim'], rmb: ['el2', 'shield'], ult: ['ult'] };
export class Lesson {
  constructor(list, el) { this.L = LISTS[list].filter((k) => !(k === 'eye' && document.body.classList.contains('touch'))).map((k) => ({ id: k, ...S[k] })); this.i = 0; this.m = {}; this.t = 0; this.el = KIT[el] || null; this.need = list === 'water'; this.casts = [0, 0, 0, 0]; this.wait = 1.2; this.p = 0; }
  get cur() { return this.L[this.i]; }
  step(R, dt) {
    if (!R.go || R.over) return; if (this.wait > 0) { this.wait -= dt; return; } const q = this.cur; if (!q) return; this.t += dt; let v = 0; if (q.cast !== undefined) { this.m.c ??= this.casts[q.cast]; v = (this.casts[q.cast] - this.m.c) / q.n; } else v = q.f(R, this.m, dt); this.p = Math.max(this.p, v);
    if (v >= 1 || (this.need && this.t > 26)) { this.i++; this.t = 0; this.p = 0; this.m = {}; this.wait = 0.9; const g = R.g; if (v >= 1) { g.audio.ring(); g.addFlow(0.1); g.kick = Math.max(g.kick || 0, 0.5); if (this.need) g.ui.toast(['Есть', 'Так', 'Чувствуешь ход?', 'Высоко', 'Вот это и есть гонка', 'Все три дороги твои', 'Чисто', 'Море твоё', 'Быстро', 'Готов'][this.i - 1] || 'Есть'); } if (!this.cur && this.need) R.goal = Math.min(R.goal, g.r.pos.x + 190); }
  }
  show(R) { const q = this.cur; if (!q || this.wait > 0 || !R.go) return null; if (q.when && !q.when(R)) return null; if (q.cast !== undefined && q.cast < 3 && R.me.pow && R.me.pow.why(q.cast)) return null; const d = this.el && q.cast !== undefined ? AB[this.el[q.cast]] : null; return { id: q.id, k: q.k, t: d ? (q.id === 'aim' ? `${d.name}. Держи и целься, отпусти: бросок` : `${d.name}. ${d.txt}`) : q.t, f: this.p }; }
}
