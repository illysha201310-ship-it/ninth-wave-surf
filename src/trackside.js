// Берега трассы: скалы, арки, колоссы, руины, острова с пальмами, буи. Стоят в системе дороги, поэтому пролетают мимо, а не поперёк.
import * as THREE from '../vendor/three.module.js';
import { LIB, pbr } from './assets.js';
import { geo } from './deep.js';
import { bend, amb } from './wave.js';

// клык: камень, торчащий из волны. Настоящая скала, сжатая кверху и наклонённая; низ уходит под воду
let FANG = null;
export function makeFang(i, own) { // own: свой материал, чтобы камень мог раскалиться один
  FANG ||= [LIB.namaqualand_cliff_02.drone_rock_02_LOD0_L1, LIB.coast_land_rocks_03.coast_land_rocks_03_L1].map((s, k) => {
    const q = s.geometry.clone(), p = q.attributes.position, A = new Float32Array(p.count * 3); q.computeBoundingBox(); const b = q.boundingBox, z = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
    for (let j = 0; j < p.count; j++) { const y = (p.getY(j) - b.min.y) / z.y, t = (k ? 1.9 : 1.7) * (1.12 - 0.72 * y ** 0.8); A[j * 3] = (p.getX(j) - c.x) / z.x * 2 * t + y * y * 0.7; A[j * 3 + 1] = y * (k ? 3.9 : 4.6) - 0.9; A[j * 3 + 2] = (p.getZ(j) - c.z) / z.z * 2 * t; }
    q.setAttribute('position', new THREE.BufferAttribute(A, 3)); q.computeVertexNormals(); q.computeBoundingSphere(); const m = pbr(s.material, { wet: 1, paint: 'float rn=texture2D(uN,vWP.xz*.05+vWP.y*.03).r;diffuseColor.rgb*=.75+.5*rn;' }); m.color.setRGB(1.7, 1.6, 1.5); return [q, m];
  });
  const [q, m0] = FANG[i % 2]; let m = m0; if (own) { m = m0.clone(); m.onBeforeCompile = m0.onBeforeCompile; m.customProgramCacheKey = m0.customProgramCacheKey; } const M = new THREE.Mesh(q, m); M.rotation.y = i * 1.3; const G = new THREE.Group(); G.add(M); G.userData.mt = own ? m : null; return G;
}

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const noise = (x, y, z) => Math.sin(x * 1.7 + y * 2.3 + 1) * Math.sin(y * 1.9 - z * 2.1 + 2) * 0.5 + Math.sin(x * 4.1 - z * 3.7) * Math.sin(y * 4.7 + x * 2.2) * 0.25 + Math.sin(z * 9.1 + x * 7.7) * Math.sin(y * 8.3) * 0.12;
// чем уставлена трасса: вес, вид. pal: цвет камня
const KIT = {
  bay: { set: [['isle', 3], ['stack', 3], ['rock', 2], ['ruin', 1]], arch: 2, col: '#ffffff', big: 'colossus' }, glass: { set: [['stack', 4], ['rock', 3], ['ruin', 2]], arch: 3, col: '#e8f4ea', big: 'colossus' },
  ramps: { set: [['stack', 6], ['rock', 2]], arch: 4, col: '#f0b8a0', big: 'cyclops' }, neon: { set: [['stack', 3], ['ruin', 3], ['rock', 2]], arch: 3, col: '#9fb4e8', big: 'colossus' },
  cave: { set: [], arch: 0, col: '#aab4ff' }, lava: { set: [['stack', 5], ['rock', 3]], arch: 4, col: '#6e5458', big: 'cyclops' }, ash: { set: [['stack', 5], ['rock', 3], ['ruin', 1]], arch: 4, col: '#7a6a70', big: 'cyclops' }, ninth: { set: [['stack', 3], ['ruin', 2]], arch: 0, col: '#8d9ca0', big: 'colossus' },
};
export function createTrackside(g) {
  const paint = 'float rn=texture2D(uN,vWP.xz*.05+vWP.y*.03).r;diffuseColor.rgb*=.80+.40*rn;', C = LIB.coast_land_rocks_03, K = LIB.namaqualand_cliff_02, mk = (m) => pbr(m, { wet: 1, paint }), MC = mk(C.coast_land_rocks_03_L0.material), MK = mk(K.drone_rock_02_LOD0_L0.material), SM = g.deep.stoneM.clone(); SM.onBeforeCompile = g.deep.stoneM.onBeforeCompile; SM.customProgramCacheKey = g.deep.stoneM.customProgramCacheKey;
  const G = new THREE.Group(); g.scene.add(G); G.visible = false; let L = [], run = null; const P = LIB.palm, leaf = P.palm0_leaf, bark = P.palm0_trunk;
  const box = (q) => { q.computeBoundingBox(); return q.boundingBox; }, unit = (geom) => { const b = box(geom), s = b.getSize(V()); return 1 / Math.max(s.x, s.z); }, uC = unit(C.coast_land_rocks_03_L0.geometry), uK = unit(K.drone_rock_02_LOD0_L0.geometry);
  const mesh = (gm, m, p) => { const o = new THREE.Mesh(gm, m); o.castShadow = false; p.add(o); return o; };
  // арка: согнутый камень с корнями в воде
  const archG = (() => { const q = new THREE.TorusGeometry(1, 0.24, 40, 120, PI * 1.12), p = q.attributes.position, n = q.attributes.normal, uv = q.attributes.uv; q.rotateZ(-PI * 0.06); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), leg = Math.max(0, 0.5 - y), k = noise(x * 2.2, y * 2.2, z * 2.2) * 0.16 + noise(x * 6, y * 6, z * 6) * 0.05 + leg * leg * 0.34 + (y > 0.85 ? 0.05 : 0); p.setXYZ(i, x + n.getX(i) * k, y + n.getY(i) * k, z * (1.35 + leg * 0.5) + n.getZ(i) * k); uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 1.4); } q.computeVertexNormals(); return q; })();
  const make = { // каждый вид: размер в метрах, что собрать
    stack(R) { const o = new THREE.Group(), s = 34 + R() * 44, hi = 0.8 + R() * 0.7; o.userData.lod = [K.drone_rock_02_LOD0_L0.geometry, K.drone_rock_02_LOD0_L1.geometry]; const m = mesh(o.userData.lod[1], MK, o); m.scale.set(s * uK, s * uK * hi, s * uK); m.rotation.y = R() * 6.28; m.position.y = -s * 0.07; o.userData.r = s * 0.5; return o; },
    rock(R) { const o = new THREE.Group(), s = 16 + R() * 18; o.userData.lod = [C.coast_land_rocks_03_L0.geometry, C.coast_land_rocks_03_L1.geometry]; const m = mesh(o.userData.lod[1], MC, o); m.scale.setScalar(s * uC); m.rotation.y = R() * 6.28; m.position.y = -s * 0.03; o.userData.r = s * 0.5; return o; },
    isle(R) { const o = make.rock(R), r = o.userData.r; o.children[0].scale.multiplyScalar(1.3); for (let i = 0; i < 3; i++) { const a = R() * 6.28, d = r * 0.45 * R(), k = 1.5 + R() * 0.8, t = new THREE.Group(); mesh(leaf.geometry, g.trackLeaf ||= pbr(leaf.material, { thin: 0.5, rough: 0.55 }), t); mesh(bark.geometry, g.trackBark ||= pbr(bark.material, { rough: 0.95 }), t); t.position.set(Math.cos(a) * d, 1.2, Math.sin(a) * d); t.rotation.set((R() - 0.5) * 0.25, R() * 6.28, (R() - 0.5) * 0.25); t.scale.setScalar(k); o.add(t); } return o; },
    ruin(R) { const o = new THREE.Group(), k = 3.2 + R() * 2; for (let i = 0; i < 4; i++) { const n = R() < 0.6 ? 'col' : 'stump', m = mesh(geo(LIB.ruins[n]), SM, o); m.scale.setScalar(k); m.position.set((i - 1.5) * k * 1.9, -1.5 - R() * 3, (R() - 0.5) * 3); m.rotation.set((R() - 0.5) * 0.16, R() * 6, (R() - 0.5) * 0.16); } o.userData.r = k * 4; o.userData.dry = true; return o; },
    colossus() { const o = new THREE.Group(), m = mesh(geo(LIB.colossus.colossus), SM, o); m.scale.setScalar(46); m.position.y = -0.74 * 46; m.rotation.y = 0; o.userData.r = 20; o.userData.face = true; return o; },
    cyclops() { const q = LIB.cyclops; if (!q) return make.colossus(); const o = new THREE.Group(); for (const k in q) if (q[k].isMesh) { const m = mesh(geo(q[k]), SM, o); m.scale.setScalar(34); m.position.y = -20; } o.userData.r = 20; o.userData.face = true; return o; },
    arch() { const o = new THREE.Group(); mesh(archG, MK, o); return o; },
  };
  const foam = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uN: g.scn.U.uN, uT: g.scn.U.uT, uFoam: g.scn.U.uFoam, uNight: g.scn.U.uNight }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D uN;uniform float uT,uNight;uniform vec3 uFoam;void main(){float d=length(u),a=atan(u.y,u.x);float n=texture2D(uN,u*2.3+vec2(uT*.02)).g*.55+texture2D(uN,u*6.1-vec2(uT*.03,0.)).g*.35+texture2D(uN,vec2(a*.9,d*1.3-uT*.12)).g*.3;float w=smoothstep(1.,.52,d);float f=smoothstep(1.02-.52*w,1.22-.52*w,n)*smoothstep(1.,.8,d);gl_FragColor=vec4(uFoam*mix(.92,.45,uNight),f*.62);}' }), fg = new THREE.PlaneGeometry(2, 2); fg.rotateX(-PI / 2);
  return {
    // расставить берега под трассу: внешняя кромка справа, стена слева, арки над живым валом
    build(R0) {
      this.clear(); run = R0; const T = R0.T, th = KIT[T.def.theme] || KIT.bay; if (g.spot.cave || !th.set.length) return; G.visible = true; const c = new THREE.Color(th.col); MC.color.copy(c); MK.color.copy(c); SM.color.copy(c).multiplyScalar(0.9); let s = 11 + Math.round(T.len / 40); const R = () => ((s = (s * 16807) % 2147483647) / 2147483647), W = th.set.reduce((a, q) => a + q[1], 0), pick = () => { let k = R() * W; for (const [n, w] of th.set) if ((k -= w) < 0) return n; return th.set[0][0]; };
      const live = (lane, x) => R0.waves.some((w) => w.lane === lane && x > w.seg[0] - 60 && x < w.seg[1] + 60), put = (o, x, z, k = 1) => { o.userData.x = x; o.userData.z = z; o.userData.k = k; if (o.userData.r && !o.userData.dry) { const f = mesh(fg, foam, o); f.scale.setScalar(o.userData.r * 1.5); f.renderOrder = 1; f.layers.set(1); o.userData.foam = f; } G.add(o); L.push(o); return o; }, gap = T.gap;
      for (let x = 60; x < T.len + 500; x += 62 + R() * 60) { const o = make[pick()](R), r = o.userData.r, near = live(-2, x) ? gap * 2.6 : live(-1, x) ? gap * 1.55 : gap * 0.62; put(o, x, near + r * 0.8 + R() * 46); if (R() < 0.75) { const q = make[pick()](R), n2 = live(2, x) ? gap * 2.65 : live(1, x) ? gap * 1.6 : gap * 0.8; put(q, x + 30 * R(), -(n2 + q.userData.r * 0.9 + 8 + R() * 60)); } }
      for (let i = 0; i < th.arch; i++) { const x = T.len * (0.26 + 0.6 * (i + 0.3 * R()) / th.arch), w = R0.waves.filter((q) => x > q.seg[0] + 160 && x < q.seg[1] - 160).sort((a, b) => b.lane - a.lane)[i % 3]; if (!w) continue; const o = make.arch(), H = w.H0, r = Math.max(gap * 0.5, H * 2.3); o.rotation.y = PI / 2; o.children[0].scale.set(r, r * 0.95, r); o.userData.arch = true; put(o, x, -w.lane * gap - H * 0.3); }
      if (th.big) { for (const [x, z] of [[R0.goal + 90, gap * (R0.waves.length > 3 ? 2.6 : 1.15) + 30], [T.len * 0.42, -gap * (R0.waves.length > 3 ? 3.1 : 2.7) - 40]]) put(make[th.big](R), x, z); }
    },
    clear() { for (const o of L) G.remove(o); L = []; G.visible = false; run = null; },
    step() { if (!run) return; const x = g.r.pos.x, zc = run.zc, w0 = run.waves[0]; let q = null; for (const o of L) { const u = o.userData, d = u.x - x; o.visible = d > -130 && d < 1500; if (!o.visible) continue; o.position.set(u.x, 0, zc + u.z + bend(w0, u.x)); if (u.lod) { const n = Math.abs(d) < 110 ? 0 : 1; if (u.n !== n) { u.n = n; o.children[0].geometry = u.lod[n]; } } if (u.foam) u.foam.position.y = amb(u.x, o.position.z) + 0.35; if (u.face && !u.set) { u.set = true; o.rotation.y = u.z > 0 ? PI + 0.9 : -0.6; } } void q; },
  };
}
