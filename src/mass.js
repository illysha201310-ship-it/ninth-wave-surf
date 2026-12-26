// Массовые водные приёмы двумя руками: ЦУНАМИ (вал во всю ширину трассы идёт вперёд и сносит всех)
// и КУПОЛ (водяной свод вокруг героя: держит удары и расшвыривает соседей).
import * as THREE from '../vendor/three.module.js';
import { CZ } from './track.js';
const R0 = Math.random, R1 = () => Math.random() - 0.5, NI = 36, NJ = 10;

export function tsunami(bend, e) {
  const g = bend.g, R = g.race, me = R.me, W = bend.walls.find((q) => !q.busy) || bend.walls[0], q = W.m.geometry.attributes.position, hit = new Set(), T = 2.6, H = 17 + 3 * Math.min(1.5, e.pw), HALF = 34;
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
    for (const f of R.foes) if (!hit.has(f) && !f.out && !f.done && Math.abs(f.pos.x - x) < 6 + (me.V + 26) * dt && Math.abs(f.pos.z - z0) < HALF) { hit.add(f); if (bend.strike(f, 0.3, 1.8, { spin: true, sky: true })) { bend.burst(f.pos.clone(), 90, 9); R.el.lift(f, 12, me.ix, true); } }
    return false;
  };
}

export function dome(bend, e) {
  const g = bend.g, R = g.race, me = R.me, hit = new Set(), T = 4.5, RAD = 4.6; bend.stat.dome = (bend.stat.dome || 0) + 1;
  const m = (bend.dome9 ||= (() => { // свой материал: тонкий водяной пузырь, края светятся, по нему бегут струи; вблизи не гаснет
    const mat = new THREE.ShaderMaterial({ uniforms: { uT: bend.uT, uA: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec3 n,e;varying vec2 q;void main(){q=uv;vec4 p=modelViewMatrix*vec4(position,1.);e=-p.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*p;}',
      fragmentShader: 'uniform float uT,uA;varying vec3 n,e;varying vec2 q;void main(){float r=pow(1.-abs(dot(normalize(n),normalize(e))),2.);float s=sin(q.x*75.+q.y*19.-uT*9.)*sin(q.y*31.+uT*6.+q.x*13.);float w=smoothstep(.45,.95,s);vec3 c=mix(vec3(.05,.55,.95),vec3(.85,1.,1.),max(r,w));gl_FragColor=vec4(c,uA*(.12+.95*r+.55*w));}' });
    const d = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.55), mat); d.frustumCulled = false; d.layers.set(1); d.renderOrder = 7; g.scene.add(d); return d; })());
  me.fx.inv = Math.max(me.fx.inv, T); g.r.inv = Math.max(g.r.inv, T); g.audio.noise(300, 1900, 1.4, 0.5, 'bandpass');
  return (dt) => {
    const k = e.t / T; if (k >= 1) { m.visible = false; return true; }
    const grow = Math.min(1, e.t * 3); m.visible = true; m.position.copy(me.pos); m.position.y += 0.6; m.scale.setScalar(RAD * grow * (1 + 0.04 * Math.sin(g.t * 9))); m.rotation.y = g.t * 1.4; m.material.uniforms.uA.value = 1 - k * k * k;
    for (let n = 0; n < dt * 180; n++) { const a = R0() * 6.28; g.scn.spray(me.pos.x + Math.cos(a) * RAD * grow, me.pos.y + 0.5 + R0() * 2, me.pos.z + Math.sin(a) * RAD * grow, me.V - Math.sin(a) * 9, 2 + R0() * 6, CZ + Math.cos(a) * 9, 0.12 + R0() * 0.25, 0.7, bend.S.spray, 0.9, 9, 0.2); }
    for (const f of R.foes) if (!hit.has(f) && !f.out && !f.done && f.pos.distanceTo(me.pos) < RAD + 3) { hit.add(f); if (bend.strike(f, 0.2, 1.2, { spin: true, sky: true })) bend.burst(f.pos.clone(), 60, 7); }
    return false;
  };
}
