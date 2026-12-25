// Трассы. Трасса = цепочка кусков, кусок говорит, какие валы живы и что на них лежит.
// l: вал позади (слева, выше и быстрее), m: средний, r: вал впереди (справа, ниже и спокойнее). Одинаковое соседнее живёт одним отрезком.
import { VF, VL, makeWave } from './wave.js';
const vOf = (f) => VF + f * (VL - VF);
export const CZ = 13.4; // общая скорость валов к берегу: друг для друга они стоят, как полосы дороги

// участки: искры (линия, по которой выгодно ехать), течение, труба, трамплин, встречный горб, скала, медузы
const line = (x, n, f0, f1, st = 7) => Array.from({ length: n }, (_, i) => ({ t: 'star', x: x + i * st, f: f0 + (f1 - f0) * (i / Math.max(1, n - 1)) }));
const wave = (x, n, a = 0.24, c = 0.45, st = 7) => Array.from({ length: n }, (_, i) => ({ t: 'star', x: x + i * st, f: c + a * Math.sin(i * 0.8) }));
const tube = (x, L) => ({ t: 'tube', x, L }), ramp = (x, L = 62) => ({ t: 'ramp', x, L }), cross = (x, vx = -11) => ({ t: 'cross', x, L: 46, vx }), rock = (x, f) => ({ t: 'rock', x, f }), stream = (x, L, f = 0.4) => ({ t: 'stream', x, L, f }), jel = (x, h = 0) => ({ t: 'jelly', x, h });
export const CH = {
  start: () => ({ L: 230, m: [...line(120, 8, 0.6, 0.25)] }),
  calm: () => ({ L: 200, m: [...wave(30, 14)] }),
  // правый гаснет, перелёт обязателен
  first: () => ({ L: 260, m: [stream(20, 70, 0.3), ...line(110, 6, 0.4, 0.75)], l: [...wave(130, 12)] }),
  onlyL: () => ({ L: 230, l: [...wave(60, 12), stream(120, 60, 0.35)] }),
  onlyR: () => ({ L: 230, r: [...wave(60, 12), stream(120, 60, 0.35)] }),
  fork: () => ({ L: 420, m: [rock(110, 0.35), ...line(140, 8, 0.7, 0.5), rock(235, 0.62), rock(330, 0.25)], l: [stream(90, 90, 0.35), ramp(215), rock(318, 0.6), stream(335, 60, 0.3)] }),
  forkR: () => ({ L: 420, m: [rock(90, 0.55), stream(110, 80, 0.3), rock(230, 0.3), ramp(290)], r: [...wave(80, 18), stream(250, 110, 0.5)] }),
  tunnel: () => ({ L: 380, m: [tube(70, 110), stream(90, 80, 0.3), tube(240, 90)], r: [rock(60, 0.4), ramp(120), jel(215, 0), rock(260, 0.6), ...line(280, 8, 0.6, 0.3)] }),
  jumps: () => ({ L: 420, m: [ramp(40), jel(140, 0), jel(172, 2), cross(330), ...line(250, 6, 0.3, 0.75)], l: [rock(80, 0.5), stream(110, 100, 0.35), rock(240, 0.3), rock(300, 0.65), stream(320, 70, 0.4)] }),
  slalom: () => ({ L: 340, m: [rock(40, 0.3), rock(85, 0.68), rock(130, 0.28), rock(178, 0.66), rock(226, 0.32), ...line(236, 10, 0.6, 0.3)] }),
  slalom2: () => ({ L: 360, m: [rock(50, 0.3), rock(110, 0.6), stream(120, 60, 0.25), rock(200, 0.4), ...line(230, 9, 0.3, 0.7)], l: [rock(80, 0.6), rock(140, 0.3), stream(150, 110, 0.55), rock(280, 0.3)] }),
  // лестница: короткие валы, прыг-прыг-прыг
  st1: () => ({ L: 190, m: [...line(60, 8, 0.4, 0.8)], l: [stream(140, 40, 0.4)] }),
  st2: () => ({ L: 190, l: [...line(70, 8, 0.4, 0.8)], m: [stream(150, 40, 0.4)] }),
  st3: () => ({ L: 190, m: [...line(60, 8, 0.4, 0.8)], r: [stream(140, 40, 0.4)] }),
  st4: () => ({ L: 190, r: [...line(70, 8, 0.4, 0.8)], m: [...wave(140, 6)] }),
  cross: () => ({ L: 380, m: [cross(170, -12), stream(60, 50, 0.4), cross(420, -14), ...wave(250, 12)], l: [tube(110, 90), rock(240, 0.5), stream(260, 90, 0.35)] }),
  three: () => ({ L: 460, l: [rock(120, 0.5), stream(140, 110, 0.35), rock(280, 0.6), rock(330, 0.3), stream(350, 80, 0.3)], m: [ramp(100), jel(200, 1), tube(270, 100)], r: [...wave(90, 16), cross(330, -9), stream(360, 70, 0.4)] }),
  sprint: () => ({ L: 330, m: [stream(40, 90, 0.35), rock(150, 0.55), stream(175, 110, 0.4)] }),
  sprint2: () => ({ L: 340, m: [stream(40, 60, 0.35), cross(270, -10), stream(230, 80, 0.4)], l: [rock(110, 0.4), stream(130, 160, 0.4)] }),
  mega: () => ({ L: 900, m: [tube(120, 120), stream(270, 100, 0.35), rock(390, 0.4), rock(440, 0.65), ramp(500, 80), cross(760, -12), stream(700, 120, 0.4)] }),
  end: () => ({ L: 260, m: [] }),
};
// H: высота среднего вала, v: его скорость, turns: повороты всей дороги [сдвиг, начало, конец]
export const TRACKS = {
  lagoon: { name: 'Лагуна', theme: 'bay', H: 7.5, v: 19.5, run: ['start', 'first', 'onlyL', 'fork', 'sprint', 'end'], turns: [[-34, 620, 860]] },
  reef: { name: 'Стеклянный риф', theme: 'glass', H: 9, v: 21, run: ['start', 'fork', 'onlyL', 'tunnel', 'onlyR', 'cross', 'st1', 'sprint2', 'end'], turns: [[40, 420, 700], [-52, 1250, 1600]] },
  cliffs: { name: 'Закатные клыки', theme: 'ramps', H: 9.5, v: 21, run: ['start', 'jumps', 'onlyL', 'slalom2', 'st3', 'onlyR', 'three', 'sprint', 'end'], turns: [[-46, 300, 560], [60, 1300, 1700]] },
  neon: { name: 'Светящийся пролив', theme: 'neon', H: 9.5, v: 22, run: ['start', 'three', 'onlyL', 'jumps', 'onlyL', 'tunnel', 'onlyR', 'cross', 'sprint2', 'end'], turns: [[58, 500, 860], [-58, 1500, 1900]] },
  grotto: { name: 'Хрустальный грот', theme: 'cave', H: 8, v: 21, run: ['start', 'tunnel', 'onlyR', 'slalom', 'forkR', 'onlyR', 'tunnel', 'sprint', 'end'], turns: [] },
  forge: { name: 'Кузня', theme: 'lava', H: 9.5, v: 22.5, run: ['start', 'fork', 'onlyL', 'cross', 'slalom2', 'onlyL', 'jumps', 'three', 'onlyR', 'sprint2', 'end'], turns: [[-50, 500, 800], [56, 1500, 1850]] },
  ash: { name: 'Пепельный риф', theme: 'ash', H: 10.5, v: 23, run: ['start', 'cross', 'onlyL', 'three', 'onlyR', 'tunnel', 'forkR', 'onlyR', 'jumps', 'onlyL', 'sprint2', 'end'], turns: [[54, 400, 700], [-60, 1700, 2050]] },
  ninth: { name: 'Девятый вал', theme: 'ninth', H: 34, v: 30, solo: true, run: ['start', 'mega', 'mega', 'sprint', 'end'], turns: [[-40, 700, 1100], [60, 1500, 2000]] },
};
Object.assign(CH, { les: () => ({ L: 420, m: [...wave(40, 22), stream(260, 90, 0.35)], l: [...wave(60, 20), stream(220, 100, 0.35)] }) });
TRACKS.lesson = { name: 'Первая вода', theme: 'bay', H: 6.4, v: 17, run: ['start', 'les', 'les', 'les', 'les', 'les', 'les', 'les', 'les', 'end'], turns: [[26, 900, 1300]] };
const HK = { l: 1.24, m: 1, r: 0.82 }, SK = { l: 1.06, m: 1, r: 0.96 };
// заготовка трассы → волны моря. Возвращает { waves, goal, len, marks, items }
export function buildTrack(def, rnd = Math.random) {
  const open = {}, S = [], marks = []; let x = 0; const close = (k) => { if (open[k]) { S.push(open[k]); open[k] = null; } };
  for (const n of def.run) { const c = CH[n](); marks.push({ x, n }); for (const k of ['l', 'm', 'r']) { if (!c[k]) { close(k); continue; } const o = (open[k] ||= { k, a: x - 130, f: [] }); for (const q of c[k]) o.f.push({ ...q, x: q.x + x }); o.b = x + c.L + 120; } x += c.L; }
  for (const k of ['l', 'm', 'r']) close(k); const len = x, goal = x - 235, gap = 4.95 * def.H + 8, rr = rnd() * 6.28;
  const waves = S.map((s) => {
    const H = def.H * HK[s.k], w = makeWave({ H, speed: def.v * SK[s.k], hol: 0.96, tl: H * 2.3, T: 0, xp: -260, rnd: () => 0.4 }); const lane = { l: 1, m: 0, r: -1 }[s.k];
    Object.assign(w, { c: CZ, T: -40 + lane * gap / CZ, Zend: 1e9, L: 1e6, brk: 1, grow: 1, go: true, trial: true, race: true, lane, k: s.k, seg: [s.a < 0 ? -900 : s.a, s.b], flo: def.solo ? 0.72 : 0.84, A1: 13, p1: rr, A2: 3, p2: 1.4, owner: 'me', curl: -60, shf: (def.turns || []).slice(0, 3), Ef: 1.75 * H + 7, Eb: 2.75 * H, pat: [], TT: [], RR: [], obs: [], its: [], H1: H });
    if (def.solo) { w.Ef = 3 * H + 20; w.Eb = 4 * H; }
    for (const q of s.f) { if (q.t === 'tube') { w.TT.push({ x0: q.x, x1: q.x + q.L, name: 'ТРУБА' }); w.its.push(...line(q.x + 30, Math.floor((q.L - 50) / 9), 0.3, 0.34, 9)); } else if (q.t === 'ramp' || q.t === 'cross') w.RR.push({ x0: q.x, x1: q.x + q.L, vx: q.vx || 0, name: 'ТРАМПЛИН' }); else if (q.t === 'stream') w.pat.push({ ty: 5, a: q.x, b: q.x + q.L, c: vOf(q.f), d: 0.105, k: 1, fix: true }); else if (q.t === 'rock') w.obs.push({ x: q.x, f: q.f, r: 1 }); else w.its.push(q); }
    w.its.sort((a, b) => a.x - b.x); return w;
  });
  return { waves, goal, len, marks, gap, def };
}
export { vOf };
