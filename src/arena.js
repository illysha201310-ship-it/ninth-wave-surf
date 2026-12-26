// Арена (WaveWorldSystem): пять рядов волн (на уроке три), в каждом 4–5 волн друг за другом.
// Валы круглые: вода поделена между соседями ровно по ложбине, поэтому с вала на вал доска переезжает без шва.
// Направление = одна гряда. Рост, крутизна и сдвиг лежат в массивах вдоль x, их читают и физика (wave.js), и шейдер.
// Поэтому способность, которая меняет массив, меняет настоящую воду.
import { VF, VL, makeWave, ss } from './wave.js';

const vOf = (f) => VF + f * (VL - VF), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const CZ = 13.4; // общая скорость валов к берегу: друг для друга они стоят, как полосы дороги
export const AS = 8; // шаг профиля, метров
export const LANES = ['l2', 'l', 'm', 'r', 'r2'], LN = { l2: 2, l: 1, m: 0, r: -1, r2: -2 }, LNAME = { 2: 'Дальнее левое', 1: 'Левое', 0: 'Центр', '-1': 'Правое', '-2': 'Дальнее правое' };

// виды волн. h: рост, st: крутизна, пол седловины задаёт трасса. feat ставит на волну то, ради чего на неё едут
const line = (x, n, f0, f1, st = 7) => Array.from({ length: n }, (_, i) => ({ t: 'star', x: x + i * st, f: f0 + (f1 - f0) * (i / Math.max(1, n - 1)) }));
const snake = (x, n, a = 0.24, c = 0.45, st = 7) => Array.from({ length: n }, (_, i) => ({ t: 'star', x: x + i * st, f: c + a * Math.sin(i * 0.8) }));
const rock = (x, f) => ({ t: 'rock', x, f }), stream = (x, L, f = 0.4) => ({ t: 'stream', x, L, f }), ramp = (x, L = 62) => ({ t: 'ramp', x, L }), tube = (x, L) => ({ t: 'tube', x, L }), jel = (x, h = 0) => ({ t: 'jelly', x, h }), orb = (x, f) => ({ t: 'orb', x, f }), field = (k, x, L, f, d) => ({ t: 'field', k, x, L, f, d });
export const KIND = {
  wall: { name: 'Стена', h: 1, st: 0.86, tip: 'ровный ход', feat: (a, L, R) => [stream(a + L * 0.18, L * 0.24, 0.32 + 0.1 * R()), ...line(a + L * 0.46, 7, 0.7, 0.3), rock(a + L * 0.62, 0.35 + 0.3 * R()), orb(a + L * 0.74, 0.62), stream(a + L * 0.76, L * 0.14, 0.4)] },
  giant: { name: 'Великан', h: 1.62, st: 0.9, am: 0.05, per: 150, tip: 'самый высокий вал, долгий разгон вниз', feat: (a, L, R) => [stream(a + L * 0.2, L * 0.2, 0.3), ...line(a + L * 0.3, 10, 0.86, 0.12, 8), ramp(a + L * 0.56, 54), orb(a + L * 0.5, 0.86), rock(a + L * 0.7, 0.4 + 0.25 * R()), stream(a + L * 0.72, L * 0.16, 0.6)] },
  ripple: { name: 'Зыбь', h: 0.52, st: 0.3, am: 0.24, per: 66, tip: 'низкие горбы один за другим, сворачивай куда хочешь', feat: (a, L, R) => [...snake(a + L * 0.16, Math.min(14, L * 0.6 / 7 | 0), 0.3, 0.5), orb(a + L * 0.4, 0.5), orb(a + L * 0.72, 0.3 + 0.4 * R())] },
  roll: { name: 'Пологая', h: 0.72, st: 0.42, tip: 'легко перейти', feat: (a, L, R) => [...snake(a + L * 0.2, Math.min(12, L * 0.5 / 7 | 0)), orb(a + L * 0.5, 0.4 + 0.3 * R()), stream(a + L * 0.6, L * 0.2, 0.45)] },
  pipe: { name: 'Труба', h: 1.04, st: 0.95, tip: 'быстро, но выхода вверх нет', feat: (a, L) => [tube(a + L * 0.22, L * 0.52), stream(a + L * 0.28, L * 0.36, 0.3), orb(a + L * 0.66, 0.3), ...line(a + L * 0.34, 7, 0.3, 0.36, 9)] },
  twin: { name: 'Двугорбая', h: 0.98, am: 0.2, per: 170, st: 0.85, tip: 'два трамплина', feat: (a, L) => [ramp(a + L * 0.2), jel(a + L * 0.2 + 96), ramp(a + L * 0.56), jel(a + L * 0.56 + 92, 1), ...line(a + L * 0.42, 5, 0.3, 0.7)] },
  slab: { name: 'Плита', h: 1.36, st: 1, tip: 'высоко, камни, сильное течение', feat: (a, L, R) => [rock(a + L * 0.2, 0.3), rock(a + L * 0.33, 0.66), stream(a + L * 0.36, L * 0.2, 0.34), rock(a + L * 0.6, 0.45 + 0.2 * R()), stream(a + L * 0.64, L * 0.22, 0.55), orb(a + L * 0.7, 0.3)] },
  comb: { name: 'Гребёнка', h: 1.18, st: 0.8, tip: 'ветер на кромке, вылеты выше', wind: 1, feat: (a, L) => [...line(a + L * 0.2, 9, 0.9, 0.9), ramp(a + L * 0.52, 50), orb(a + L * 0.8, 0.88), stream(a + L * 0.68, L * 0.16, 0.7)] },
  reef: { name: 'Риф', h: 0.8, st: 0.72, tip: 'много камня: дом земли', stone: 1, feat: (a, L, R) => [0.18, 0.3, 0.42, 0.55, 0.68, 0.8].map((k, i) => rock(a + L * k, (i % 2 ? 0.66 : 0.3) + 0.08 * (R() - 0.5))).concat([stream(a + L * 0.32, L * 0.2, 0.48), orb(a + L * 0.62, 0.48), stream(a + L * 0.7, L * 0.16, 0.48)]) },
  boil: { name: 'Котёл', h: 0.92, st: 0.84, tip: 'горячая вода и пар', heat: 1, feat: (a, L) => [field('T', a + L * 0.22, 34, 0.35, 0.8), ramp(a + L * 0.36, 44), field('T', a + L * 0.52, 40, 0.62, 0.85), stream(a + L * 0.5, L * 0.24, 0.24), orb(a + L * 0.72, 0.3), field('T', a + L * 0.78, 26, 0.4, 0.8)] },
  frost: { name: 'Стылая', h: 0.96, st: 0.9, tip: 'лёд: скользко и быстро', cold: 1, feat: (a, L) => [field('T', a + L * 0.2, 60, 0.3, -0.9), tube(a + L * 0.42, L * 0.26), field('T', a + L * 0.46, 46, 0.7, -0.9), orb(a + L * 0.6, 0.35), stream(a + L * 0.72, L * 0.16, 0.4)] },
  start: { name: 'Стартовая', h: 1, st: 0.86, tip: '', feat: (a) => [...line(120, 8, 0.6, 0.25), orb(190, 0.4)] },
  end: { name: 'Финишная', h: 1, st: 0.84, tip: '', feat: (a, L) => [stream(a + L * 0.2, L * 0.4, 0.4)] },
};

// трасса → направления. def.lanes: { l: ['roll', ...], m: [...], r: [...] }. Седловины у соседей стоят вразбег: рядом всегда есть живая волна
export function buildArena(def, rnd = Math.random) {
  const big0 = !def.solo && !def.soft, HK = def.even ? { l: 1.18, m: 1, r: 0.76, r2: 0.6 } /* свободное море: волны близкого роста */ : !big0 ? { l2: 1.24, l: 1.36, m: 1, r: 0.7, r2: 0.86 } : def.top === 'm' ? (def.tall ?? 4.8) < 3 ? { l: 0.74, m: 1.3, r: 0.62, r2: 0.5 } : { l: 0.62, m: 1.3, r: 0.5, r2: 0.34 } : (def.tall ?? 4.8) < 3 ? { l: 1.36, m: 0.84, r: 0.62, r2: 0.5 } : { l: 1.36, m: 0.68, r: 0.46, r2: 0.32 } /* один гигант, остальные заметно меньше */, SK = { l2: 1.05, l: 1.03, m: 1, r: 0.985, r2: 0.97 }, solo = !!def.solo, len = def.len, goal = len - 60, big = !solo && !def.soft, H = def.H * (big ? def.tall ?? 4.8 : 1), gap = 5.2 * H + 14, N = Math.ceil((len + 1500) / AS), X0 = -500, rr = rnd() * 6.28, waves = [], marks = [];
  // ширина полосы по росту вала: гигант широкий, малые узкие и стоят плотнее. Соседи делят ложбину ровно по краю
  const keys = (solo ? ['m'] : (big ? ['l', 'm', 'r', 'r2'] : LANES)).filter((q) => def.lanes[q]), HW = (k) => (big ? 2.6 * H * HK[k] + 7 : gap / 2), off9 = {}; { const m = keys.indexOf('m'); off9.m = 0; for (let i = m - 1; i >= 0; i--) off9[keys[i]] = off9[keys[i + 1]] - HW(keys[i + 1]) - HW(keys[i]); for (let i = m + 1; i < keys.length; i++) off9[keys[i]] = off9[keys[i - 1]] + HW(keys[i - 1]) + HW(keys[i]); }
  for (const k of keys) {
    const list = def.lanes[k], n = list.length, h0 = H * HK[k], w = makeWave({ H: h0, speed: def.v * SK[k], hol: 0.96, tl: h0 * 2.3, T: 0, xp: -260, rnd: () => 0.4 }), lane = LN[k], fl = def.floor ?? 0.2, sad = def.sad ?? 92;
    Object.assign(w, { c: CZ, T: -40 - off9[k] / CZ, off: off9[k], Zend: 1e9, L: 1e6, brk: 1, grow: 1, go: true, trial: true, race: true, arena: true, lane, k, seg: [-900, len + 900], flo: 0.84, A1: big ? 26 : 13, p1: rr, A2: big ? 7 : 3, p2: 1.4, owner: 'me', curl: -60, shf: (def.turns || []).slice(0, 3), Ef: HW(k), Eb: HW(k), ws: 1.9, tr: 30, pat: [], TT: [], RR: [], obs: [], its: [], H1: h0, list: [] });
    if (solo) { w.Ef = 3 * H + 20; w.Eb = 4 * H; w.ws = 1.5; }
    // границы волн: первая длиннее, у боковых направлений сдвиг, чтобы седловины не совпали
    const off = solo ? 0 : { l2: 0.2, l: -0.34, m: 0, r: 0.34, r2: -0.2 }[k], step = len / n; let a = -500;
    for (let i = 0; i < n; i++) { const b = i === n - 1 ? len + 900 : clamp((i + 1 + off) * step + (rnd() - 0.5) * 50, a + 170, len + 900), kd = KIND[list[i]]; w.list.push({ i, kind: list[i], K: kd, a, b, h: solo ? Math.min(kd.h, 1.24) : (big ? Math.min(1.5, Math.max(0.86, 1 + (kd.h - 1) * 0.8)) : kd.h) * (1 + 0.12 * (rnd() - 0.5)), am: solo ? 0 : kd.am ?? 0.07, per: kd.per ?? 120, st: kd.st, dz: solo ? 0 : (rnd() - 0.5) * 2 }); a = b; }
    const pr = (w.pr = { x0: X0, n: N, h: new Float32Array(N), h1: new Float32Array(N), st: new Float32Array(N), dz: new Float32Array(N) }), slack = big ? 0.38 * Math.min(h0, H * 0.5) + 1 : 0.38 * H + 1;
    for (let j = 0; j < N; j++) {
      const x = X0 + j * AS; let h = fl, st = 0, dz = 0, W = 0; for (const q of w.list) { const e = ss(q.a - 4, q.a + sad * 0.72, x) * (1 - ss(q.b - sad * 0.72, q.b + 4, x)); h = Math.max(h, fl + (q.h * (1 + q.am * Math.sin((x - q.a) / q.per * 6.283)) - fl) * e); const g = 1e-4 + ss(q.a - 60, q.a + 60, x) * (1 - ss(q.b - 60, q.b + 60, x)); st += q.st * g; dz += q.dz * g; W += g; }
      if (x < 20) h = Math.max(h, w.list[0].h);
      // живой вал: вершины и плечи разной высоты, рисунок из трёх несовпадающих ритмов не повторяется
      if (big && h > fl) h = fl + (h - fl) * (1 + ss(30, 160, x) * (0.2 * Math.sin(x * 0.031 + lane * 2.1) * Math.sin(x * 0.0127 + lane * 4.7 + 1) + 0.09 * Math.sin(x * 0.0713 + lane * 1.3)));
      if (big && h > fl) h = fl + (h - fl) * (0.4 + 0.6 * ss(60, 420, x));
      pr.h[j] = pr.h1[j] = h; pr.st[j] = st / W; pr.dz[j] = dz / W * (lane ? 0.8 : 0.3) * slack;
    }
    const feats = []; for (const q of w.list) { const A = Math.max(q.a, 0), B = Math.min(q.b, goal - 30), L = B - A; if (L < 120 || (solo ? false : k !== 'm' && A < 60)) { if (L >= 260) feats.push(...q.K.feat(A + 130, L - 130, rnd)); continue; } feats.push(...q.K.feat(A, L, rnd)); marks.push({ x: A, k, n: q.kind }); }
    w.fld = []; w.strm = [];
    if (big) w.hol = 0; // никакого козырька: вершину вала всегда можно проехать
    for (const q of feats) {
      if (big && (q.t === 'tube' || q.t === 'ramp' || q.t === 'cross')) continue; // пики и трубы на гребне убраны
      if (q.x > goal - 25) continue; if (k === 'm' && (q.t === 'rock' || q.t === 'field') && q.x < 170) continue;
      if ((def.soft || def.even) && (q.t === 'rock' || q.t === 'field')) continue; if (q.t === 'rock' && Math.abs(lane) === 2 && rnd() < 0.4) continue;
      if (q.t === 'tube') { w.TT.push({ x0: q.x, x1: q.x + q.L, name: 'ТРУБА' }); } else if (q.t === 'ramp' || q.t === 'cross') w.RR.push({ x0: q.x, x1: q.x + q.L, vx: q.vx || 0, name: 'ТРАМПЛИН' });
      else if (q.t === 'stream') w.strm.push({ a: q.x, b: q.x + q.L, c: vOf(q.f), d: 0.105 }); else if (q.t === 'rock') w.obs.push({ x: q.x, f: q.f, r: 1, home: true }); else if (q.t === 'field') w.fld.push(q); else w.its.push(q);
    }
    // камни на воде разного размера: мелочь часто, глыбы реже
    if (big) for (let x = 250 + rnd() * 80; x < goal - 90; x += def.even ? 230 + rnd() * 200 : 60 + rnd() * 80) w.obs.push({ x, f: 0.12 + rnd() * 0.74, r: (rnd() < 0.25 ? 1.5 + rnd() * 0.6 : 0.55 + rnd() * 0.6) * clamp(h0 / 26, 0.42, 1), home: true, big: true });
    w.its.sort((p, q) => p.x - q.x); w.fld.sort((p, q) => p.x - q.x); waves.push(w);
  }
  const front = Math.max(...waves.map((w) => w.off + w.Ef)), back = Math.min(...waves.map((w) => w.off - w.Eb));
  return { waves, goal, len, marks, gap: big ? (front - back) / waves.length : gap, front, back, def, arena: true };
}

// ---------- чтение профиля ----------
const at = (w, A, x) => { const p = w.pr, q = clamp((x - p.x0) / AS, 0, p.n - 1.001), i = q | 0; return A[i] + (A[i + 1] - A[i]) * (q - i); };
export const hAt = (w, x) => at(w, w.pr.h, x), stAt = (w, x) => at(w, w.pr.st, x), dzAt = (w, x) => at(w, w.pr.dz, x);
export const waveOf = (w, x) => (w.list ? w.list.find((q) => x < q.b) || w.list[w.list.length - 1] : null);
// сколько метров до седловины; до её конца, если уже в ней
export function runway(w, x) { if (!w.pr) return 1e6; let d = 0; for (; d < 700; d += AS) if (hAt(w, x + d) < 0.32) break; return d; }
export function saddleEnd(w, x) { let d = 0; for (; d < 300; d += AS) if (hAt(w, x + d) > 0.4) break; return d; }

// ---------- изменение воды способностями ----------
// бугор роста: dh > 0 вода или дно поднялись, < 0 осели. Держится T секунд и мягко сходит
export class Shaper {
  constructor(waves) { this.waves = waves; this.L = []; for (const w of waves) w.pr.g = new Float32Array(w.pr.h1); this.live = false; }
  add(w, x, R, dh, T = 6, rise = 0.6) { const q = { w, x, R, dh, T, rise, t: 0 }; this.L.push(q); return q; }
  // g: какой вода хочет стать, h: какая она сейчас. h догоняет g не быстрее настоящей воды, поэтому доску не бросает
  step(dt) {
    this.n = (this.n || 0) + 1; const am = this.amp || 1; if (!this.L.length && !this.dirty && am === this.am9) { this.live = false; return; } this.am9 = am; this.live = true;
    for (const w of this.waves) { const p = w.pr; p.g.set(p.h1); if (am !== 1) for (let i = 0; i < p.n; i++) p.g[i] *= 1 + (am - 1) * ss(0.35, 0.65, p.h1[i]); }
    for (const q of this.L) { q.t += dt; if (q.at) q.x = q.at(); const e = ss(0, q.rise, q.t) * (1 - ss(q.T - 1.4, q.T, q.t)), p = q.w.pr, i0 = Math.max(0, Math.floor((q.x - q.R - p.x0) / AS)), i1 = Math.min(p.n - 1, Math.ceil((q.x + q.R - p.x0) / AS)); for (let i = i0; i <= i1; i++) { const u = Math.abs(p.x0 + i * AS - q.x) / q.R; if (u < 1) p.g[i] = clamp(p.g[i] + q.dh * e * (1 - u * u) ** 2, 0.12, 2.1); } }
    let mv = 0; for (const w of this.waves) { const { h, g, n } = w.pr, m = 1.5 * dt * Math.min(1, 12 / (w.H0 || 12)); /* чем выше вал, тем медленнее в долях: метры в секунду те же */ for (let i = 0; i < n; i++) { const d = g[i] - h[i]; if (d === 0) continue; if (Math.abs(d) < 1e-3) h[i] = g[i]; else { mv = 1; h[i] += clamp(d, -m, m); } } }
    this.L = this.L.filter((q) => q.t < q.T); this.dirty = this.L.length > 0 || mv > 0;
  }
}
export { vOf };
