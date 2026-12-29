// Корпус доски: что с ней делают удары. Обычная езда оставляет царапины, они только видны. Нагрузка копится по прочности,
// и лишь когда запас вышел, появляется настоящий изъян: не больше одного за выход и трёх открытых сразу. Чинят на верстаке, когда захочется.
import { FLAW, flaws, stats, tough, word } from './forge.js';
import { scar } from './boards.js';
import { book, note } from './blog.js';
const R = Math.random, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// сила удара в долях запаса обычной доски; где остаётся след (a: хвост 0, нос 1), чем кончается перегрузка
export const BLOW = { rock: { k: 0.13, a: [0.78, 0.95], flaw: 'chip', txt: 'удар о скалу' }, fall: { k: 0.05, a: [0.2, 0.8], flaw: 'crack', txt: 'падение' }, lip: { k: 0.09, a: [0.3, 0.7], flaw: 'crack', txt: 'накрыло гребнем' }, land: { k: 0.02, a: [0.1, 0.35], flaw: 'crack', txt: 'жёсткая посадка' }, bump: { k: 0.02, a: [0.4, 0.8], flaw: 'chip', txt: 'доска о доску' }, reef: { k: 0.04, a: [0.1, 0.9], flaw: 'chip', txt: 'протащило по дну' } };
export const MAXSC = 26, MAXOPEN = 3;
export class Hull {
  constructor(g, a) { this.g = g; this.a = a; this.used = false; g.race.bus.on('crash', (e) => this.hit('rock', clamp(g.r.V / g.base, 0.7, 1.4), Math.sign(g.r.th) || 1)); g.race.bus.on('begin', () => { this.used = false; const d = this.bd; if (d && d.dm) d.dm *= 0.7; /* лёгкий износ между выходами отпускает: до изъяна доводят только частые удары */ }); }
  get bd() { const b = this.g.board; return b && b.own ? this.a.save.career.bd : null; }
  // k: сила относительно обычного удара этого вида; s: каким бортом
  hit(kind, k = 1, s = 0) {
    const B = BLOW[kind], g = this.g, d = this.bd; if (!B || g.mode === 'menu' || (g.race.on && g.race.kind === 'lesson')) return null; const h = book(this.a.save.career, d ? 'own' : g.board.id); if (kind === 'rock') h.rocks++; if (kind === 'fall' || kind === 'lip') h.falls++; if (!d) return null;
    const f = B.k * k, S = (d.sc ||= []), side = s || (R() < 0.5 ? -1 : 1), a = B.a[0] + (B.a[1] - B.a[0]) * R(); let fresh = null;
    if (f > 0.03 || R() < 0.4) { S.push([+a.toFixed(3), +(side * (kind === 'rock' || kind === 'bump' ? 0.55 + 0.35 * R() : 0.8 * R())).toFixed(2), kind === 'rock' || kind === 'reef' ? 1 : R() < 0.5 ? 1 : 0, +clamp(0.25 + f * 3, 0.25, 1).toFixed(2), Math.floor(R() * 99)]); if (S.length > MAXSC) S.shift(); }
    d.dm = (d.dm || 0) + f / tough(d);
    if (d.dm >= 1) { if (this.used || flaws(d).length >= MAXOPEN) d.dm = 0.97; else { this.used = true; d.dm = 0; fresh = { k: B.flaw, a: +(B.flaw === 'chip' ? a : 0.34 + 0.32 * R()).toFixed(3), y: +(side * (B.flaw === 'chip' ? 0.86 : 0.35 * R())).toFixed(2), by: kind }; const L = (d.df ||= []); L.push(fresh); if (L.length > 14) L.splice(L.findIndex((q) => q.f >= 0.5), 1); note(h, 'hurt', `${FLAW[fresh.k].name}: ${B.txt}`); g.audio.noise(3200, 300, 0.22, 0.7, 'bandpass'); g.audio.tone(190, 0.16, 0.35, 'square', 0, 70); g.ui.toast(`${FLAW[fresh.k].name} на доске. Можно починить на верстаке`); const b = g.board, v = stats(d); [b.sp, b.tu, b.pop, b.st] = v; b.perk = word(d); } }
    scar(g.board, !!fresh); this.a.store(); return fresh;
  }
}
