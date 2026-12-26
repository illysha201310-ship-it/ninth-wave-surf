// Соперничество в гонке: чей вал, вызов один на один и Сердце моря, которое отнимают друг у друга.
// Попадания приходят по шине событием 'struck' { who, by }: его шлёт bend.js, когда удар действительно дошёл.
import * as THREE from '../vendor/three.module.js';
import { frame, newFrame } from './wave.js';
import { vOf } from './ride.js';
const R0 = Math.random, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V3(0, 1, 0), AZ = V3(0, 0, 1);
export const RULE = { near: 100, take: 4, T: 22, win: 2, hold: 0.05, heart: 0.06 };
export class Rivalry {
  constructor(race) { this.race = race; this.g = race.g; this.F = newFrame(); this.reset(); race.bus.on('struck', (e) => this.struck(e)); }
  reset() { this.own = new Map(); this.duel = null; this.ask = null; this.heart = null; this.askT = 16; this.cd = 0; this.stat = { won: 0, lost: 0, taken: 0, steal: 0 }; this.on = false; this.hide(); }
  begin(ev) { this.reset(); const R = this.race; this.on = R.kind !== 'lesson' && R.kind !== 'boss' && R.kind !== 'free' && ev.id !== 'duo' && R.waves.length > 1 && R.foes.length > 1; if (this.on) this.build(); this.marks = [0.16, 0.5].map((k) => R.goal * k); }
  name(q) { return q.me ? 'Ты' : q.name; }
  live(q) { return q && !q.out && !q.done; }
  // прибавка к ходу: свой вал и Сердце
  k(q) { if (!this.on) return 0; return (q.w && this.own.get(q.w)?.who === q ? RULE.hold : 0) + (this.heart && this.heart.who === q ? RULE.heart : 0); }
  nearest() { const R = this.race; return R.foes.filter((f) => this.live(f) && f.pos.distanceTo(R.me.pos) < RULE.near).sort((a, b) => a.pos.distanceTo(R.me.pos) - b.pos.distanceTo(R.me.pos))[0] || null; }
  // клавиша V: принять чужой вызов или бросить свой
  press() {
    if (this.race.wild?.on) return this.race.wild.press();
    const R = this.race, g = this.g; if (!this.on || !R.go || R.over || this.duel) return false; if (this.ask) { const f = this.ask.f; this.ask = null; this.start(f); return true; }
    if (this.cd > 0) { g.ui.toast(`Новый вызов через ${Math.ceil(this.cd)} с`); return false; } const f = this.nearest(); if (!f) { g.ui.toast('Подъедь к сопернику ближе, потом вызывай'); return false; } this.start(f); return true;
  }
  start(f) { this.duel = { f, t: 0, me: 0, foe: 0 }; const g = this.g; g.audio.horn(); g.ui.toast(`Вызов: ${f.name}. Два попадания и вал твой`); this.race.emit('challenge', { who: f }); f.grudge = Math.max(f.grudge || 0, RULE.T); if (g.bend) g.bend.thWait = 3; }
  end(win, why) {
    const R = this.race, g = this.g, f = this.duel.f, me = R.me; this.duel = null; this.cd = 12; this.askT = 24 + R0() * 14; const a = win ? me : f, b = win ? f : me; R.boost(a, 0.24, 4); if (b.w) this.own.set(b.w, { who: a, k: 1 }); if (this.heart && this.heart.who === b) this.heart.who = a;
    if (win) { this.stat.won++; if (me.pow) me.pow.e = 1; g.addFlow(0.35); if (g.gift) g.gift(15); g.trick(`Победа над ${f.name}`, 1200, { note: why }); g.audio.cheer(); g.kick = 1; } else { this.stat.lost++; me.fx.sK = 0.15; me.fx.sT = 1.6; g.ui.toast(`${f.name} берёт верх и забирает твой вал`); g.audio.thud(); }
    R.emit('challenged', { who: a, by: b, win });
  }
  struck({ who, by }) {
    if (!this.on || !who || !by || who === by) return; const D = this.duel, H = this.heart, g = this.g;
    if (H && H.who === who) { H.who = by; H.safe = 2; this.stat.steal += by.me ? 1 : 0; g.ui.toast(by.me ? 'Сердце моря у тебя! Довези до финиша' : `${by.name} отнял Сердце моря`); g.audio.ring(); }
    if (who.w && this.own.get(who.w)?.who === who) this.own.set(who.w, { who: by, k: 1 });
    if (D && (who === D.f || by === D.f)) { if (by.me && who === D.f) D.me++; else if (who.me) D.foe++; if (D.me >= RULE.win) this.end(true, 'два попадания'); else if (D.foe >= RULE.win) this.end(false); }
  }
  step(dt) {
    const R = this.race, g = this.g; if (!this.on) return; if (!R.go || R.over) { if (R.over && !this.paid) { this.paid = true; this.finish(); } this.hide(); return; } this.paid = false; const me = R.me; this.cd -= dt;
    // вал берёт тот, кто на нём один; если едут двое, спор решает удар или обгон на 40 м
    for (const w of R.waves) { const L = R.all.filter((q) => this.live(q) && q.w === w && !q.air).sort((a, b) => b.x - a.x), top = L[0], o = this.own.get(w); if (!top || (L[1] && top.x - L[1].x < 40)) continue; if (o && o.who === top) { o.k = 1; continue; } const c = (w.claim9 ||= { who: null, t: 0 }); if (c.who !== top) { c.who = top; c.t = 0; } c.t += dt; if (c.t > RULE.take) { c.t = 0; this.own.set(w, { who: top, k: 1 }); if (top.me) { this.stat.taken++; g.trick('Вал твой', 300, { quiet: true, note: 'ход +5%' }); g.audio.ring(); } else if (o && o.who.me) g.ui.toast(`${top.name} забрал твой вал`); } }
    // Сердце моря всплывает впереди всех: на лучшем валу его видно издалека
    if (!this.heart && this.marks.length && Math.max(...R.all.filter((q) => this.live(q)).map((q) => q.x)) > this.marks[0]) { this.marks.shift(); const x = Math.max(...R.all.map((q) => q.x)) + 230, w = R.waves[R0() * R.waves.length | 0]; if (x < R.goal - 250) { this.heart = { w, x, f: 0.5, who: null, safe: 0 }; g.ui.toast('Впереди всплыло Сердце моря'); g.audio.star(5); } }
    const H = this.heart; if (H) {
      H.safe -= dt; if (H.who && !this.live(H.who)) H.who = null;
      if (!H.who) { for (const q of R.all) if (this.live(q) && Math.abs(q.x - H.x) < 8 && (q.me ? q.pos.distanceTo(this.at(H)) < 11 : q.w === H.w && Math.abs(q.f - H.f) < 0.3)) { H.who = q; H.safe = 2; g.ui.toast(q.me ? 'Сердце моря у тебя! Довези до финиша' : `${q.name} схватил Сердце моря. Сбей!`); g.audio.ring(); break; } if (!H.who && R.all.every((q) => !this.live(q) || q.x > H.x + 60)) this.heart = null; }
      if (H.who) { H.w = H.who.w; H.x = H.who.x; if (!H.who.me && H.safe < 0 && R0() < dt * 0.16) { const q = R.foes.find((f) => f !== H.who && this.live(f) && f.pos.distanceTo(H.who.pos) < 26); if (q) { H.who.splash(40); H.who.r.V *= 0.8; this.struck({ who: H.who, by: q }); } } }
      else for (const f of R.foes) if (this.live(f) && !f.air && f.hopCd <= 0 && !f.xing && H.x > f.x && H.x - f.x < 260 && f.w !== H.w && R0() < dt * 0.5) { const n = R.lanes(f.w).sort((a, b) => Math.abs(a.lane - H.w.lane) - Math.abs(b.lane - H.w.lane))[0]; if (n) f.hop(n); }
    }
    // поединок
    const D = this.duel; if (D) { D.t += dt; if (!this.live(D.f)) this.end(true, 'соперник сошёл'); else if (D.f.pos.distanceTo(me.pos) > 260) this.end(me.x > D.f.x, 'ушёл в отрыв'); else if (D.t > RULE.T) this.end(D.me !== D.foe ? D.me > D.foe : me.x > D.f.x, D.me !== D.foe ? 'по попаданиям' : 'ты впереди'); }
    else if (this.ask) { if ((this.ask.t -= dt) < 0 || !this.live(this.ask.f)) this.ask = null; }
    else if (!(g.bend && g.bend.teach && g.bend.teach.on) && (this.askT -= dt) < 0) { this.askT = 26 + R0() * 16; const f = this.nearest(); if (f && this.cd <= 0) { this.ask = { f, t: 6 }; g.audio.tone(330, 0.25, 0.16, 'triangle', 0, 495); } }
    this.draw(dt);
  }
  finish() { const g = this.g, n = [...this.own.values()].filter((o) => o.who.me).length, h = this.heart && this.heart.who && this.heart.who.me, s = n * 5 + (h ? 40 : 0); this.duel = this.ask = null; this.bag = { waves: n, heart: !!h, stars: s, won: this.stat.won }; if (s && g.gift) g.gift(s); if (s) g.ui.toast(`${h ? 'Сердце моря довезено. ' : ''}Своих валов: ${n}. Жемчуг +${s}`); }
  at(H) { return H.who ? this.p9.copy(H.who.pos).add(V3(0, 4.6, 0)) : this.p9.copy(frame(H.w, H.x, vOf(H.f), this.F).P).add(V3(0, 3.2, 0)); }
  p9 = V3(); n9 = V3();
  // ---------- вид ----------
  build() {
    if (this.G) return; const G = (this.G = new THREE.Group()), glow = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const s = new THREE.Shape(); s.moveTo(0, -1); s.bezierCurveTo(-1.6, 0.1, -1.1, 1.25, 0, 0.55); s.bezierCurveTo(1.1, 1.25, 1.6, 0.1, 0, -1); const geo = new THREE.ExtrudeGeometry(s, { depth: 0.45, bevelEnabled: true, bevelSize: 0.18, bevelThickness: 0.2, bevelSegments: 6, curveSegments: 28 }); geo.center();
    this.hm = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xff5a86, emissive: 0xff2f6a, emissiveIntensity: 1.3, roughness: 0.25 })); this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.5, 90, 24, 1, true), glow(0xff6a98, 0.22)); this.beam.material.side = THREE.DoubleSide;
    this.rings = [0xffc83d, 0xff5a46].map((c, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(i ? 2.3 : 1.7, i ? 0.1 : 0.035, 12, 64), glow(c, i ? 0.9 : 0.55)); m.rotation.x = Math.PI / 2; return m; }); G.add(this.hm, this.beam, ...this.rings); for (const m of G.children) m.layers.enable(1); this.g.scene.add(G);
    const d = (this.box = document.createElement('button')); d.id = 'riv'; d.type = 'button'; d.style.cssText = 'position:fixed;' + (document.body.classList.contains('touch') ? 'left:50%;translate:-50%;top:118px;font-size:13px;' : 'left:18px;top:384px;') + 'max-width:270px;padding:10px 14px;border:0;border-left:5px solid #ffc83d;border-radius:6px 14px 14px 6px;background:rgba(8,32,46,.82);color:#fff1d6;font:600 15px/1.35 system-ui;text-align:left;pointer-events:auto;cursor:pointer;z-index:5'; d.onpointerdown = (e) => { e.stopPropagation(); e.preventDefault(); this.press(); }; document.body.appendChild(d);
  }
  hide() { if (this.G) this.G.visible = false; if (this.box) this.box.style.display = 'none'; }
  text() {
    const R = this.race, D = this.duel, H = this.heart, K = document.body.classList.contains('touch') ? 'Нажми сюда' : '<b style="color:#ffc83d">V</b>', L = [];
    if (D) L.push(`<b>Вызов: ${D.f.name}</b> ${D.me}:${D.foe}, ${Math.ceil(RULE.T - D.t)} с<br>Сбей водой. До ${RULE.win} попаданий`); else if (this.ask) L.push(`<b>${this.ask.f.name} бросает вызов!</b><br>${K}: принять (${Math.ceil(this.ask.t)})`); else if (this.cd <= 0) { const f = this.nearest(); if (f) L.push(`${K}: вызвать, ${f.name}`); }
    if (H) L.push(H.who ? (H.who.me ? '<b style="color:#ff8fb0">Сердце моря у тебя</b>' : `<span style="color:#ff8fb0">Сердце у ${H.who.name}. Сбей!</span>`) : `<span style="color:#ff8fb0">Сердце моря: ${H.w.lane > R.me.w?.lane ? 'левее' : H.w.lane < R.me.w?.lane ? 'правее' : 'на твоём валу'}, ${Math.max(0, Math.round(H.x - R.me.x))} м</span>`);
    const n = [...this.own.values()].filter((o) => o.who.me).length; if (n) L.push(`Твоих валов: ${n} из ${R.waves.length}`); return L.join('<br>');
  }
  draw(dt) {
    this.build(); const g = this.g, H = this.heart, D = this.duel, t = g.t; this.G.visible = true; this.hm.visible = this.beam.visible = !!H;
    if (H) { const P = this.at(H), k = H.who ? 0.45 : 1.7; this.hm.position.copy(P); this.hm.position.y += Math.sin(t * 2.4) * 0.25; this.hm.rotation.y = t * 1.6; this.hm.scale.setScalar(k * (1 + 0.07 * Math.sin(t * 6))); this.beam.position.copy(P); this.beam.position.y += 45; this.beam.visible = !(H.who && H.who.me); }
    const Q = D ? [this.race.me, D.f] : [null, this.ask && this.ask.f]; this.rings.forEach((m, i) => { m.visible = !!Q[i]; if (Q[i]) { const N = Q[i].me ? g.r.nrm || UP : Q[i].F.N; m.quaternion.setFromUnitVectors(AZ, this.n9.copy(N).normalize()); m.position.copy(Q[i].pos).addScaledVector(this.n9, 0.75); m.scale.setScalar(1 + 0.12 * Math.sin(t * 5 + i)); } });
    if ((this.uiT = (this.uiT || 0) - dt) < 0) { this.uiT = 0.15; const s = this.text(); if (s !== this.s9) { this.s9 = s; this.box.innerHTML = s; } this.box.style.display = s && !(g.bend && g.bend.teach && g.bend.teach.on) && !g.filmOn ? '' : 'none'; this.box.style.borderLeftColor = D ? '#ff5a46' : this.ask ? '#ffffff' : '#ffc83d'; }
  }
  // цвет хозяина для карты
  owner(w) { return this.on ? this.own.get(w)?.who || null : null; }
}
