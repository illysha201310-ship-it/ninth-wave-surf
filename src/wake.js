// Водный почерк: след, по которому серфера узнают. Вода поднимается за доской только когда он едет хорошо: дуга, нырок, полёт, поток.
// Прямо и медленно едешь: следа нет, обзор чистый. Почерк выбирается в «Герое», новые открывает катание.
import * as THREE from '../vendor/three.module.js';
import { lin } from './env.js';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt)), V3 = () => new THREE.Vector3(), S9 = 4, N9 = 72, LIFE = 1.15, RN = 14;
export const HAND = [
  { id: 'ring', name: 'Кольца', txt: 'дуга выпускает водяные кольца', c: [1, 0.86, 0.5], need: null },
  { id: 'flow', name: 'Потоки', txt: 'две длинные ленты с кантов', c: [0.55, 0.95, 1], need: ['carve', 40, 'чистых дуг'] },
  { id: 'helix', name: 'Спираль', txt: 'три нити вьются вокруг доски', c: [0.86, 0.62, 1], need: ['spin', 25, 'чистых посадок с вращением'] },
  { id: 'wing', name: 'Крылья', txt: 'в полёте раскрываются два водяных крыла', c: [0.7, 1, 0.8], need: ['air', 90, 'секунд в воздухе'] },
  { id: 'none', name: 'Без следа', txt: 'только брызги', c: [1, 1, 1], need: null },
];
export class Wake {
  constructor(g, save, keep) { this.g = g; this.d = save.hand ||= { id: 'ring', carve: 0, spin: 0, air: 0 }; this.keep = keep; this.k = 0; this.ac = 0; this.rT = 0; this.P = Array.from({ length: S9 }, () => []); this.X = V3(); this.Y = V3(); this.Z = V3(); this.C = V3(); this.Q = new THREE.Quaternion(); this.arc = { s: 0, a: 0, ok: true }; }
  open(h) { return !h.need || this.d[h.need[0]] >= h.need[1]; }
  get cur() { return HAND.find((h) => h.id === this.d.id) || HAND[0]; }
  add(k, n) { const was = HAND.filter((h) => this.open(h)).length; this.d[k] += n; const now = HAND.filter((h) => this.open(h)); if (now.length > was) { const h = now.find((q) => q.need && q.need[0] === k); if (h) { this.d.id = h.id; this.g.ui.toast(`Новый водный почерк: ${h.name}`); } this.keep(); } }
  init() {
    const g = this.g, U = g.scn.U, n = S9 * N9 * 2, q = (this.geo = new THREE.BufferGeometry()), ix = []; for (const [k, s] of [['position', 3], ['side', 3], ['A', 3]]) q.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s).setUsage(THREE.DynamicDrawUsage)); for (let s = 0; s < S9; s++) for (let i = 0; i < N9 - 1; i++) { const a = (s * N9 + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } q.setIndex(ix);
    const uni = (this.u = { uN: U.uN, uT: { value: 0 }, uC: { value: V3() }, uK: { value: 1 } }), base = { transparent: true, depthWrite: false, side: THREE.DoubleSide };
    this.m = new THREE.Mesh(q, new THREE.ShaderMaterial({ ...base, uniforms: uni, vertexShader: 'attribute vec3 side,A;varying vec3 vA;void main(){vA=A;vec3 c=cameraPosition-position;vec3 s=side*A.y;gl_Position=projectionMatrix*viewMatrix*vec4(position+s,1.);}',
      fragmentShader: `varying vec3 vA;uniform sampler2D uN;uniform vec3 uC;uniform float uT;float ss(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
      // рисунок привязан к воде (к моменту рождения), поэтому нити стоят на месте, а не бегут за доской
      void main(){float e=vA.x,t=vA.z;if(t>=1.||t<0.)discard;float b=uT-t*1.15,y=abs(e*2.-1.);float n=texture2D(uN,vec2(b*.55,e*.35+b*.11)).r,m=texture2D(uN,vec2(b*1.5+.3,e*.8)).g,q=n*.6+m*.4;float cut=mix(.30,.74,t)+.30*y*y;float st=ss(cut,cut+.13,q);float veil=(1.-y*y)*.16*(1.-t);float a=(st*.85*(1.-.55*y)+veil)*ss(0.,.10,t)*pow(1.-t,1.25);if(a<.012)discard;vec3 c=mix(uC*uC*1.15,mix(uC,vec3(1.),.65),st*(1.-t*.7)*(.45+.55*m));gl_FragColor=${lin('c', 'a')};}` })); this.m.frustumCulled = false; this.m.renderOrder = 5; g.scene.add(this.m);
    const rg = new THREE.RingGeometry(0.80, 1, 56, 1); this.R = Array.from({ length: RN }, () => { const m = new THREE.Mesh(rg, new THREE.ShaderMaterial({ ...base, uniforms: { uN: U.uN, uC: uni.uC, t: { value: 1 }, k: { value: 1 } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;uniform sampler2D uN;uniform vec3 uC;uniform float t,k;void main(){float r=(length(p.xy)-.8)/.2,a=atan(p.y,p.x);float n=texture2D(uN,vec2(a*.318+k,r*.25+k)).r*.6+texture2D(uN,vec2(a*.955+k,r*.5)).g*.4,y=abs(r*2.-1.);float cut=mix(.28,.72,t)+.3*y*y;float q=smoothstep(cut,cut+.13,n);float al=(q*.9+.12*(1.-y*y))*(1.-t)*smoothstep(0.,.08,t);if(al<.012)discard;vec3 c=mix(uC*uC*1.15,mix(uC,vec3(1.),.65),q*(1.-t));gl_FragColor=${lin('c', 'al')};}` })); m.frustumCulled = false; m.visible = false; m.renderOrder = 5; m.v9 = V3(); g.scene.add(m); return m; }); this.ri = 0;
  }
  // в свободном море колец нет: за доской они складываются в воронку и спорят с волной
  ring(P, X, size, k = 1) { if (this.g.spot && this.g.spot.isle) return; const m = this.R[this.ri++ % RN]; m.visible = true; m.t9 = 0; m.T9 = 0.75; m.s9 = size; m.position.copy(P); m.quaternion.setFromUnitVectors(this.C.set(0, 0, 1), X); m.material.uniforms.k.value = this.ri * 0.37; m.a9 = k; }
  // крылья растут от доски: длинное перо впереди, короткое позади, взмах идёт от корня к кончику
  wings(k, B, X, Y, Z, t) {
    for (let i = 0; i < S9; i++) { const L = this.P[i], z = i & 1 ? 1 : -1, back = i > 1, span = (back ? 1.7 : 2.7) * k; while (L.length < N9) L.push({ p: V3(), v: V3(), s: V3(), t: 0, w: 0 });
      for (let j = 0; j < N9; j++) { const o = L[j], u = j / (N9 - 1), fl = 0.28 * Math.sin(t * 7 - u * 1.6) * u * u; o.t = 0.1 + 0.62 * u; o.w = (back ? 0.42 : 0.5) * k * Math.pow(1 - u * 0.92, 0.7); o.v.set(0, 0, 0); o.p.copy(B).addScaledVector(Z, z * (0.32 + span * Math.sin(u * 1.35))).addScaledVector(Y, 0.35 + span * (0.62 * Math.sin(u * 2.1) * (back ? 0.5 : 1) + fl)).addScaledVector(X, (back ? -0.55 : 0) - span * 0.42 * u * u); o.s.copy(X).addScaledVector(Y, 0.35).normalize(); } }
  }
  // чистая посадка: кольцо по воде
  land(q) { if (!this.m || this.d.id === 'none') return; const g = this.g; this.ring(g.r.pos, g.F.N, 1.6 + q * 2.4); if (q > 0.8) this.ring(g.r.pos, g.F.N, 1); this.k = Math.max(this.k, q); }
  step(dt) {
    const g = this.g, r = g.r, R = g.race, h = this.cur, on = g.ride && g.mode !== 'menu' && !g.fp && (r.state === 'water' || r.state === 'air'); if (!this.m) { if (!on) return; this.init(); } if (!(dt > 0)) return;
    const air = r.state === 'air', cr = air ? 0 : Math.abs(r.edge || 0) * r.V / (g.base || 20); this.count(dt, air, cr); const want = !on || h.id === 'none' ? 0 : clamp((air ? (h.id === 'wing' ? 1 : 0.55) * clamp((r.air.t || 0) * 3, 0, 1) : clamp((cr - 0.42) * 1.5, 0, 0.9) + 0.7 * clamp((r.dv || 0) - 0.35, 0, 1)) + (R.zone?.on ? 0.55 : 0), 0, 1); this.k = damp(this.k, want, want > this.k ? 7 : 3.2, dt); const k = this.k, cz = g.w ? g.w.c : 0;
    this.u.uT.value = g.t; this.u.uC.value.set(...h.c); for (const L of this.P) { for (const p of L) { p.t += dt; p.p.addScaledVector(p.v, dt); p.p.z += cz * dt; p.v.multiplyScalar(Math.exp(-1.8 * dt)); } while (L.length && L[L.length - 1].t > LIFE) L.pop(); }
    if (on) { const q = this.Q.copy(g.boardG.quaternion), X = this.X.set(1, 0, 0).applyQuaternion(q), Y = this.Y.set(0, 1, 0).applyQuaternion(q), Z = this.Z.set(0, 0, 1).applyQuaternion(q), B = g.boardG.position, t = g.t, id = h.id;
      this.ac += r.V * dt; this.dist = ((this.dist || 0) + r.V * dt) % 6613.9; if (this.ac > 0.42) { this.ac = 0; const put = (i, a, b, c, va, vb, w, sx) => { const L = this.P[i], o = L.length >= N9 ? L.pop() : { p: V3(), v: V3(), s: V3() }; o.t = 0; o.w = w; o.p.copy(B).addScaledVector(X, a).addScaledVector(Y, b).addScaledVector(Z, c); o.v.set(0, 0, 0).addScaledVector(Z, va).addScaledVector(Y, vb).addScaledVector(X, r.V * 0.06); o.s.copy(sx === 1 ? Y : sx === 2 ? this.C.copy(Z).multiplyScalar(c).addScaledVector(Y, b - 0.55).normalize() : Z); L.unshift(o); };
        if (id === 'helix') for (let i = 0; i < 3; i++) { const a = this.dist * 0.95 + i * 2.094, q9 = 0.55 + 0.35 * k; put(i, -0.5, 0.55 + Math.sin(a) * q9, Math.cos(a) * q9, Math.cos(a) * 1.1 * k, Math.sin(a) * 1.1 * k, 0.17 * k, 0); }
        else if (id === 'flow') for (const s of [0, 1]) { const z = s ? 1 : -1; put(s, -0.55, 0.14, z * 0.3, z * (0.5 + 1.2 * k), 0.4 * k, (0.12 + 0.3 * k) * k, 0); if (k > 0.55) put(s + 2, -0.7, 0.3 + 0.2 * k, z * 0.16, z * 0.3, 1.2 * k, 0.10 * k, 1); }
        else if (id === 'wing') { if (!air) for (const s of [0, 1]) { const z = s ? 1 : -1; put(s, -0.2, 0.2, z * 0.4, z * 1.6 * k, 0.8 * k, 0.2 * k, 1); } } }
      if (id === 'wing' && air) this.wings(k, B, X, Y, Z, t);
      if (id === 'ring' && k > 0.3 && !g.w?.road) { this.rT -= dt * r.V / (3.1 - 1.2 * k); if (this.rT < 0) { this.rT = 1; this.ring(this.C.copy(B).addScaledVector(Y, 0.5).addScaledVector(X, -0.4).clone(), X, 0.55 + 0.75 * k, k); } } }
    const G = this.geo.attributes, p = G.position.array, s = G.side.array, a = G.A.array; let any = false; for (let i = 0; i < S9; i++) { const L = this.P[i]; for (let j = 0; j < N9; j++) { const o = L[Math.min(j, L.length - 1)], n = (i * N9 + j) * 2; for (let e = 0; e < 2; e++) { const q = (n + e) * 3, z = e ? 1 : -1; if (!o) { a[q + 2] = 1; continue; } any = true; p[q] = o.p.x; p[q + 1] = o.p.y; p[q + 2] = o.p.z; s[q] = o.s.x * z; s[q + 1] = o.s.y * z; s[q + 2] = o.s.z * z; a[q] = e; a[q + 1] = o.w * (0.6 + 1.3 * o.t); a[q + 2] = j >= L.length || o.w < 0.012 ? 1 : o.t / LIFE; } } } this.m.visible = any; if (any) for (const n in G) G[n].needsUpdate = true;
    for (const m of this.R) if (m.visible) { m.t9 += dt; const t = m.t9 / m.T9; if (t >= 1) { m.visible = false; continue; } m.position.z += cz * dt; m.scale.setScalar(m.s9 * (0.6 + 1.5 * Math.sqrt(t))); m.material.uniforms.t.value = t; }
  }
  // чистая дуга: канта хватило от начала до конца, без рывка в другую сторону
  count(dt, air, cr) { const A = this.arc, r = this.g.r; if (air) { this.d.air += dt; if (this.d.air >= 90 && !this.wingTold) { this.wingTold = 1; this.d.air -= 0.01; this.add('air', 0.01); } return; } const s = cr > 0.4 ? Math.sign(r.edge) : 0; if (s && s === A.s) { A.a += Math.abs(r.thv || 0) * dt; A.t += dt; if (Math.abs(r.thv) > 2) A.hard = (A.hard || 0) + dt; } else { if (A.s && A.a > 0.9 && A.t > 0.35) { const q = clamp(1 - (A.hard || 0) / A.t, 0, 1); if (q > 0.5) { this.add('carve', 1); if (this.g.race.on) this.g.arc9(q, A.a); else if (this.g.open) this.g.world.arc(); } } A.s = s; A.a = 0; A.t = 0; A.hard = 0; } }
}
