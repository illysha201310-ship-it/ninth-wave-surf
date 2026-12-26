// Птицы-операторы соперников: копии Пеликана (без Цыпы и колибри) летят рядом со своим гонщиком,
// машут крыльями, держат камеру на нём и щёлкают вспышкой, когда ему прилетает.
import * as THREE from '../vendor/three.module.js';
const V = () => new THREE.Vector3(), t0 = V(), t1 = V(), up = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
export class Escorts {
  constructor(g) { this.g = g; this.L = []; this.t = 0; this.shots = 0; }
  make(i) {
    const C = this.g.crew; C.B.name = 'B'; C.H.name = 'H'; C.T.name = 'T'; C.K.name = 'K'; C.W.forEach((w, k) => { w.a.name = 'wa' + k; w.b.name = 'wb' + k; });
    const G = C.G.clone(true); for (const n of ['T', 'K']) { const o = G.getObjectByName(n); if (o) o.parent.remove(o); } G.traverse((o) => { if (o.isSprite) o.visible = false; }); G.scale.multiplyScalar(0.92); this.g.scene.add(G);
    const flash = new THREE.Sprite(C.fl.material.clone()); flash.visible = false; this.g.scene.add(flash);
    return { G, flash, H: G.getObjectByName('H'), W: [0, 1].map((k) => ({ a: G.getObjectByName('wa' + k), b: G.getObjectByName('wb' + k), s: k ? -1 : 1 })), pos: V(), ph: i * 2.1, f: 0, hurt: 0, who: null };
  }
  step(dt) {
    const g = this.g, R = g.race, C = g.crew, on = C.on && C.ok && R.on && R.kind !== 'lesson' && !g.filmOn, foes = on ? R.foes.filter((f) => !f.out && !f.mob).slice(0, 3) : []; this.t += dt;
    for (let i = 0; i < Math.max(this.L.length, foes.length); i++) {
      const who = foes[i]; let e = this.L[i]; if (!who) { if (e) { e.G.visible = e.flash.visible = false; e.who = null; } continue; }
      e ||= this.L[i] = this.make(i);
      // слева или справа от гонщика, чуть впереди и выше: в кадре игрока, но не перед носом героя
      const side = i % 2 ? -1 : 1; t0.set(who.pos.x + 4.5 + Math.sin(this.t * 0.6 + i) * 2, who.pos.y + 3.4 + Math.sin(this.t * 1.3 + i * 2) * 0.5 + i * 0.6, who.pos.z + side * (4.2 + Math.cos(this.t * 0.5 + i)));
      t0.y = Math.max(t0.y, g.wet(t0.x, t0.z) + 1.8);
      if (e.who !== who) { e.who = who; e.pos.copy(t0); e.G.visible = true; }
      t1.copy(e.pos); if (e.last) e.pos.add(t1.copy(who.pos).sub(e.last)); (e.last ||= V()).copy(who.pos); e.pos.lerp(t0, 1 - Math.exp(-3.5 * dt)); if (e.pos.distanceTo(t0) > 25) e.pos.copy(t0); e.G.position.copy(e.pos);
      // телом по ходу, головой на гонщика
      m4.lookAt(t1.set(0, 0, 0), t0.set(1, 0, (who.pos.z - e.pos.z) * 0.12), up); e.G.quaternion.slerp(q.setFromRotationMatrix(m4), 1 - Math.exp(-6 * dt)); e.G.updateMatrixWorld(true);
      t0.copy(who.pos); t0.y += 0.9; e.H.parent.worldToLocal(t0).sub(e.H.position); e.H.rotation.set(Math.max(-0.7, Math.min(0.7, Math.atan2(t0.y, Math.hypot(t0.x, t0.z)))), Math.max(-1.7, Math.min(1.7, Math.atan2(-t0.x, -t0.z))), 0, 'YXZ');
      e.ph += dt * 10; const A = 0.55; for (const w of e.W) { w.a.rotation.z = w.s * (0.1 + A * Math.sin(e.ph)); w.b.rotation.z = w.s * A * 0.7 * Math.sin(e.ph - 0.8); }
      const stun = who.fx.stun > 0 || who.fx.spin > 0; if (stun && !e.hurt) { e.f = 0.18; this.shots++; C.g.audio.at(e.pos, () => C.g.audio.noise(5200, 1800, 0.06, 0.4, 'highpass')); } e.hurt = stun;
      e.f = Math.max(0, e.f - dt); e.flash.visible = e.f > 0 && !g.calm; if (e.flash.visible) { e.flash.position.copy(e.pos); e.flash.scale.setScalar(3 * Math.sin(e.f / 0.18 * Math.PI)); }
    }
  }
}
