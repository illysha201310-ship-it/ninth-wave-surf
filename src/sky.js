// Живая погода гонки: каждые 14 секунд новая картина — шторм, закат, ночь со светлячками, рассветный туман.
// Меняются высота волн, ветер, небо и время суток.
import * as THREE from '../vendor/three.module.js';

const R0 = Math.random;
export const PHASES = [
  { kind: 'swell', h: 10, amp: 1, wind: 1, say: 'Большая вода' },
  { kind: 'storm', h: 13, amp: 1.28, wind: 2, say: 'Шторм: волны растут, ветер бьёт' },
  { kind: 'clear', h: 18.4, amp: 0.84, wind: 0.35, say: 'Затишье на закате' },
  { kind: 'swell', h: 22.6, amp: 1.14, wind: 0.8, say: 'Ночь: светлячки над водой' },
  { kind: 'storm', h: 1.5, amp: 1.3, wind: 1.7, say: 'Ночной шторм' },
  { kind: 'fog', h: 6.2, amp: 0.9, wind: 0.5, say: 'Туман на рассвете' },
];
const EVERY = 14, N = 320;

export class Sky {
  constructor(g) {
    this.g = g; const pos = new Float32Array(N * 3); this.seed = Array.from({ length: N }, () => [R0() * 90 - 40, R0() * 16 - 1, R0() * 80 - 40, R0() * 6.28, 0.4 + R0()]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(0.25, '#e9ff8a'); gr.addColorStop(1, 'rgba(180,255,60,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
    this.flies = new THREE.Points(geo, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 0.48, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xd8ff70, fog: false }));
    this.flies.frustumCulled = false; this.flies.visible = false; this.flies.layers.set(1); g.scene.add(this.flies); this.i = 0;
  }
  begin() { this.i = 0; this.t = EVERY; this.amp = 1; this.P = PHASES[0]; this.on = true; }
  end() { this.on = false; this.flies.visible = false; }
  // weather: объект Weather; env: сутки и облака
  step(dt, wx, env) {
    if (!this.on) return; const g = this.g, R = g.race;
    if (R.go && !R.over && (this.t -= dt) <= 0) {
      this.t = EVERY; this.i = (this.i + 1) % PHASES.length; const P = (this.P = PHASES[this.i]); env.set(P.kind); wx.fast = 3; g.ui.toast(P.say);
      if (P.kind === 'storm') { g.audio.thunder(); g.shake = Math.max(g.shake, 0.5); } else g.audio.ring();
    }
    // время суток катится к новому часу, а не прыгает
    env.speed = 0; const d = ((this.P.h - env.tod + 36) % 24) - 12; env.tod = (env.tod + Math.sign(d) * Math.min(Math.abs(d), dt * 2.6) + 24) % 24;
    this.amp += (this.P.amp - this.amp) * Math.min(1, dt * 0.5); env.cur.wind += (this.P.wind - env.cur.wind) * Math.min(1, dt * 1.5);
    const night = env.night; this.flies.visible = night > 0.15;
    if (this.flies.visible) {
      const A = this.flies.geometry.attributes.position, c = g.r.pos; this.flies.material.opacity = Math.min(1, night * 1.3);
      for (let i = 0; i < N; i++) { const s = this.seed[i], k = g.t * s[4]; s[0] -= (g.r.V || 10) * dt * 0.35; if (s[0] < -40) s[0] += 90; A.setXYZ(i, c.x + s[0] + Math.sin(k + s[3]) * 2.2, c.y + s[1] + Math.sin(k * 1.7 + s[3]) * 1.4, c.z + s[2] + Math.cos(k * 0.8 + s[3]) * 2.2); }
      A.needsUpdate = true;
    }
  }
}
