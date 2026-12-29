// Земля вблизи: трава вокруг игрока, листья кустов, ракушки и плавник на песке. Тропы и тени живут в terrain.js и env.js
import * as THREE from '../vendor/three.module.js';
import { ell, cone, sculpt, mir } from './sculpt.js';
import { GLSL_HM } from './wave.js';
import { GLSL_PATH, pathAt } from './terrain.js';
import { natMat } from './nature.js';
import { GLSL_MO, GLSL_WILT } from './moist.js';

const TAU = Math.PI * 2, rn = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const build = () => { const P = [], N = [], C = [], I = []; return { P, N, C, I, v(p, n, c) { P.push(...p); N.push(...n); C.push(...c); return P.length / 3 - 1; }, t(...q) { I.push(...q); }, geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; } }; };
const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((q) => q / l); }, add = (a, b, k = 1) => a.map((q, i) => q + b[i] * k), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// куст: тёмная сердцевина и шесть десятков листьев со сгибом по жилке
export function shrubG(seed = 1, leaves = 62, flowers = 0) {
  const b = build(), core = new THREE.IcosahedronGeometry(1, 1), q = core.attributes.position; for (let i = 0; i < q.count; i++) { const n = norm([q.getX(i), q.getY(i), q.getZ(i)]), y = Math.max(-0.2, n[1]); b.v([n[0] * 0.66, y * 0.56 + 0.05, n[2] * 0.66], n, [0.030 + 0.02 * n[1], 0.085 + 0.05 * n[1], 0.022]); if (i % 3 === 2) b.t(i - 2, i - 1, i); }
  for (let i = 0; i < leaves; i++) {
    const y = 0.02 + 0.98 * ((i + 0.5) / leaves), a = i * 2.39996 + seed, r = Math.sqrt(1 - y * y), d = [Math.cos(a) * r, y, Math.sin(a) * r], tw = (rn(i, seed) - 0.5) * 1.5, side = norm(cross(d, [0.01, 1, 0.02])), out = norm(add(add(d, side, tw), [0, 1, 0], 0.22 - 0.5 * (1 - y))), L = 0.40 + 0.24 * rn(i, seed + 3), w = L * (0.27 + 0.08 * rn(i, seed + 5));
    const s = norm(cross(out, d)), n = norm(cross(s, out)), p0 = d.map((v, k) => v * [0.62, 0.55, 0.62][k] + (k === 1 ? 0.06 : 0)), pm = add(add(p0, out, L * 0.52), n, 0.02), pt = add(add(p0, out, L), [0, -1, 0], L * 0.22), k = 0.72 + 0.5 * rn(i, seed + 7), base = [0.052 * k, 0.17 * k, 0.040 * k], tip = [0.17 * k, 0.40 * k, 0.085 * k], nn = (t) => norm(add(add(d, n, 0.6), s, t));
    const A = b.v(p0, nn(0), base), M = b.v(add(pm, n, -0.05), nn(0), tip.map((v) => v * 0.85)), LL = b.v(add(pm, s, w), nn(0.7), tip), RR = b.v(add(pm, s, -w), nn(-0.7), tip.map((v) => v * 0.9)), T = b.v(pt, nn(0), tip.map((v) => v * 1.25)); b.t(A, LL, M, A, M, RR, LL, T, M, M, T, RR);
  }
  for (let i = 0; i < flowers; i++) { const y = 0.35 + 0.6 * rn(i, seed + 11), a = rn(i, seed + 12) * TAU, r = Math.sqrt(1 - y * y), d = [Math.cos(a) * r, y, Math.sin(a) * r], c0 = [d[0] * 1.0, d[1] * 0.92 + 0.08, d[2] * 1.0], s = norm(cross(d, [0, 1, 0.01])), u = cross(d, s), col = [[0.90, 0.10, 0.16], [0.95, 0.42, 0.10], [0.92, 0.85, 0.75]][Math.floor(seed) % 3], c = b.v(add(c0, d, -0.03), d, [0.9, 0.62, 0.10]); for (let k = 0; k < 5; k++) { const at = (q, R, h) => add(add(add(c0, s, Math.cos(q) * R), u, Math.sin(q) * R), d, h), q = k / 5 * TAU, e = b.v(at(q - 0.42, 0.085, 0.03), d, col), f = b.v(at(q, 0.13, 0.055), d, col.map((v) => Math.min(1, v * 1.25))), g = b.v(at(q + 0.42, 0.085, 0.03), d, col); b.t(c, e, f, c, f, g); } }
  return b.geo();
}
// папоротник-розетка: длинные листья дугой из одной точки
export function fernG(seed = 2, n = 15) {
  const b = build(); for (let i = 0; i < n; i++) { const a = i / n * TAU + rn(i, seed) * 0.5, L = 0.95 + 0.5 * rn(i, seed + 1), H = 0.75 + 0.5 * rn(i, seed + 2), W = 0.13 + 0.05 * rn(i, seed + 3), k = 0.75 + 0.45 * rn(i, seed + 4), dx = Math.cos(a), dz = Math.sin(a); let prev = null; for (let j = 0; j <= 5; j++) { const t = j / 5, x = L * t, y = 0.02 + H * Math.sin(t * 2.35) * 0.9 - 0.12 * t, w = W * Math.sin(Math.min(1, t * 0.92 + 0.10) * Math.PI) ** 0.7 + 0.004, c = [0.045 + 0.13 * t, 0.16 + 0.26 * t, 0.035 + 0.05 * t].map((v) => v * k), up = 0.75 + 0.25 * t, p = (s, h) => [dx * x - dz * s * w, y + h, dz * x + dx * s * w], q = [b.v(p(1, w * 0.35), norm([-dz * 0.55 + dx * 0.2, up, dx * 0.55 + dz * 0.2]), c.map((v) => v * 1.12)), b.v(p(0, 0), norm([dx * 0.2, 1, dz * 0.2]), c.map((v) => v * 0.8)), b.v(p(-1, w * 0.35), norm([dz * 0.55 + dx * 0.2, up, -dx * 0.55 + dz * 0.2]), c)]; if (prev) b.t(prev[0], q[0], prev[1], prev[1], q[0], q[1], prev[1], q[1], prev[2], prev[2], q[1], q[2]); prev = q; } }
  return b.geo();
}

export async function createLand(W, U, T, br) {
  // ---------- трава: 12000 пучков в квадрате 38 м, который едет за камерой. Место и рост считает видеокарта ----------
  const S = 38, NT = 12000, b = build(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.4, R = 0.05 + 0.24 * rn(i, 1), x = Math.cos(a) * R, z = Math.sin(a) * R, h = 0.7 + 0.5 * rn(i, 2), le = 0.16 + 0.30 * rn(i, 3), f = a + (rn(i, 4) - 0.5) * 1.8, dx = Math.cos(f), dz = Math.sin(f), w = 0.030 + 0.014 * rn(i, 5), n = norm([dx * 0.35, 1, dz * 0.35]), at = (t, s) => [x + dx * le * t * t - dz * s * w, h * t * (1 - 0.12 * t), z + dz * le * t * t + dx * s * w], c = [0, 0.5, 1].map((t) => [0.05 + 0.16 * t, 0.15 + 0.29 * t, 0.030 + 0.045 * t]); const A = b.v(at(0, 1), n, c[0]), B = b.v(at(0, -1), n, c[0]), D = b.v(at(0.55, 0.85), n, c[1]), E = b.v(at(0.55, -0.85), n, c[1]), F = b.v(at(1, 0), n, c[2]); b.t(A, B, D, D, B, E, D, E, F); }
  await br();
  const src = b.geo(), g = new THREE.InstancedBufferGeometry(); g.setIndex(src.index); for (const k of ['position', 'normal', 'color']) g.setAttribute(k, src.attributes[k]); g.instanceCount = NT;
  await br();
  const uG = { uGx: { value: 0 }, uGz: { value: 0 }, uMx: { value: 0 }, uMz: { value: 0 } };
  await br();
  const gm = natMat(U, { thin: 0.5, shade: 1, extra: uG, vpre: GLSL_HM + GLSL_PATH + GLSL_MO + 'varying float vF,vDr;', fpre: 'varying float vF,vDr;' + GLSL_WILT, move: `
      float gi=float(gl_InstanceID); vec2 r=fract(vec2(gi*.7548776662+.13,gi*.5698402910+.71)),c=vec2(uGx,uGz),q=mod(r*${S}.-c,${S}.)-${S / 2}.+c; float gd=length(q-c),y=hm(q);
      float n1=textureLod(uN,q*.027,0.).r,n2=textureLod(uN,q*.17,1.).r,grow=smoothstep(2.15,3.5,y+(n1-.5)*3.4+(n2-.5)*1.2)*smoothstep(.40,1.3,pth(q)+(n1-.5)*1.1)*(1.-smoothstep(${S * 0.32},${S * 0.49},gd)); vec2 sl=vec2(hm(q+vec2(1.5,0.))-hm(q-vec2(1.5,0.)),hm(q+vec2(0.,1.5))-hm(q-vec2(0.,1.5)))/3.; grow*=1.-smoothstep(.45,.8,length(sl));
      float h1=fract(gi*.618+.2),h2=fract(gi*.391+.6),ca=cos(h1*6.283),sa=sin(h1*6.283); float sc=grow*(.17+.26*h2*h2*h2)*(.75+.7*n2); p.xz=mat2(ca,sa,-sa,ca)*p.xz; float t=clamp(position.y,0.,1.2);
      vec4 m9=mo(q); vDr=m9.b; grow*=1.-step(.45,m9.a); sc*=(1.-.42*vDr); vF=step(.955,h2)*step(vDr,.4)*step(.6,t)*step(h1,.9)*(h1<.45?1.:2.);
      p=vec3(p.x*(sc*1.2+.02)*1.25,p.y*sc,p.z*(sc*1.2+.02)*1.25); float gust=textureLod(uN,q*.012+uT*vec2(.021,.013),0.).r; p.xz+=vec2(.8,.6)*t*t*sc*((gust-.38)*1.5+.10*sin(uT*3.1+q.x*1.7+q.y));
      vec2 pd=q+p.xz-vec2(uMx,uMz); float pl=length(pd),ps=1.-smoothstep(.25,.85,pl); p.xz+=pd/max(pl,.05)*ps*t*.30; p.y*=1.-.72*ps; p.y+=y+dot(sl,p.xz)-.02; p.xz+=q; if(grow<.06)p=vec3(0.,-99.,0.); vC*=.78+.5*n1+.16*h2; vC=mix(vC,vC*vec3(1.35,1.12,.70),smoothstep(.55,.72,n2)*.7);`,
    paint: 'k=wilt(k,vDr,fract(vP.x*3.7+vP.z*5.3)*.9);if(vF>1.5)k=vec3(1.,.93,.80);else if(vF>.5)k=vec3(1.,.55,.62);' });
  await br();
  const grass = new THREE.Mesh(g, gm); grass.frustumCulled = false; grass.layers.set(2); W.add(grass);

  // ---------- мелочь на песке ----------
  await br();
  const M = natMat(U, { shade: 1, paint: 'float ln=texture2D(uN,vP.xz*2.3+vP.y).r;k*=.78+.44*ln;' }), D = new THREE.Object3D(), put = (geo, n, place, col) => { const m = new THREE.InstancedMesh(geo, M, n); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); let k = 0; for (let i = 0; i < n * 12 && k < n; i++) { const q = place(i); if (!q) continue; const [x, z, s, tilt = 0.25] = q, y = T.at(x, z); D.position.set(x, y, z); D.rotation.set((rn(i, 21) - 0.5) * tilt, rn(i, 22) * TAU, (rn(i, 23) - 0.5) * tilt); D.scale.setScalar(s); D.updateMatrix(); m.setMatrixAt(k, D.matrix); m.instanceColor.setXYZ(k++, ...col(i)); } m.count = k; m.frustumCulled = false; m.layers.set(2); m.castShadow = true; W.add(m); return m; };
  await br();
  const beach = (i, z0, z1, s0, s1) => { const x = (rn(i, 1) * 2 - 1) * 78, z = z0 + (z1 - z0) * rn(i, 2), y = T.at(x, z); if (y < 0.15 || y > 2.9 || Math.abs(x) < 4.5 && z > -240 && z < -226) return null; return [x, z, s0 + (s1 - s0) * rn(i, 3)]; };
  await br();
  const props = [
    (await br(), 0) || put(sculpt([ell(0, 0.02, 0, 0.09, 0.05, 0.07)], '#b9b2a6', [], 0.02), 150, (i) => beach(i, -247, -214, 0.35, 1.5), (i) => { const q = 0.7 + 0.5 * rn(i, 5); return [q, q, q * (0.95 + 0.15 * rn(i, 6))]; }),
    (await br(), 0) || put(sculpt([{ f: (x, y, z) => { const a = Math.atan2(z, x + 0.05), r = Math.hypot(x + 0.05, z); return Math.max(Math.hypot(x, y * 1.7, z) - 0.075 - 0.0035 * Math.cos(a * 16) * Math.min(1, r * 14), -y - 0.004); }, k: 0.004, bb: [-0.09, -0.02, -0.09, 0.09, 0.06, 0.09] }], '#f4dcc6', [[(x, y, z) => Math.abs(Math.sin(Math.hypot(x + 0.05, z) * 90)) - 0.35, '#e2a489', 0.3]], 0.0075), 90, (i) => beach(i + 400, -249, -232, 0.55, 1.35), (i) => [[1, 1, 1], [1.05, 0.86, 0.80], [0.92, 0.95, 1.08]][i % 3]),
    (await br(), 0) || put(sculpt([0, 1, 2, 3, 4].map((k) => { const a = k / 5 * TAU; return cone(0, 0.02, 0, Math.cos(a) * 0.13, 0.008, Math.sin(a) * 0.13, 0.036, 0.013, 0.02); }), '#e8703a', [[(x, y, z) => 0.028 - y + 0.004 * Math.sin(x * 160) * Math.sin(z * 160), '#c9501f', 0.004]], 0.011), 16, (i) => beach(i + 900, -248, -240, 0.8, 1.4), () => [1, 1, 1]),
    (await br(), 0) || put(sculpt([ell(0, 0.10, 0, 0.13, 0.12, 0.115), ...mir(ell(0.105, 0.14, 0.03, 0.012, 0.014, 0.012, 0.01, { cut: 1 }))], '#6a452a', [[(x, y, z) => Math.sin(Math.atan2(z, y - 0.1) * 26) * 0.4 - 0.1, '#8a6038', 0.3]], 0.02), 16, (i) => { const q = beach(i + 1300, -236, -205, 0.85, 1.15); return q && [...q, 2.2]; }, (i) => { const q = 0.8 + 0.4 * rn(i, 9); return [q, q, q]; }),
    (await br(), 0) || put(sculpt([cone(-0.9, 0.09, 0, -0.1, 0.13, 0.12, 0.10, 0.085, 0.04), cone(-0.1, 0.13, 0.12, 0.85, 0.07, -0.05, 0.085, 0.045, 0.04), cone(0.1, 0.12, 0.10, 0.42, 0.34, 0.34, 0.045, 0.02, 0.04), cone(-0.5, 0.12, 0.05, -0.62, 0.22, -0.26, 0.04, 0.018, 0.04)], '#b7a58c', [[(x, y, z) => Math.sin(z * 90 + Math.sin(x * 9) * 2) * 0.5 - 0.15, '#8d7a62', 0.3]], 0.034), 13, (i) => { const q = beach(i + 1700, -245, -226, 0.7, 1.35); return q && Math.abs(q[0]) > 9 ? [...q, 0.08] : null; }, (i) => { const q = 0.85 + 0.3 * rn(i, 9); return [q, q, q]; }),
    (await br(), 0) || put((() => { const e = build(); let prev = null; for (let j = 0; j <= 4; j++) { const t = j / 4, w = 0.075 * Math.sin(Math.min(1, t * 0.9 + 0.08) * Math.PI) + 0.003, x = (t - 0.5) * 0.62, y = 0.012 + 0.05 * Math.sin(t * Math.PI), c = [0.36, 0.25, 0.08], q = [e.v([x, y + 0.015, w], [0, 1, 0.3], c), e.v([x, y, 0], [0, 1, 0], c.map((v) => v * 0.7)), e.v([x, y + 0.015, -w], [0, 1, -0.3], c)]; if (prev) e.t(prev[0], q[0], prev[1], prev[1], q[0], q[1], prev[1], q[1], prev[2], prev[2], q[1], q[2]); prev = q; } return e.geo(); })(), 220, (i) => { const x = (rn(i, 31) * 2 - 1) * 70, z = -238 + 78 * rn(i, 32), y = T.at(x, z); return y > 1.3 && y < 12 && pathAt(x, z) < 4.5 ? [x, z, 0.5 + 0.7 * rn(i, 33), 0.4] : null; }, (i) => [[1.1, 1, 0.8], [0.7, 0.62, 0.5], [0.75, 1.15, 0.6]][i % 3]),
  ];
  return {
    grass, props,
    update(cx, cz, X, Z, show) { grass.visible = show && T.at(cx, cz) > -4; for (const p of props) p.visible = show && Math.hypot(cx, cz + 215) < 150; if (!grass.visible) return; uG.uGx.value = cx; uG.uGz.value = cz; uG.uMx.value = X; uG.uMz.value = Z; },
  };
}
