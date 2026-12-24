// Сцена стартового экрана: Посейдон в полный рост у самого берега, команда у костра, руины в песке, гиппокампы у воды.
// Живёт только в меню. При входе в игру возвращает миру его время, костёр и людей.
import * as THREE from '../vendor/three.module.js';
import { LIB } from './assets.js';
import { geo } from './deep.js';
import { POSES } from './poses.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, TAU = PI * 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const Z3 = V(0, 0, 1), Y3 = V(0, 1, 0), q0 = new THREE.Quaternion(), a3 = V(), b3 = V(), EMB = V(2.4, 0.9, 0.25), FOAM = V(1, 1, 1);
export const ZW = -236; // начало пляжа в координатах архипелага
export const GUARD = { x: -5.5, z: -100, k: 31, up: 0.76 };

// номера героя: поза, секунды, чем крутит
Object.assign(POSES, {
  hHip: { pel: [-0.03, 0.715, 0.05], ch: [0.0, 1.10, 0.0], hF: [0.07, 0.75, 0.17], hB: [-0.16, 1.18, -0.56], fF: [0.10, 0.04, 0.16], fB: [-0.04, 0.04, -0.08], look: 1.16, roll: -1.571 },
  hSun: { pel: [0.0, 0.715, -0.05], ch: [0.0, 1.10, 0.01], hF: [0.10, 0.62, 0.30], hB: [-0.16, 1.18, -0.56], fF: [0.02, 0.04, 0.08], fB: [0.06, 0.04, -0.16], look: 1.16, roll: -1.571 },
});
const SHOW = [['hHip', 6], ['shaka', 2.6], ['hSun', 4.2], ['back', 0.86], ['hHip', 4.5], ['hand', 4.2], ['hSun', 5], ['mWarrior', 3.4], ['hHip', 4], ['front', 0.82], ['shaka', 2]], CALM = ['hHip', 'hSun', 'shaka'];

export function createStage(g) {
  const B = g.beach, G = new THREE.Group(), gh = B.gh; B.G.add(G); G.visible = false; let on = false, was = null, i = 0, u = 0, t = 0, fires = null, splashT = 3, home = null;
  const mesh = (gm, m, p, cast) => { const o = new THREE.Mesh(gm, m); o.castShadow = o.receiveShadow = !!cast; p.add(o); return o; };
  { // статуя и руины: те же модели, что в море
    const M = g.deep.stoneM, C = LIB.colossus, R = LIB.ruins, S = new THREE.Group(); G.add(S); S.position.set(GUARD.x, -GUARD.up * GUARD.k, GUARD.z); S.scale.setScalar(GUARD.k); S.rotation.y = 0.10; mesh(geo(C.colossus), M, S);
    const F = C.extras?.fire || C.colossus.userData?.fire || [-0.6, -0.4, 1.3]; fires = [g.deep.glow(S, '#ff8a2a', 0.62, F[0], F[2] + 0.03, -F[1]), g.deep.glow(S, '#ffe09a', 0.26, F[0], F[2], -F[1])]; fires.p = V(F[0], F[2], -F[1]); fires.S = S; fires.eyes = [1, -1].map((e) => g.deep.glow(S, '#7fe6ff', 0.055, e * 0.036, 1.4653, 0.150));
    const put = (k, x, z, s, ry, rx = 0, rz = 0, up = 0) => { const o = mesh(geo(R[k]), M, G, true); o.position.set(x, gh(x, z) + up, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(s); return o; };
    put('col', 7.4, -14.6, 0.8, 0.4, 0.02, -0.05, -0.2); put('stump', 10.2, -15.2, 0.8, 0.4, 0.02, 0.05, -0.2); put('stump', -7.6, -12.6, 0.72, 1.1, 0, 0.04, -0.2); put('drum', -5.9, -11.2, 0.62, 0.5, PI / 2, 0.7, 0.28); put('col', -10.4, -15.4, 0.8, 2.2, 0.03, 0.06, -0.3); put('drum', 4.9, -11.6, 0.5, 0.9, PI / 2, -0.5, 0.2); }

  { // пена вокруг пояса статуи и древка трезубца
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uN: g.scn.U.uN, uT: g.scn.U.uT, uFoam: g.scn.U.uFoam, uNight: g.scn.U.uNight }, vertexShader: 'varying vec2 vP;varying float vR;attribute float r;void main(){vP=position.xz;vR=r;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vP;varying float vR;uniform sampler2D uN;uniform float uT,uNight;uniform vec3 uFoam;void main(){float n=texture2D(uN,vP*.045+uT*.012).r,q=texture2D(uN,vP*.13-uT*.02).g;float a=smoothstep(.25,.75,(1.-vR)*1.25+(n-.5)*1.1+(q-.5)*.6-.12)*(1.-vR);if(a<.01)discard;gl_FragColor=vec4(pow(uFoam,vec3(2.2))*mix(.95,.45,uNight),a*.9);}' });
    for (const [x, z, r0, r1] of [[GUARD.x, GUARD.z, 4.5, 15], [GUARD.x + 9.6, GUARD.z + 1, 0.2, 4.5]]) { const N = 64, P = [], A = [], I = []; for (let k = 0; k <= N; k++) { const a = k / N * TAU; for (let j = 0; j < 5; j++) { const f = j / 4, r = r0 + (r1 - r0) * f; P.push(x + Math.cos(a) * r, 0.42 - 0.25 * f, z + Math.sin(a) * r * 0.8); A.push(f); if (k < N && j < 4) { const b = k * 5 + j; I.push(b, b + 1, b + 5, b + 1, b + 6, b + 5); } } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('r', new THREE.Float32BufferAttribute(A, 1)); q.setIndex(I); m.side = THREE.DoubleSide; const o = new THREE.Mesh(q, m); o.layers.set(1); o.renderOrder = 6; o.frustumCulled = false; G.add(o); } }

  // крутит тело вокруг центра так же, как трюки в игре
  const turn = (rig, an, hop, c) => { a3.set(0, c, 0).applyQuaternion(rig.quaternion); rig.quaternion.multiply(q0.setFromAxisAngle(Z3, an)); b3.set(0, c, 0).applyQuaternion(rig.quaternion); rig.position.add(a3).sub(b3); rig.position.y += hop; };
  const crew = [['oma', -2.02, -6.75, -0.30, 'perch'], ['tik', 0.37, -9.2, 2.0, 'talk1'], ['ray', 1.06, -6.75, -2.85, 'perch']], FIRE = [-0.48, -7.6];

  return {
    G, get on() { return on; }, get now() { return [SHOW[i][0], u]; },
    show(menu, spot) {
      const E = g.scn.env, H = g.life.hearth;
      if (menu && !on) { was = { tod: E.tod, kind: E.kind }; i = 0; u = 0; t = 0; } else if (menu) { i = 1; u = 0; }
      if (menu) { const h = new Date().getHours(), night = h >= 21 || h < 6; if (spot.world) { if (!on || !home) { E.setTime(night ? 20.6 : 17.35); E.set('clear', true); } E.speed = 24 / 3600; E.next = 1e9; } home = spot.world; E.yaw = 1; } // закат встаёт за плечом статуи
      else { E.yaw = 0; E.speed = 24 / 780; if (on && was) { if (E.next > 1e6) E.next = 140; E.setTime(was.tod); E.set(was.kind, true); } if (H) { H.force = false; H.G.position.set(H.x, H.y, H.z); H.G.rotation.set(0, 0, 0); } home = null; }
      (g.scn.U.rayK ||= { value: 1 }).value = menu ? (spot.world ? 0.45 : 0.25) : 1; on = menu; G.visible = menu;
    },
    // что герой делает сейчас: поза и вращение
    hero(dt, calm) { u += dt; const S = SHOW[i]; if (u > S[1]) { u = 0; i = (i + 1) % SHOW.length; if (calm && !CALM.includes(SHOW[i][0])) i = i < 4 ? 0 : 2; } const n = SHOW[i][0]; return n === 'back' || n === 'front' ? (u < 0.12 ? 'mCoil' : u < SHOW[i][1] * 0.8 ? 'mTuck' : 'mOpen') : n === 'hand' ? (u < 0.12 ? 'mCoil' : u > 3.95 ? 'mOpen' : 'mHand') : n; },
    spin(rigG) { const [n, T] = SHOW[i]; if (n === 'back' || n === 'front') { const k = clamp((u / T - 0.1) / 0.8, 0, 1); turn(rigG, (n === 'back' ? 1 : -1) * TAU * ss(0, 1, k), 1.2 * 4 * k * (1 - k), 0.86); } else if (n === 'hand') { const k = u < 3.4 ? ss(0.05, 0.5, u) : 1 + ss(3.4, 3.9, u); turn(rigG, -PI * k + (k === 1 ? 0.05 * Math.sin(u * 3.1) : 0), Math.min(0, -0.3 * Math.sin(k * PI) * (k < 1 ? 1 : -1)), 0.93); } },
    step(dt) {
      if (!on || !dt) return; t += dt; const W = g.world, n = g.scn.U.uNight.value, H = g.life.hearth;
      fires.forEach((o, k) => { const q = (0.55 + 0.45 * n) * (0.86 + 0.09 * Math.sin(t * 8.3) + 0.06 * Math.sin(t * 21 + k)); o.material.opacity = q; o.scale.setScalar(o.userData.s * (0.6 + 0.5 * q) * (1 + 0.05 * Math.sin(t * 13 + k * 2))); });
      for (const o of fires.eyes) o.material.opacity = n * (0.75 + 0.2 * Math.sin(t * 1.3));
      if (Math.random() < dt * 16) { a3.copy(fires.p).applyMatrix4(fires.S.matrixWorld); g.scn.spray(a3.x, a3.y, a3.z, Math.random() * 2 - 1, 3 + Math.random() * 4, Math.random() * 2 - 1, 0.16 + Math.random() * 0.12, 3.2, EMB, 1, -0.2, 0); }
      if ((splashT -= dt) < 0) { splashT = 2.6 + Math.random() * 3; a3.set(GUARD.x, 0, GUARD.z + 5).applyMatrix4(B.G.matrixWorld); for (let k = 0; k < 90; k++) { const a = Math.random() * TAU; g.scn.spray(a3.x + (Math.random() - 0.5) * 17, 0.3, a3.z + Math.random() * 2, Math.cos(a) * 1.5, 3 + Math.random() * 8, 1 + Math.random() * 2, 0.25 + Math.random() * 0.5, 1.6, FOAM, 0.8, 9, 0.35); } }
      if (H) { const [x, z] = FIRE; H.force = true; H.G.position.set(x, gh(x, z) - 0.02, ZW + z); H.G.rotation.y = PI / 6; H.G.rotation.x = Math.atan(gh(x, z - 1) - gh(x, z + 1)) * 0.5; }
      for (const [k, x, z, a, pose] of crew) { const p = W.npc[k]; if (!p || p.off) continue; p.G.visible = true; p.G.position.set(x, gh(x, z) - 0.03 + (pose === 'perch' ? 0.02 : 0), ZW + z); p.G.rotation.set(0, -a, 0); const talk = pose === 'talk1'; p.rig.update(dt, talk ? ['talk1', 'talk2', 'stand', 'shaka'][(t / 1.6 | 0) % 4] : pose, { deck: 0, wind: 0.22, turn: Math.sin(t * 0.5 + x) * 0.25 }); if (talk && Math.random() < dt * 4) p.rig.hit(0.4); }
    },
  };
}
void Y3; void POSES;
