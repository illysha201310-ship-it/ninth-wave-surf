// Живая погода гонки: каждые 14 секунд новая картина — шторм, закат, ночь со светлячками, рассветный туман.
// Меняются высота волн, ветер, небо и время суток.
import * as THREE from '../vendor/three.module.js';
import { faceAt, inBand, seaY } from './wave.js';

const R0 = Math.random;
export const PHASES = {
  night: { kind: 'clear', h: 23.2, amp: 1, wind: 0.5, say: 'Ночь над большой водой' },
  dawn: { kind: 'clear', h: 6.05, amp: 1, wind: 0.5, say: 'Раннее утро' },
  storm: { kind: 'storm', h: 22, amp: 1.2, wind: 1.8, say: 'Ураган: босс на воде' },
};
const N = 900;

export class Sky {
  // планктон: мелкие голубые огни на самой воде вокруг героя
  constructor(g) {
    this.g = g; const pos = new Float32Array(N * 3).fill(-9999); this.seed = Array.from({ length: N }, () => [R0() * 130 - 45, R0(), R0() * 100 - 50, R0() * 6.28, 0.4 + R0()]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(0.3, '#6ff7ff'); gr.addColorStop(1, 'rgba(20,150,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
    this.dots = new THREE.Points(geo, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 0.34, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0x8ff4ff, fog: false }));
    this.dots.frustumCulled = false; this.dots.visible = false; this.dots.layers.set(1); g.scene.add(this.dots);
  }
  begin(ev) { this.P = ev.kind === 'boss' ? PHASES.storm : ((ev.seed || 7) + (ev.try || 0)) % 2 ? PHASES.night : PHASES.dawn; this.told = false; this.amp = 1; this.on = true; this.tick = 0; }
  end() { this.on = false; this.dots.visible = false; this.g.scn.plank = 0; }
  // wx: объект Weather; env: сутки и облака
  step(dt, wx, env) {
    if (!this.on) return; const g = this.g, P = this.P;
    if (env.kind !== P.kind) { env.set(P.kind, true); wx.fast = 3; }
    env.speed = 0; env.next = 1e9; env.tod = P.h; this.amp += (P.amp - this.amp) * Math.min(1, dt * 0.5);
    if (!this.told && g.race.go) { this.told = true; g.ui.toast(P.say); }
    const night = env.night, dawn = P === PHASES.dawn; this.dots.visible = night > 0.15 || dawn;
    g.scn.plank = 0.65 * Math.max(night, dawn ? 0.35 : 0);
    if (this.dots.visible && (this.tick ^= 1)) {
      const A = this.dots.geometry.attributes.position, c = g.r.pos; this.dots.material.opacity = dawn ? 0.5 : 0.95;
      for (let i = 0; i < N; i++) { const s = this.seed[i]; s[0] -= (g.r.V || 10) * dt * 2; if (s[0] < -45) s[0] += 130; const X = c.x + s[0], Z = c.z + s[2] + Math.sin(g.t * s[4] + s[3]) * 1.5, W = g.w, inW = W && inBand(W, X, Z) !== null, y = inW ? faceAt(W, X, Z).y : seaY(X, Z); A.setXYZ(i, X, y + 0.12 + 0.5 * s[1] * Math.abs(Math.sin(g.t * s[4] * 1.7 + s[3])), Z); }
      A.needsUpdate = true;
    }
  }
}
