// Массовые водные приёмы двумя руками: ЦУНАМИ (вал во всю ширину трассы идёт вперёд и сносит всех)
// и КУПОЛ (водяной свод вокруг героя: держит удары и расшвыривает соседей).
import * as THREE from '../vendor/three.module.js';
import { CZ } from './track.js';
const R0 = Math.random, R1 = () => Math.random() - 0.5, NI = 36, NJ = 10;

export function tsunami(bend, e) {
  const g = bend.g, R = g.race, me = e.who || R.me, foes = e.who ? [] : R.foes, W = bend.walls.find((q) => !q.busy) || bend.walls[0], q = W.m.geometry.attributes.position, hit = new Set(), T = 2.6, H = 17 + 3 * Math.min(1.5, e.pw), HALF = 34;
  let x = me.pos.x - 7; const z0 = me.pos.z, base = new Float32Array(NI + 1); W.busy = true; bend.stat.tsunami = (bend.stat.tsunami || 0) + 1;
  g.audio.noise(120, 1500, 2.4, 0.8, 'lowpass'); g.shake = Math.max(g.shake, 0.9);
  return (dt) => {
    const k = e.t / T; if (k >= 1) { W.busy = false; W.m.visible = false; return true; }
    x += (me.V + 26) * dt; const up = Math.min(1, e.t * 3) * (1 - Math.max(0, (k - 0.75) / 0.25));
    for (let i = 0; i <= NI; i++) { const z = z0 + (i / NI * 2 - 1) * HALF, y = g.wet(x, z); base[i] = y > -90 ? y : me.pos.y - 2; }
    for (let j = 0; j <= NJ; j++) for (let i = 0; i <= NI; i++) { const s = i / NI, h = j / NJ, z = z0 + (s * 2 - 1) * HALF, hh = H * up * (0.78 + 0.22 * Math.sin(s * 9 + g.t * 4)) * Math.pow(Math.sin(Math.PI * (0.06 + 0.88 * s)), 0.35);
      q.setXYZ(j * (NI + 1) + i, x + Math.sin(h * 2.4) * H * 0.22 - Math.abs(s - 0.5) * 10 + Math.sin(s * 21 - g.t * 7) * 0.4, base[i] - 1.5 + h * hh, z); }
    q.needsUpdate = true; W.m.geometry.computeVertexNormals(); W.m.visible = true; W.u.uA.value = Math.min(1, up * 1.3);
    for (let n = 0; n < dt * 420 * up; n++) { const i = (R0() * (NI + 1)) | 0, z = z0 + (i / NI * 2 - 1) * HALF; g.scn.spray(x + 2 + R1() * 4, base[i] + H * up * (0.55 + R0() * 0.5), z + R1() * 2, me.V + 12 + R0() * 14, 1 + R0() * 7, CZ + R1() * 6, 0.2 + R0() * 0.45, 0.9, bend.S.spray, 0.9, 11, 0.3); }
    for (const f of foes) if (!hit.has(f) && !f.out && !f.done && Math.abs(f.pos.x - x) < 6 + (me.V + 26) * dt && Math.abs(f.pos.z - z0) < HALF) { hit.add(f); if (bend.strike(f, 0.3, 1.8, { spin: true, sky: true })) { bend.burst(f.pos.clone(), 90, 9); R.el.lift(f, 12, me.ix, true); } }
    return false;
  };
}

export function dome(bend, e) {
  const g = bend.g, R = g.race, me = e.who || R.me, foes = e.who ? [] : R.foes, hit = new Set(), T = 4.5, RAD = 4.6; bend.stat.dome = (bend.stat.dome || 0) + 1;
  const m = (bend.dome9 ||= (() => { // свой материал: тонкий водяной пузырь, края светятся, по нему бегут струи; вблизи не гаснет
    const S = bend.hand.m.material, mat = new THREE.ShaderMaterial({ uniforms: { ...S.uniforms, uA: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: S.vertexShader, fragmentShader: S.fragmentShader });
    const d = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.55), mat); d.frustumCulled = false; d.layers.set(1); d.renderOrder = 7; g.scene.add(d); return d; })());
  me.fx.inv = Math.max(me.fx.inv, T); if (!e.who) g.r.inv = Math.max(g.r.inv, T); g.audio.noise(300, 1900, 1.4, 0.5, 'bandpass');
  return (dt) => {
    const k = e.t / T; if (k >= 1) { m.visible = false; return true; }
    const grow = Math.min(1, e.t * 3); m.visible = true; m.position.copy(me.pos); m.position.y += 0.6; m.scale.setScalar(RAD * grow * (1 + 0.04 * Math.sin(g.t * 9))); m.rotation.y = g.t * 1.4; m.material.uniforms.uA.value = 1 - k * k * k;
    for (let n = 0; n < dt * 180; n++) { const a = R0() * 6.28; g.scn.spray(me.pos.x + Math.cos(a) * RAD * grow, me.pos.y + 0.5 + R0() * 2, me.pos.z + Math.sin(a) * RAD * grow, me.V - Math.sin(a) * 9, 2 + R0() * 6, CZ + Math.cos(a) * 9, 0.12 + R0() * 0.25, 0.7, bend.S.spray, 0.9, 9, 0.2); }
    for (const f of foes) if (!hit.has(f) && !f.out && !f.done && f.pos.distanceTo(me.pos) < RAD + 3) { hit.add(f); if (bend.strike(f, 0.2, 1.2, { spin: true, sky: true })) bend.burst(f.pos.clone(), 60, 7); }
    return false;
  };
}

// ДРАКОН: голова гоняется за соперниками по очереди, тело тянется следом по её пути
export function dragon(bend, e) {
  const g = bend.g, R = g.race, me = e.who || R.me, foes = e.who ? [R.me] : R.foes, s = bend.take(); if (!s) return () => true; s.busy = true; const thin9 = s.thin; s.thin = false; bend.stat.dragon = (bend.stat.dragon || 0) + 1;
  const T = 6.5, got = new Set(), head = me.pos.clone(), dir = new THREE.Vector3(1, 0.6, 0).normalize(), path = [], v = new THREE.Vector3(), zero = new THREE.Vector3(), H = new THREE.Group(), mat = s.m.material;
  head.x += 14; head.y += 9;
  const part = (geo, x, y, z, rx, ry, rz, m = mat) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.frustumCulled = false; o.layers.set(1); o.renderOrder = 8; H.add(o); return o; };
  part(new THREE.SphereGeometry(1.7, 24, 16), 0, 0, 0, 0, 0, 0).scale.set(1, 0.85, 1.25); // череп, нос смотрит по +z
  part(new THREE.ConeGeometry(1.15, 3.6, 20), 0, 0.35, 2.4, Math.PI / 2 - 0.12, 0, 0); const jaw = part(new THREE.ConeGeometry(0.85, 3.0, 16), 0, -0.75, 2.0, Math.PI / 2 + 0.35, 0, 0);
  const eye = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.6, 5, 6), toneMapped: false });
  for (const k of [-1, 1]) { part(new THREE.ConeGeometry(0.34, 3.2, 10), k * 0.95, 1.55, -1.1, -1.0, 0, -k * 0.3); part(new THREE.SphereGeometry(0.27, 12, 8), k * 0.9, 0.55, 1.35, 0, 0, 0, eye); part(new THREE.ConeGeometry(0.16, 3.4, 8), k * 1.7, -0.3, 0.9, 0.5, 0, -k * 1.35); }
  g.scene.add(H); g.audio.noise(90, 700, 2.2, 0.9, 'lowpass'); g.audio.tone(70, 1.6, 0.35, 'sawtooth', 0, 210);
  for (let i = 0; i < 90; i++) path.push(head.clone());
  return (dt) => {
    const k = e.t / T; if (k >= 1) { g.scene.remove(H); s.thin = thin9; s.busy = false; s.m.visible = false; return true; }
    const foe = foes.find((f) => !f.out && !f.done && !got.has(f));
    if (foe) v.copy(foe.pos).setY(foe.pos.y + 1); else v.set(me.pos.x + 12 + Math.cos(e.t * 2.4) * 15, me.pos.y + 8 + Math.sin(e.t * 3.1) * 4, me.pos.z + Math.sin(e.t * 2.4) * 17); // без цели кружит вокруг героя
    v.sub(head); const d = v.length(); dir.lerp(v.normalize(), 1 - Math.exp(-4 * dt)).normalize();
    head.addScaledVector(dir, (me.V + 16) * dt); head.y += Math.sin(e.t * 7) * 7 * dt; head.z += Math.cos(e.t * 5) * 8 * dt; head.y = Math.max(head.y, g.wet(head.x, head.z) + 8.5);
    if (foe && Math.hypot(head.x - foe.pos.x, head.z - foe.pos.z) < 8) { got.add(foe); if (!e.who && bend.strike(foe, 0.3, 1.6, { spin: true, sky: true })) { bend.burst(foe.pos.clone(), 110, 9); R.el.lift(foe, 14, me.ix, true); } }
    for (const p of path) p.z += CZ * dt; path.unshift(head.clone()); path.pop();
    const n = s.P.length; for (let i = 0; i < n; i++) s.P[i].copy(path[Math.min(path.length - 1, Math.round(i / (n - 1) * (path.length - 1)))]);
    const fade = 1 - Math.max(0, (k - 0.85) / 0.15); s.u.uA.value = fade; bend.show(s, zero, 3.4 * fade + 0.1, g.t);
    if (!e.who) bend.dr = { head, s, H, t: g.t }; H.position.copy(head); H.lookAt(v.copy(head).add(dir)); H.scale.setScalar(3.6 * fade * Math.min(1, e.t * 3)); jaw.rotation.x = Math.PI / 2 + 0.25 + 0.3 * Math.abs(Math.sin(e.t * 5));
    for (let m = 0; m < dt * 120; m++) { const p = path[(R0() * 40) | 0]; g.scn.spray(p.x + R1() * 2, p.y + R1() * 2, p.z + R1() * 2, me.V + R1() * 8, R1() * 6, CZ + R1() * 8, 0.12 + R0() * 0.3, 0.6, bend.S.spray, 0.8, 8, 0); }
    return false;
  };
}

// МОРЕ РАССТУПАЕТСЯ: два вала поднимаются по бокам коридора, между ними вода проваливается; потом стены смыкаются
export function part(bend, e) {
  const g = bend.g, R = g.race, me = e.who || R.me, foes = e.who ? [] : R.foes, A = bend.walls[0], B = bend.walls[1], hit = new Set(), hit2 = new Set(), T = 5, LEN = 90, z0 = me.pos.z; let x0 = me.pos.x - 8; bend.stat.part = (bend.stat.part || 0) + 1;
  A.busy = B.busy = true; const x9 = me.x + 34; R.shape.add(me.w, x9, 34, -0.34, T); if (!e.who) R.boost(me, 0.18, 3); g.audio.noise(80, 900, 3.5, 0.9, 'lowpass'); g.shake = Math.max(g.shake, 1);
  return (dt) => {
    const k = e.t / T; if (k >= 1) { A.busy = B.busy = false; A.m.visible = B.m.visible = false; return true; }
    x0 += me.V * 0.85 * dt; const open = Math.min(1, e.t / 0.9), shut = Math.max(0, (k - 0.72) / 0.28), D = 12 + 12 * open * (1 - shut * shut), H = 38 * open * (1 - Math.max(0, (k - 0.86) / 0.14));
    for (const [W, side] of [[A, -1], [B, 1]]) {
      const q = W.m.geometry.attributes.position;
      for (let i = 0; i <= NI; i++) { const s = i / NI, x = x0 + s * LEN, z = z0 + side * (D + Math.sin(s * 8 + g.t * 2) * 1.6), y = g.wet(x, z), base = y > -90 ? y : me.pos.y - 2, hh = H * (0.75 + 0.25 * Math.sin(s * 13 + g.t * 3 + side)) * Math.pow(Math.sin(Math.PI * (0.05 + 0.9 * s)), 0.4);
        for (let j = 0; j <= NJ; j++) { const h = j / NJ; q.setXYZ(j * (NI + 1) + i, x, base - 1.5 + h * hh, z - side * h * h * hh * 0.28 * (1 + shut * 2)); }
        if (R0() < dt * 7 * open) g.scn.spray(x, base + hh, z - side * hh * 0.3, me.V + R1() * 6, 1 + R0() * 6, CZ - side * (3 + R0() * 9), 0.2 + R0() * 0.45, 0.9, bend.S.spray, 0.9, 11, 0.3); }
      q.needsUpdate = true; W.m.geometry.computeVertexNormals(); W.m.visible = true; W.u.uA.value = Math.min(1, open * 1.3) * (1 - Math.max(0, (k - 0.9) / 0.1));
    }
    const list = shut > 0.3 ? hit2 : hit;
    if (open > 0.7) for (const f of foes) if (!list.has(f) && !f.out && !f.done && f.pos.x > x0 - 4 && f.pos.x < x0 + LEN && Math.abs(f.pos.z - z0) < D + 8) { list.add(f); if (bend.strike(f, shut > 0.3 ? 0.25 : 0.14, 1.3, { spin: true, sky: true })) bend.burst(f.pos.clone(), 80, 8); }
    return false;
  };
}
