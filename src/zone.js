// Поток. Его нельзя включить кнопкой: он приходит, когда несколько РАЗНЫХ верных действий идут подряд без ошибки.
// В потоке доска поворачивает острее, вода набирается быстрее, рывок возвращается после каждого верного ответа, замахи видны раньше,
// а на воде видна линия, по которой ты сейчас пройдёшь. Время не замедляется и управление не отнимается.
import * as THREE from '../vendor/three.module.js';
import { frame, newFrame } from './wave.js';
import { fOf } from './ride.js';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt)), V = new THREE.Vector3(), W = new THREE.Vector3(), N9 = 30;
export class Zone {
  constructor(g, race) {
    this.g = g; this.race = race; const U = g.scn.U; U.uFl ||= { value: new THREE.Vector4(0, 0, 0, 0) }; U.uFp ||= { value: new THREE.Vector2(0.5, 0.5) }; this.reset(); const me = (q) => !!(q && q.me);
    race.bus.on('*', (e) => {
      if (!this.live) return;
      if (e.type === 'trick') { if (e.val > 0) this.feed(e.name, 0.09 + Math.min(0.12, e.val / 7000)); }
      else if (e.type === 'hit') { if (me(e.who) && e.by && !me(e.by)) this.miss(); else if (me(e.by) && !me(e.who)) this.feed('удар', 0.13); }
      else if ((e.type === 'fall' || e.type === 'crash') && me(e.who || race.me) || e.type === 'struck' && me(e.who)) this.miss();
      else if (e.type === 'two') this.feed('две руки', 0.1); else if (e.type === 'pass') this.feed('обгон', 0.1); else if ((e.type === 'counter' || e.type === 'block') && me(e.who)) this.feed(e.type, 0.16);
    });
  }
  get live() { return this.race.on && this.race.go && !this.race.over && this.race.kind !== 'lesson'; }
  reset() { this.rest = 6; this.z = 0; this.t = 0; this.on = false; this.ink = 0; this.amt = 0; this.L = []; this.n = 0; this.long = 0; if (this.rib) this.rib.visible = false; if (this.g.scn.U.uFl) this.g.scn.U.uFl.value.set(0, 0, 0, 0); }
  feed(k, a) { const same = this.L.filter((q) => q === k).length; this.L.push(k); if (this.L.length > 6) this.L.shift(); a *= Math.pow(0.4, same); if (this.on) { this.t = Math.min(12 - (this.g.t - this.t0), this.t + a * 5); this.ink = Math.max(this.ink, 0.5); return; } if (this.rest > 0) return; this.z = Math.min(1, this.z + a * 0.62); if (this.z >= 1 && new Set(this.L).size >= 4) this.enter(); }
  miss() { this.L = []; if (this.on) this.leave(true); else this.z *= 0.35; }
  enter() { const g = this.g; this.on = true; this.t = 8; this.t0 = g.t; this.n++; this.ink = 1; this.eye = 0.75; this.z = 1; g.kick = 1; g.audio.flow(); g.audio.thud(); g.ui.announce('В ПОТОКЕ', 'flow'); this.race.emit('zone', { who: this.race.me, on: true }); if (this.race.wild?.on) this.race.wild.dashN = Math.max(this.race.wild.dashN, 1); }
  leave(hit) { const s = this.g.t - this.t0; this.long = Math.max(this.long, s); this.on = false; this.z = 0; this.rest = hit ? 14 : 22; this.L = []; this.ink = hit ? 0 : 0.35; this.race.emit('zone', { who: this.race.me, on: false, hit, s }); }
  // что даёт поток другим частям игры
  get turn() { return this.on ? 1.32 : 1; } get pace() { return this.on ? 1.05 : 1; } get charge() { return this.on ? 1.6 : 1; } get sight() { return this.on ? 1.22 : 1; }
  good() { if (this.on && this.race.wild?.on) { const w = this.race.wild, m = w.path.has('d2') ? 2 : 1; w.dashN = Math.min(m, w.dashN + 1); } }
  step(dt) {
    const g = this.g, U = g.scn.U; if (!this.race.on) return; if (this.on) { if ((this.t -= dt) <= 0 || !this.live) this.leave(false); } else { this.rest -= dt; const slow = g.r.V < g.base * 0.75; this.z = Math.max(0, this.z - dt * (slow ? 0.09 : 0.028)); }
    this.ink = Math.max(0, this.ink - dt * (this.ink > 0.5 ? 1.5 : 2.6)); if (this.eye > 0) this.eye -= dt; this.amt = damp(this.amt, this.on ? 1 : clamp((this.z - 0.62) * 0.9, 0, 0.34), this.on ? 7 : 4, dt); const calm = g.calm ? 0.4 : 1; V.copy(g.r.pos); V.y += 0.8; V.project(g.cam); U.uFp.value.set(clamp(V.x * 0.5 + 0.5, 0, 1), clamp(V.y * 0.5 + 0.5, 0, 1)); U.uFl.value.set(this.amt * calm, this.ink * calm, g.t, this.on ? 1 : 0); this.line();
  }
  // линия хода: где доска окажется через полторы секунды, если не менять руль
  line() {
    const g = this.g, r = g.r, show = this.on && r.state === 'water' && g.w && !g.fp; if (!this.rib) { if (!show) return; const q = new THREE.BufferGeometry(), ix = [], k = new Float32Array(N9 * 2); for (let i = 0; i < N9; i++) { k[i * 2] = k[i * 2 + 1] = i / (N9 - 1); if (i < N9 - 1) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N9 * 6), 3).setUsage(THREE.DynamicDrawUsage)); q.setAttribute('k', new THREE.BufferAttribute(k, 1)); q.setIndex(ix); this.rib = new THREE.Mesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 } }, vertexShader: 'attribute float k;varying float K;void main(){K=k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float K;uniform float t;void main(){float d=smoothstep(.25,.4,fract(K*7.-t*2.6))*smoothstep(1.,.86,fract(K*7.-t*2.6));gl_FragColor=vec4(vec3(1.5),(.25+.6*d)*smoothstep(.02,.12,K)*(1.-K));}' })); this.rib.frustumCulled = false; this.rib.layers.set(1); this.rib.renderOrder = 7; g.scene.add(this.rib); this.F = newFrame(); }
    this.rib.visible = show; if (!show) return; const a = this.rib.geometry.attributes.position, w = g.w; let x = r.x ?? r.pos.x, v = r.v; x = r.pos.x; const st = 1.5 / (N9 - 1); let th = r.th;
    for (let i = 0; i < N9; i++) { const F = frame(w, x, v, this.F), h = 0.16 + 0.1 * (1 - i / N9); W.copy(F.V).multiplyScalar(h); a.setXYZ(i * 2, F.P.x + F.N.x * 0.16 + W.x, F.P.y + F.N.y * 0.16 + W.y, F.P.z + F.N.z * 0.16 + W.z); a.setXYZ(i * 2 + 1, F.P.x + F.N.x * 0.16 - W.x, F.P.y + F.N.y * 0.16 - W.y, F.P.z + F.N.z * 0.16 - W.z); x += Math.max(6, r.V * Math.cos(th)) * st; v += r.V * Math.sin(th) * st / Math.max(4, F.metric || 10); const f = fOf(v); if (f > 0.93 || f < 0.05) { th = 0; } else th *= 0.985; }
    a.needsUpdate = true; this.rib.material.uniforms.t.value = g.t;
  }
}
// полоса с глазами героя: рисуется поверх кадра 0,7 с при входе в поток. Только тушь: чёрное, белое и блик
export function createEyes(renderer, g) {
  let cam, rt, sc, ortho, mat; const T = new THREE.Vector3(), D = new THREE.Vector3(), back = new THREE.Color(), HQ = new THREE.Quaternion(), S2 = new THREE.Vector2();
  const init = () => { cam = new THREE.PerspectiveCamera(20, 4.4, 0.05, 2.1); rt = new THREE.WebGLRenderTarget(880, 200, { samples: 4 }); sc = new THREE.Scene(); ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); mat = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { t: { value: rt.texture }, k: { value: 0 }, s: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;uniform sampler2D t;uniform float k,s;float h(float x){return fract(sin(x*91.7)*4375.5);}
    void main(){float e=(u.x-.5)*.34;float y=u.y-.5+e*.32;float open=smoothstep(0.,.18,k)*smoothstep(1.,.8,k)*.40;if(abs(y)>open)discard;float rim=smoothstep(open-.022,open-.008,abs(y));vec4 q=texture2D(t,u);float l=dot(q.rgb,vec3(.3,.59,.11));l=pow(max(l,0.),.4545);float ln=step(.62,h(floor((u.y+u.x*.02)*70.)))*step(.35,h(floor(u.y*70.)+floor(u.x*3.+s*9.)));float bg=1.-ln*.9;float ink=smoothstep(.30,.36,l)*.55+smoothstep(.50,.56,l)*.45;float c=mix(bg,ink,q.a);c=mix(c,0.,rim);gl_FragColor=vec4(vec3(c),1.);}` }); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); q.frustumCulled = false; sc.add(q); };
  return (left) => {
    const z = g.race.zone, h9 = g.rig && g.rig.head; if (!z || !(z.eye > 0) || g.fp || g.calm || !h9 || !left) return false; if (!cam) init();
    h9.updateWorldMatrix(true, false); h9.getWorldPosition(T); h9.getWorldQuaternion(HQ); D.set(0.12, 0, -1).applyQuaternion(HQ).normalize(); cam.position.copy(T).addScaledVector(D, 0.68); cam.up.set(0, 1, 0).applyQuaternion(HQ); cam.lookAt(T); cam.layers.set(0);
    renderer.getClearColor(back); const al = renderer.getClearAlpha(), au = renderer.autoClear, bg = g.scene.background, fg = g.scene.fog; g.scene.background = null; g.scene.fog = null; renderer.setClearColor(0xffffff, 0); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(g.scene, cam); renderer.setRenderTarget(null); g.scene.background = bg; g.scene.fog = fg; renderer.setClearColor(back, al);
    mat.uniforms.k.value = 1 - z.eye / 0.75; mat.uniforms.s.value = Math.floor(g.t * 14) % 10; const s = renderer.getSize(S2), h = Math.min(s.y * 0.3, s.x * 0.23), y = s.y * 0.64; renderer.autoClear = false; renderer.setScissorTest(true); renderer.setScissor(0, y, s.x, h); renderer.setViewport(0, y, s.x, h); renderer.render(sc, ortho); renderer.setScissorTest(false); renderer.setViewport(0, 0, s.x, s.y); renderer.autoClear = au; return true;
  };
}
