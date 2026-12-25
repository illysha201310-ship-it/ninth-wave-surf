// Прицел (TargetingSystem). Нажал значок или клавишу и отпустил: сила сама выбирает лучшую цель. Держишь: целишься курсором, отпустил: применил.
// Точка на экране переводится в точку на воде: какая волна, где по длине, на какой высоте стены. Видно дальность, путь, участок и соперника под прицелом.
import * as THREE from '../vendor/three.module.js';
import { VF, VL, seaY, inBand, faceAt, backAt, frame, newFrame, bend } from './wave.js';
import { vOf, fOf } from './ride.js';
import { AB, EL } from './abilities.js';
import { ULT_T } from './charge.js';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt)), V3 = () => new THREE.Vector3(), O = V3(), D = V3(), A = V3(), B = V3(), C = V3(), P0 = V3(), TAP = 0.2;
const RC = { fire: 2, water: 1, bolt: 3, earth: 5 };

// лента, повёрнутая к камере: путь броска и черта дальности
export class Ribbon {
  constructor(scene, n, w, dash) { this.n = n; this.w = w; const g = new THREE.BufferGeometry(), uv = new Float32Array(n * 4), ix = []; for (let i = 0; i < n; i++) { uv.set([0, i / (n - 1), 1, i / (n - 1)], i * 4); if (i < n - 1) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix); this.u = { uT: { value: 0 }, uC: { value: new THREE.Color(1, 1, 1) }, uA: { value: 1 }, uD: { value: dash } }; this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, uniforms: this.u, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float uT,uA,uD;uniform vec3 uC;void main(){float x=abs(u.x*2.-1.),d=fract(u.y*uD-uT*(uD>20.?.0:2.2)),w=fract(u.y*.7-uT),k=uD<.5?smoothstep(0.,.22,w)*(1.-smoothstep(.3,.75,w))*smoothstep(0.,.15,1.-u.y):uD>20.?step(.45,d):smoothstep(.0,.05,d-x*.35)*(1.-smoothstep(.45,.5,d-x*.35)),e=1.-smoothstep(.75,1.,x);vec3 c=mix(uC*1.25,vec3(1.),(1.-smoothstep(.0,.45,x))*.8);gl_FragColor=vec4(c,e*k*uA*smoothstep(.02,.1,u.y));}' })); this.m.frustumCulled = false; this.m.renderOrder = 9; this.m.layers.set(1); this.m.visible = false; this.P = Array.from({ length: n }, V3); scene.add(this.m); }
  put(cam) { const q = this.m.geometry.attributes.position, P = this.P; for (let i = 0; i < this.n; i++) { D.subVectors(P[Math.min(i + 1, this.n - 1)], P[Math.max(i - 1, 0)]); C.subVectors(cam.position, P[i]); const L = C.length(); C.cross(D).normalize().multiplyScalar(this.w * (0.35 + L * 0.045)); q.setXYZ(i * 2, P[i].x - C.x, P[i].y - C.y, P[i].z - C.z); q.setXYZ(i * 2 + 1, P[i].x + C.x, P[i].y + C.y, P[i].z + C.z); } q.needsUpdate = true; this.m.visible = true; }
}

// разумная цель без прицела: и для быстрой кнопки, и для соперников
export function smart(R, who, ab, tg) {
  const w = who.w, V = who.V || 20, near = tg || pickFoe(R, who, ab.R || 70), T = 0.7; if (ab.kind === 'self') return { w, x: who.x, v: who.r.v, tg: near }; if (ab.kind === 'foe') return near ? { w: near.w, x: near.x, v: near.r.v, tg: near } : null; if (ab.auto) return { w, x: who.x, v: who.r.v, tg: near };
  const own = !near || (ab.name === 'Гейзер' && who.me && near.w !== w); if (own) return { w, x: who.x + Math.min(ab.R * 0.6, 20 + V * 1.1), v: clamp(who.r.v, vOf(0.2), vOf(0.75)), tg: null }; // целимся туда, где он будет, а не где он сейчас
  const lead = near.x + (near.vx ?? near.V) * (ab.kind === 'line' ? clamp((near.x - who.x) / 62, 0.4, 1.2) : 0.95) + 1; return { w: near.w, x: Math.min(lead, who.x + ab.R + 40), v: clamp(near.r.v, 0.06, 0.96), tg: near };
}
export function pickFoe(R, who, D0) { let b = null, s = 1e9; for (const q of R.all) { if (q === who || q.out || q.done || !q.w || (q.fx.steam > 0.05)) continue; const d = q.x - who.x, a = Math.abs(d); if (a > D0) continue; const k = a + (d < 0 ? 45 : 0) + (q.fx.inv > 0 ? 40 : 0) + (q.w !== who.w ? 8 : 0); if (k < s) { s = k; b = q; } } return b; }

export class Aimer {
  constructor(g) { this.g = g; this.nx = 0; this.ny = 0; this.on = null; this.F = newFrame(); this.lock = null; this.slow = 1; }
  get race() { return this.g.race; }
  init() { if (this.path) return; this.path = new Ribbon(this.g.scene, 40, 0.17, 8); this.rng = new Ribbon(this.g.scene, 56, 0.09, 26); this.ring = { ty: 6, a: 0, b: 0, c: 0, d: 5, k: 1, e: 0.5, s: 2, x: 0, v: 0.4, own: null, t: 0, life: 1e9, ring: true }; }
  meshes() { this.init(); return [this.path.m, this.rng.m]; }
  move(nx, ny) { this.nx = clamp(nx, -1, 1); this.ny = clamp(ny, -1, 1); this.seen = true; }
  // точка экрана → вода
  pick(nx, ny, o = {}) {
    const cam = this.g.cam, R = this.race; O.setFromMatrixPosition(cam.matrixWorld); D.set(nx, ny, 0.5).unproject(cam).sub(O).normalize(); let s = 2, p = 2, hit = -1; for (let i = 0; i < 70; i++) { A.copy(O).addScaledVector(D, s); if (A.y < seaY(A.x, A.z)) { hit = s; break; } p = s; s += 1.2 + s * 0.045; if (s > 260) break; } if (hit < 0) return null; for (let i = 0; i < 7; i++) { const m = (p + hit) / 2; A.copy(O).addScaledVector(D, m); if (A.y < seaY(A.x, A.z)) hit = m; else p = m; } A.copy(O).addScaledVector(D, hit);
    let w = null, best = 1e9; for (const q of R.waves) { const zl = inBand(q, A.x, A.z); if (zl !== null) { w = q; best = 0; break; } const d = Math.abs(A.z - q.Z - bend(q, A.x)); if (d < best) { best = d; w = q; } } if (!w) return null; const f = faceAt(w, A.x, A.z), b = f.ok ? null : backAt(w, A.x, A.z); o.w = w; o.x = A.x; o.v = clamp(f.ok ? f.v : b.ok ? b.v : 0.5, 0.02, 0.98); return o;
  }
  down(i, src) { // src: icon, key, mouse
    const R = this.race, P = R.me.pow; if (!R.on || !P || !R.go || R.over || this.on) return; const ab = P.ab(i), why = P.why(i); if (why || this.g.r.state === 'under') { R.el.no(why, i); return; } if (this.g.ui.press) this.g.ui.press(i, true); if (ab.kind === 'self' && !ab.ult) { this.fire(i, smart(R, R.me, ab)); if (this.g.ui.press) this.g.ui.press(i, false); return; } this.init(); this.on = { i, src, ab, t: 0, k: 0, pt: null, tg: null }; if (ab.kind === 'channel' || ab.ult) { this.on.T = (ab.ult ? ULT_T : ab.hold) * (R.arts && R.arts.includes('heph') ? 0.75 : 1); R.chg.start(R.me, i, this.on.T, null); }
  }
  up(i, src) { const a = this.on; if (!a || (i !== null && a.i !== i) || (src && a.src !== src)) return; const R = this.race, ab = a.ab; this.stop(); if (R.me.pow.why(a.i)) { R.el.no(R.me.pow.why(a.i), a.i); return; } const quick = a.t < TAP && a.src !== 'mouse', c = quick || !a.pt || (ab.kind === 'foe' && !a.tg) ? smart(R, R.me, ab, a.tg) : { w: a.pt.w, x: a.pt.x, v: a.pt.v, tg: a.tg }; if (!c) { this.g.ui.toast('Рядом никого'); this.g.audio.tone(150, 0.1, 0.1, 'square'); return; } c.k = ab.ult ? a.k : ab.kind === 'channel' ? Math.max(0.12, a.k) : 1; this.fire(a.i, c); }
  fire(i, c) { if (!c) return; this.race.el.use({ who: this.race.me, slot: i, k: 1, ...c }); }
  cancel() { if (!this.on) return false; this.stop(); this.g.audio.tone(240, 0.08, 0.08, 'sine'); return true; }
  stop(broken) { const a = this.on; this.on = null; if (this.race.me.ch && !broken) this.race.chg.end(this.race.me); if (this.path) { this.path.m.visible = this.rng.m.visible = false; this.drop(); } if (a && this.g.ui.press) this.g.ui.press(a.i, false); this.lock = null; }
  drop() { const q = this.rw; if (q) { q.pat = q.pat.filter((p) => p !== this.ring); this.rw = null; } }
  step(dt) { // dt настоящий, не замедленный
    const g = this.g, R = this.race, a = this.on; let sl = 1; if (a) { a.t += dt; const me = R.me, ab = a.ab; if (!R.on || R.over || g.r.state === 'under') { this.stop(); return; } if (a.T) { a.k = Math.min(1, a.k + dt / a.T * me.pow.aff()); if (me.ch) me.ch.k = a.k; if (a.t > a.T + 2.4) { this.up(a.i); return; } } if (a.t > TAP * 0.6 || a.src === 'mouse') { if (a.t < 1.8 && !ab.ult) sl = 0.5; this.look(a, me); } }
    this.slow = damp(this.slow, sl, 14, dt); g.tk9 = this.slow > 0.985 ? 1 : this.slow;
  }
  look(a, me) {
    const g = this.g, R = this.race, ab = a.ab, col = EL[ab.el].col, cam = g.cam; let tg = null, bd = ab.kind === 'foe' ? 0.34 : 0.11; for (const F of R.foes) { if (F.out || F.done || F.fx.steam > 0.05 || Math.abs(F.x - me.x) > (ab.R || 60) + 8) continue; B.copy(F.pos); B.y += 0.8; B.project(cam); if (B.z > 1) continue; const d = Math.hypot((B.x - this.nx) * cam.aspect * 0.6, B.y - this.ny); if (d < bd) { bd = d; tg = F; } } a.tg = tg; this.lock = tg;
    let p = ab.auto || ab.ult ? null : this.pick(this.nx, this.ny, a.pt || {}); if (!ab.auto && !ab.ult) { if (!p) p = { w: me.w, x: me.x + ab.R * 0.8, v: 0.45 }; p.x = clamp(p.x, me.x - 12, me.x + ab.R); if (tg && ab.kind !== 'foe') { const s = smart(R, me, ab, tg); p.w = s.w; p.x = s.x; p.v = s.v; } if (ab.kind === 'foe' && tg) { p.w = tg.w; p.x = tg.x + (tg.vx ?? tg.V) * 0.1; p.v = tg.r.v; } a.pt = p; }
    this.path.u.uC.value.set(col); this.rng.u.uC.value.set(col); this.path.u.uT.value = this.rng.u.uT.value = g.t; this.rng.u.uA.value = 0.55; const rg = this.ring; rg.s = RC[ab.el]; rg.k = 1;
    if (p) { frame(p.w, p.x, p.v, this.F); P0.copy(g.r.pos); P0.y += 1; const E = this.F.P, L = P0.distanceTo(E), h = ab.kind === 'line' ? 2 + L * 0.16 : ab.kind === 'foe' ? 1 : 0; for (let i = 0; i < 40; i++) { const k = i / 39, q = this.path.P[i]; q.lerpVectors(P0, E, k); if (h) q.y += 4 * h * k * (1 - k); else q.y = Math.max(q.y, seaY(q.x, q.z)) + 0.35; } this.path.u.uA.value = ab.kind === 'foe' && !tg ? 0.25 : 0.95; this.path.put(cam); if (this.rw !== p.w) { this.drop(); this.rw = p.w; p.w.pat.unshift(rg); } rg.x = p.x; rg.v = p.v; rg.d = Math.max(4, (ab.A || 4) * me.pow.mul(a.i)); rg.life = 1e9; rg.t = ab.kind === 'channel' ? a.k * 1e9 : ((g.t * 0.9) % 1) * 1e9; }
    else { this.path.m.visible = false; if (this.rw !== me.w) { this.drop(); this.rw = me.w; me.w.pat.unshift(rg); } rg.x = me.x; rg.v = clamp(me.r.v, 0, 1); rg.d = 26 + 24 * a.k; rg.t = a.k * 1e9; rg.k = ab.ult ? 0.4 : 0.8; }
    // черта дальности поперёк трёх направлений
    if (p) { const x = me.x + ab.R, zc = R.zc + bend(R.waves[0], x), G = R.T.gap * Math.max(1.5, R.waves.length / 2); for (let i = 0; i < 56; i++) { const q = this.rng.P[i], z = zc - G + 2 * G * i / 55; q.set(x, seaY(x, z) + 0.4, z); } this.rng.put(cam); } else this.rng.m.visible = false;
  }
}
void AB; void VF; void VL; void fOf;
