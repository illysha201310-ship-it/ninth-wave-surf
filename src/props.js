// Природа из Blender: пальмы, скалы, кораллы. Одна расстановка, три уровня подробности, за кадром ничего не рисуется.
import * as THREE from '../vendor/three.module.js';
import { LIB, pbr } from './assets.js';
import { ISLES, pathAt } from './terrain.js';

const cs = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }, TAU = Math.PI * 2, D = new THREE.Object3D();
const FR = new THREE.Frustum(), PV = new THREE.Matrix4(), IW = new THREE.Matrix4(), CP = new THREE.Vector3(), SP = new THREE.Sphere(), WIND = 'float wy=max(position.y,0.);p.x+=sin(uT*.9+o.x*.13+o.z*.09)*wy*wy*.0035+sin(uT*2.3+position.z*1.7+o.x)*step(7.,position.y)*.06;p.y+=sin(uT*1.7+position.x*1.3+o.z)*step(7.,position.y)*.035;';

// kinds: [[{d: до какого расстояния, cap, parts: [[geo, mat, тень]]}]], items: {m, x, y, z, r, c, k}
function lodSet(W, kinds, keep = 46) {
  const items = [], L = kinds.map((lv) => lv.map((l) => { const im = new THREE.InstancedBufferAttribute(new Float32Array(l.cap * 16), 16), ic = new THREE.InstancedBufferAttribute(new Float32Array(l.cap * 3).fill(1), 3); im.setUsage(THREE.DynamicDrawUsage); ic.setUsage(THREE.DynamicDrawUsage); return { ...l, n: 0, im, ic, ms: l.parts.map(([g, m, sh]) => { const q = new THREE.InstancedMesh(g, m, 1); q.instanceMatrix = im; q.instanceColor = ic; q.count = 0; q.frustumCulled = false; q.layers.set(l.layer ?? 2); q.userData.sh = !!sh; q.receiveShadow = !!sh; W.add(q); return q; }) }; }));
  return {
    items, L, add(k, x, y, z, r, c = [1, 1, 1], m = null) { if (!m) D.updateMatrix(); items.push({ m: (m || D.matrix).clone(), x, y, z, r, c, k }); },
    shadows(on) { for (const lv of L) for (const l of lv) for (const q of l.ms) q.castShadow = on && q.userData.sh; },
    step(cam) { // камера в мировой системе группы W
      cam.updateMatrixWorld(); W.updateMatrixWorld(); PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(W.matrixWorld); FR.setFromProjectionMatrix(PV); CP.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(IW.copy(W.matrixWorld).invert()); const zoom = Math.min(2.4, 0.9 / Math.tan(cam.fov * 0.00873)) || 1;
      for (const lv of L) for (const l of lv) l.n = 0;
      for (const o of items) { const d = Math.hypot(o.x - CP.x, o.y - CP.y, o.z - CP.z); if (d > keep) { SP.center.set(o.x, o.y, o.z); SP.radius = o.r + 1; if (!FR.intersectsSphere(SP)) continue; } const lv = L[o.k], e = d / zoom; let i = 0; while (i < lv.length - 1 && (e > lv[i].d || lv[i].n >= lv[i].cap)) i++; const l = lv[i]; if (e > l.d || l.n >= l.cap) continue; l.im.array.set(o.m.elements, l.n * 16); l.ic.array.set(o.c, l.n * 3); l.n++; }
      for (const lv of L) for (const l of lv) { for (const q of l.ms) { q.count = l.n; q.visible = l.n > 0; } if (l.n) { l.im.clearUpdateRanges(); l.im.addUpdateRange(0, l.n * 16); l.im.needsUpdate = true; l.ic.clearUpdateRanges(); l.ic.addUpdateRange(0, l.n * 3); l.ic.needsUpdate = true; } }
    },
  };
}

export function createPalms(W, farG, farM) {
  const P = LIB.palm, leaf = pbr(P.palm0_leaf.material, { move: WIND, thin: 0.5, rough: 0.55 }), bark = pbr(P.palm0_trunk.material, { move: WIND, rough: 0.95 });
  return lodSet(W, [[{ d: 30, cap: 40, parts: [[P.palm0_leaf.geometry, leaf, 1], [P.palm0_trunk.geometry, bark, 1]] }, { d: 210, cap: 420, parts: [[P.palm1_leaf.geometry, leaf], [P.palm1_trunk.geometry, bark]] }, { d: 2600, cap: 900, parts: [[farG, farM]] }]]);
}

export function createRocks(W, T) {
  const at = T.at, R = LIB.rock_moss_set_01, C = LIB.coast_land_rocks_03, K = LIB.namaqualand_cliff_02, paint = 'float rn=texture2D(uN,vWP.xz*.05+vWP.y*.03).r;diffuseColor.rgb*=.80+.40*rn;', M = pbr(R.rock_moss_set_01_rock01_L0.material, { wet: 1, paint }), M2 = pbr(C.coast_land_rocks_03_L0.material, { wet: 1, paint }), M3 = pbr(K.drone_rock_02_LOD0_L0.material, { wet: 1, paint });
  M.color.setRGB(1.75, 1.68, 1.55); M2.color.setRGB(1.9, 1.8, 1.65); M3.color.setRGB(2.5, 2.35, 2.1);
  const kinds = [1, 2, 3, 4, 5, 6].map((i) => [0, 1].map((l) => ({ layer: 0, d: l ? 420 : 26, cap: l ? 130 : 34, parts: [[R[`rock_moss_set_01_rock0${i}_L${l}`].geometry, M, !l]] })));
  kinds.push([{ layer: 0, d: 34, cap: 5, parts: [[C.coast_land_rocks_03_L0.geometry, M2, 1]] }, { layer: 0, d: 600, cap: 90, parts: [[C.coast_land_rocks_03_L1.geometry, M2]] }], [{ layer: 0, d: 60, cap: 5, parts: [[K.drone_rock_02_LOD0_L0.geometry, M3, 1]] }, { layer: 0, d: 1500, cap: 120, parts: [[K.drone_rock_02_LOD0_L1.geometry, M3]] }]);
  const S = lodSet(W, kinds, 40), dir = (x, z) => Math.atan2(at(x + 2, z) - at(x - 2, z), at(x, z + 2) - at(x, z - 2)); // куда растёт склон
  const boulder = (i, x, z, s, sink = 0.28) => { const y = Math.min(at(x, z), at(x + s, z) + 0.1, at(x - s, z) + 0.1, at(x, z + s) + 0.1, at(x, z - s) + 0.1), k = (cs(i, 51) * 6) | 0, q = 0.82 + 0.3 * cs(i, 52); D.position.set(x, y + s * (0.42 - sink), z); D.rotation.set((cs(i, 53) - 0.5) * 0.5, cs(i, 54) * TAU, (cs(i, 55) - 0.5) * 0.5); D.scale.set(s, s * (0.8 + 0.5 * cs(i, 56)), s); S.add(k, x, y, z, s * 2, [q, q, q]); };
  ISLES.forEach((I, q) => {
    const home = I.kind === 'home', soft = I.kind === 'spit' || I.kind === 'atoll', nB = soft ? 8 : 34, nF = soft ? 2 : 11, nC = soft ? 0 : home ? 16 : 14; let b = 0, f = 0, c = 0;
    for (let i = 0; i < 9000 && (b < nB || f < nF || c < nC); i++) {
      const j = i + q * 9000, u = I.x + (cs(j, 41) * 2 - 1) * I.r * 1.5, v = I.z + (cs(j, 42) * 2 - 1) * I.r * 1.5, y = at(u, v); if (y < -3.2 || y > 26) continue; const sl = T.slope(u, v); if (home && Math.abs(u) < 66 && v < -128) continue;
      if (c < nC && y > 1.5 && y < 22 && sl > 0.62 && sl < 2.4 && S.items.every((o) => o.k !== 7 || Math.hypot(o.x - u, o.z - v) > 24)) { const s = 1.0 + 1.5 * cs(j, 43), g = dir(u, v); D.position.set(u, y - 1.8 * s, v); D.rotation.set(0, g + (cs(j, 44) - 0.5) * 0.4, 0); D.scale.set(s, s * (0.9 + 0.7 * cs(j, 45)), s); S.add(7, u, y + 2 * s, v, 11 * s, [0.98, 0.95, 0.90]); c++; for (let n = 0; n < 5; n++) { const a = cs(j + n, 46) * TAU, r = (6 + 5 * cs(j + n, 47)) * s; boulder(j + n * 17, u + Math.cos(a) * r, v + Math.sin(a) * r, 0.7 + 1.5 * cs(j + n, 48) ** 2); } }
      else if (f < nF && y > -0.9 && y < 0.7 && sl < 0.5) { const s = 0.8 + 0.8 * cs(j, 43); D.position.set(u, y - 0.25 * s, v); D.rotation.set(0, cs(j, 44) * TAU, 0); D.scale.set(s, s * (0.9 + 0.6 * cs(j, 45)), s); S.add(6, u, y, v, 6 * s); f++; }
      else if (b < nB && y > -2.6 && y < 1.4) { b++; const n = 2 + ((cs(j, 49) * 4) | 0); for (let m = 0; m < n; m++) { const a = cs(j + m, 46) * TAU, r = m ? 1.2 + 2.6 * cs(j + m, 47) : 0; boulder(j + m * 13, u + Math.cos(a) * r, v + Math.sin(a) * r, (m ? 0.35 : 0.9) + 0.9 * cs(j + m, 48)); } }
    }
  });
  // рамка бухты: гряды камней по краям пляжа
  for (const s of [-1, 1]) { for (let i = 0; i < 26; i++) { const x = s * (70 + 34 * cs(i, 61 + s)), z = -252 + 34 * cs(i, 63 + s); if (at(x, z) > -3 && at(x, z) < 3.5) boulder(700 + i * 3 + s, x, z, 0.6 + 2.0 * cs(i, 64 + s) ** 2); } for (let i = 0; i < 3; i++) { const x = s * (80 + i * 11), z = -244 + 7 * cs(i, 66 + s); D.position.set(x, at(x, z) - 0.3, z); D.rotation.set(0, cs(i, 67) * TAU, 0); D.scale.setScalar(1.1 + 0.5 * cs(i, 68)); S.add(6, x, at(x, z), z, 7); } }
  void pathAt; return S;
}

export const CORAL = ['stag', 'finger', 'brain', 'table', 'tube', 'fan'];
export function coralShapes() { const R = LIB.reef, m = CORAL.map((k) => pbr(R[k + '0'].material, { move: 'p*=.04+.96*smoothstep(2.0,4.6,distance(cameraPosition,(modelMatrix*vec4(o,1.)).xyz));' + (k === 'fan' ? 'p.xz+=vec2(sin(uT*1.1+o.x+position.y),cos(uT*.9+o.z))*position.y*position.y*.07;' : ''), rough: 0.82, env: 0.7, paint: 'float cn=texture2D(uN,(vWP.xz+vWP.y)*.35).r;diffuseColor.rgb*=.62+.70*cn;', glow: 'uPl*vec3(.02,.38,.85)*pow(texture2D(uN,vWP.xz*.35+uT*.01).g,6.)*.6' })); return [0, 1].flatMap((l) => CORAL.map((k, i) => [R[k + l].geometry, m[i]])); }
