// Судья трюков: пять честных оценок 0…1, каждая от того, что было на воде. Чистота: насколько ровно встал. Сложность: сам трюк.
// Стиль: не повторяешься ли. Риск: скорость, камень рядом, посадка в последний миг. Связка: как быстро и без потери хода перешёл от прошлого трюка.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const PARTS = [['clean', 'Чистота'], ['hard', 'Сложность'], ['style', 'Стиль'], ['risk', 'Риск'], ['link', 'Связка']], WORD = { clean: 'чисто', hard: 'мощно', style: 'свежо', risk: 'на грани', link: 'слитно' };
export class Judge {
  constructor(g) { this.g = g; this.reset(); g.race.bus.on('begin', () => this.reset()); }
  reset() { this.sum = { clean: 0, hard: 0, style: 0, risk: 0, link: 0 }; this.w = 0; this.n = 0; this.last = -9; this.V = 0; this.best = null; this.seen = []; }
  // q: ошибки посадки { es, ef } в радианах, если трюк был в воздухе
  mark(name, pts, rep, note, q) {
    const g = this.g, r = g.r, base = g.base || 20, R = g.race, gap = g.t - this.last; this.seen.push(name.split(' ')[0]); if (this.seen.length > 8) this.seen.shift(); const uniq = new Set(this.seen).size / Math.min(8, this.seen.length); let near = 0;
    if (g.w && g.w.obs) for (const o of g.w.obs) { const d = Math.abs(o.x - r.pos.x); if (d < 9) near = Math.max(near, 1 - d / 9); } if (R.foes) for (const f of R.foes) if (!f.out && !f.mob && f.pos.distanceTo(r.pos) < 7) near = Math.max(near, 0.6);
    const m = { clean: q ? clamp(1 - (q.es + q.ef) / 1.1, 0, 1) : note === 'криво' ? 0.2 : r.wob > 0.3 ? 0.45 : 0.85, hard: clamp(Math.sqrt(pts / 2600), 0.06, 1), style: clamp(uniq * (rep ? 0.45 / rep : 1), 0, 1), risk: clamp((r.V / base - 0.9) * 0.55 + near * 0.6 + (q && q.late ? 0.35 : 0), 0, 1), link: gap < 4 ? clamp(1.15 - gap / 3.2, 0, 1) * clamp(r.V / Math.max(1, this.V), 0.4, 1) : 0 };
    this.last = g.t; this.V = r.V; const w = Math.sqrt(pts); for (const k in this.sum) this.sum[k] += m[k] * w; this.w += w; this.n++; m.all = m.clean * 0.3 + m.hard * 0.25 + m.style * 0.2 + m.risk * 0.1 + m.link * 0.15; if (!this.best || m.all * Math.sqrt(pts) > this.best.v) this.best = { v: m.all * Math.sqrt(pts), name, m };
    m.k = 0.7 + 0.75 * m.all; let top = null; for (const k of ['risk', 'link', 'clean', 'hard', 'style']) if (m[k] > 0.72 && (!top || m[k] > m[top] + 0.08)) top = k; m.word = pts >= 200 && top ? WORD[top] : ''; return m;
  }
  get avg() { if (!this.w) return null; const o = {}; for (const k in this.sum) o[k] = this.sum[k] / this.w; return o; }
  // пять полосок для листа итога
  bars() { const a = this.avg; if (!a || this.n < 3) return null; const d = document.createElement('div'); d.className = 'judge9'; for (const [k, n] of PARTS) { const q = document.createElement('div'); q.innerHTML = `${n}<u><i style="width:${Math.round(a[k] * 100)}%"></i></u>`; d.append(q); } return d; }
}
