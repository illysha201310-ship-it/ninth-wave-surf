// Живая погода гонки: каждые 14 секунд новая картина — шторм, закат, ночь со светлячками, рассветный туман.
// Меняются высота волн, ветер, небо и время суток.
import * as THREE from '../vendor/three.module.js';
import { faceAt, inBand, seaY } from './wave.js';

const R0 = Math.random;
export const PHASES = {
  day: { kind: 'clear', h: 10.5, amp: 1, wind: 0.6, say: 'Ясный день' },
  dusk: { kind: 'clouds', h: 15.2, amp: 1, wind: 1.2, say: 'Небо темнеет: он близко' },
  night: { kind: 'clear', h: 23.2, amp: 1, wind: 0.5, say: 'Ночь над большой водой' },
  dawn: { kind: 'clear', h: 6.05, amp: 1, wind: 0.5, say: 'Раннее утро' },
  storm: { kind: 'storm', h: 22, amp: 1.2, wind: 1.8, say: 'Ураган: босс на воде' },
};
const N = 220;

export class Sky {
  // планктон: мелкие голубые огни на самой воде вокруг героя
  constructor(g) {
    this.g = g; const pos = new Float32Array(N * 3).fill(-9999); this.seed = Array.from({ length: N }, () => [R0() * 130 - 45, R0(), R0() * 100 - 50, R0() * 6.28, 0.4 + R0()]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(0.3, '#6ff7ff'); gr.addColorStop(1, 'rgba(20,150,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
    this.dots = new THREE.Points(geo, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 0.17, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0x8ff4ff, fog: false }));
    this.dots.frustumCulled = false; this.dots.visible = false; this.dots.layers.set(1); g.scene.add(this.dots);
  }
  begin(ev) { for (const s of this.seed) s.X9 = s.y9 = undefined; this.P = ev.wild === 'sea' ? null : ev.wild === 'giant' ? PHASES.dusk : ev.kind === 'boss' ? PHASES.storm : ((ev.seed || 7) + (ev.try || 0)) % 2 ? PHASES.night : PHASES.dawn; this.told = false; this.amp = 1; this.on = true; this.tick = 0; }
  end() { this.on = false; this.dots.visible = false; this.g.scn.plank = 0; }
  // wx: объект Weather; env: сутки и облака
  step(dt, wx, env) {
    if (!this.on) return; const g = this.g, P = this.P;
    if (P) { if (env.kind !== P.kind) { env.set(P.kind, true); wx.fast = 3; }
    env.speed = 0; env.next = 1e9; env.tod = P.h; this.amp += (P.amp - this.amp) * Math.min(1, dt * 0.5);
    if (!this.told && g.race.go) { this.told = true; g.ui.toast(P.say); } } // без P (свободное море) час и погоду ведёт остров
    const night = env.night, dawn = P === PHASES.dawn; this.dots.visible = night > 0.15 || dawn;
    g.scn.plank = 0.65 * Math.max(night, dawn ? 0.35 : 0);
    if (this.dots.visible) { // огни лежат на своей воде: высоту ищем только у новых и по кругу у 80 за кадр, остальные едут вместе с валом
      const A = this.dots.geometry.attributes.position, c = g.r.pos, zc = g.race.zc, cam = g.cam.position, W = g.w; this.dots.material.opacity = dawn ? 0.3 : 0.55; this.tick = (this.tick + 80) % N;
      for (let i = 0; i < N; i++) {
        const s = this.seed[i]; let fresh = s.y9 === undefined || (i - this.tick + N) % N < 80; if (s.X9 === undefined) { s.X9 = c.x + s[0]; s.Z9 = c.z - zc + s[2]; }
        const dx = s.X9 - c.x, dz = s.Z9 + zc - c.z; if (dx < -45 || dx > 85) { s.X9 += (dx < 0 ? 1 : -1) * 130 * Math.ceil(Math.abs(dx < 0 ? dx + 45 : dx - 85) / 130); fresh = true; } if (Math.abs(dz) > 50) { s.Z9 -= Math.sign(dz) * 100 * Math.ceil((Math.abs(dz) - 50) / 100); fresh = true; }
        const Z = s.Z9 + zc; if (fresh) s.y9 = W && inBand(W, s.X9, Z) !== null ? faceAt(W, s.X9, Z).y : seaY(s.X9, Z);
        const y = s.y9 + 0.12 + 0.5 * s[1] * Math.abs(Math.sin(g.t * s[4] * 1.7 + s[3])), near = Math.abs(s.X9 - cam.x) + Math.abs(y - cam.y) + Math.abs(Z - cam.z) < 13; A.setXYZ(i, s.X9, near ? -9999 : y, Z);
      }
      A.needsUpdate = true;
    }
  }
}
