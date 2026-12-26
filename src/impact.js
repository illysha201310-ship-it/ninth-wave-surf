// Аниме-кадр удара: на долю секунды мир чёрно-белый, поверх него штрихи скорости и один яркий цвет.
// Не чаще раза в 1,4 с и выключается настройкой «спокойный режим», чтобы не мигало в глаза.
export class Impact {
  constructor(g) { this.g = g; this.t = 0; this.cd = 0; this.n = 0; this.cv = null; }
  hit(color = '#19f6ff', power = 1, at = null) {
    if (this.g.calm || (this.cd > 0 && !(power >= 2 && this.cd < 1.15))) return false; this.cd = 1.4; this.t = this.T = 0.2 + 0.08 * power; this.n++; this.color = color; this.at = at;
    if (!this.cv) { const c = (this.cv = document.createElement('canvas')); c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:4'; document.body.appendChild(c); }
    this.seed = Math.random() * 1000; this.g.stop = Math.max(this.g.stop || 0, 0.11); return true;
  }
  step(dt) {
    this.cd = Math.max(0, this.cd - dt); const src = this.g.canvas || (this.src ||= document.querySelector('canvas')); if (this.t <= 0) return; this.t -= dt; const c = this.cv, k = Math.max(0, this.t / this.T);
    if (this.t <= 0) { c.getContext('2d').clearRect(0, 0, c.width, c.height); if (src) src.style.filter = ''; return; }
    // сперва негатив, потом жёсткое чёрно-белое
    if (src) src.style.filter = k > 0.68 ? 'grayscale(1) invert(1) contrast(2.6)' : 'grayscale(1) contrast(2.4) brightness(1.05)';
    const W = (c.width = innerWidth), H = (c.height = innerHeight), x = c.getContext('2d'), [px, py] = this.at || [W / 2, H / 2], R = Math.hypot(W, H);
    let s = this.seed; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 90; i++) { const a = rnd() * 6.2832, r0 = R * (0.16 + rnd() * 0.3), wd = 0.004 + rnd() * 0.012; x.fillStyle = i % 6 === 0 ? this.color : i % 2 ? '#000' : '#fff'; x.globalAlpha = 0.45 + 0.5 * k; x.beginPath(); x.moveTo(px + Math.cos(a) * r0, py + Math.sin(a) * r0); x.lineTo(px + Math.cos(a - wd) * R, py + Math.sin(a - wd) * R); x.lineTo(px + Math.cos(a + wd) * R, py + Math.sin(a + wd) * R); x.fill(); }
    // цветной росчерк через точку удара
    x.globalAlpha = Math.min(1, k * 1.5); x.strokeStyle = this.color; x.shadowColor = this.color; x.shadowBlur = 30; x.lineCap = 'round'; const a = -0.45 + (this.n % 2) * 0.9, L = W * 0.36 * (1.3 - k);
    for (const [w9, o] of [[26, 0], [7, 34]]) { x.lineWidth = w9 * (0.4 + k); x.beginPath(); x.moveTo(px - Math.cos(a) * L, py - Math.sin(a) * L + o); x.quadraticCurveTo(px, py - 40 + o, px + Math.cos(a) * L, py + Math.sin(a) * L + o); x.stroke(); }
    x.globalAlpha = 1; x.shadowBlur = 0;
  }
}
