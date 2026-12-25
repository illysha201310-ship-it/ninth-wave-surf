// Жесты на доске. T держать: круг, мышь выбирает, отпустил: показал. Коротко T: повторить последний.
// Каждый жест что-то делает: злит, мирит, лечит нервы, копит силу или зовёт оператора.
export const EMO = [
  { id: 'clap', name: 'Браво', ic: 'e_clap', txt: 'соперники рядом добреют', T: 2 },
  { id: 'cheer', name: 'Клич', ic: 'e_cheer', txt: 'сразу после удачи даёт силу', T: 1.8 },
  { id: 'taunt', name: 'Догони!', ic: 'e_taunt', txt: 'ближний разозлится и ударит по тебе', T: 1.8 },
  { id: 'laugh', name: 'Смех', ic: 'e_laugh', txt: 'упавшему обидно', T: 2 },
  { id: 'bud', name: 'Будда', ic: 'e_bud', txt: 'не рули: копится сила, потом ясность', T: 8 },
  { id: 'bow', name: 'Поклон', ic: 'e_bow', txt: 'гасит злость', T: 1.6 },
  { id: 'hero', name: 'В кадр', ic: 'e_pose', txt: 'оператор подлетит и снимет', T: 2.4 },
  { id: 'hi', name: 'Привет', ic: 'e_hi', txt: 'помахать ближнему', T: 1.6 },
];
export const poseOf = (e, t) => { const s = Math.sin(t * 15) > 0; return { clap: s ? 'clapA' : 'clapB', cheer: Math.sin(t * 9) > 0 ? 'cheerA' : 'cheerB', taunt: Math.sin(t * 10) > 0 ? 'tauntA' : 'tauntB', laugh: Math.sin(t * 13) > 0 ? 'laughA' : 'laughB', bud: 'bud', bow: 'bow', hero: 'hero', hi: Math.sin(t * 11) > 0 ? 'hiA' : 'hiB' }[e]; };
export class Social {
  constructor(g) { this.g = g; this.cur = null; this.last = 'cheer'; this.open = false; this.sel = -1; this.cd = 0; this.good = 0; this.clear = 0; this.n = {}; const B = g.race.bus; B.on('*', (e) => { const me = e.who && e.who.me; if ((e.type === 'pass' && me) || (e.type === 'hit' && e.by && e.by.me && !me) || (e.type === 'trick' && e.val >= 1000) || e.type === 'counter') this.good = 5; if ((e.type === 'hit' && me) || e.type === 'crash' || e.type === 'fall') this.stop(); if (e.type === 'begin') { this.stop(); this.clear = 0; this.n = {}; } }); }
  down() { const g = this.g; if (!g.race.on || this.open) return; this.open = true; this.at = g.race.t; this.sel = -1; this.x0 = g.aim.nx || 0; this.y0 = g.aim.ny || 0; if (g.ui.wheel) g.ui.wheel(true); }
  up() { if (!this.open) return; const g = this.g; this.open = false; if (g.ui.wheel) g.ui.wheel(false); if (this.sel >= 0) this.play(EMO[this.sel].id); else if (g.race.t - this.at < 0.35) this.play(this.last); }
  pick(i) { this.sel = i; }
  stop() { if (this.cur) { this.cur = null; } }
  play(id) {
    const g = this.g, R = g.race, r = g.r, E = EMO.find((q) => q.id === id); if (!E || !R.on || this.cd > 0 || R.me.ch || r.state !== 'water') return false; this.cur = { id, t: 0, T: E.T }; this.last = id; this.cd = id === 'bud' ? 1 : 2.4; this.n[id] = (this.n[id] || 0) + 1; R.emit('emote', { who: R.me, id });
    const a = g.audio; if (id === 'clap') for (let i = 0; i < 9; i++) setTimeout(() => a.noise(1500 + 500 * Math.random(), 900, 0.07, 0.35, 'bandpass', 1.2), i * 130); else if (id === 'laugh') for (let i = 0; i < 6; i++) a.tone(420 - i * 22, 0.11, 0.12, 'triangle', i * 0.13, 330 - i * 18); else if (id === 'cheer') a.cheer(); else if (id === 'taunt') { a.tone(620, 0.12, 0.12, 'square', 0, 880); a.tone(620, 0.12, 0.12, 'square', 0.2, 880); } else if (id === 'bud') { a.tone(196, 2.6, 0.16, 'sine'); a.tone(294, 2.4, 0.08, 'sine', 0.1); } else if (id === 'hi') a.tone(700, 0.2, 0.10, 'sine', 0, 980); else a.tone(392, 0.3, 0.08, 'sine');
    if (id === 'cheer') { if (this.good > 0) { this.good = 0; g.flow = Math.min(1, g.flow + 0.09); g.trick('Клич после удачи', 260, { quiet: true }); } } if (id === 'hero' && g.crew.on) g.crew.take('meet', 2.6); return true;
  }
  get pose() { return this.cur ? poseOf(this.cur.id, this.cur.t) : null; }
  step(dt, inp) {
    const g = this.g, R = g.race; this.cd -= dt; this.good -= dt; if (this.clear > 0) { this.clear -= dt; const P = R.me.pow; if (P) for (let i = 0; i < 4; i++) P.cd[i] = Math.max(0, P.cd[i] - dt * 0.6); }
    if (this.open) { const dx = (g.aim.nx || 0) - this.x0, dy = (g.aim.ny || 0) - this.y0, d = Math.hypot(dx * 1.6, dy); if (d > 0.14 && !g.aim.touch) { const a = Math.atan2(dx * 1.6, dy), n = EMO.length; this.sel = ((Math.round(a / (Math.PI * 2) * n) % n) + n) % n; } if (g.ui.wheelSel) g.ui.wheelSel(this.sel); }
    const c = this.cur; if (!c) return; c.t += dt; if (g.r.state !== 'water' || R.me.ch) { this.stop(); return; }
    if (c.id === 'bud') { if (Math.abs(inp.steer) > 0.45 || inp.jump || inp.hop) { this.stop(); return; } g.flow = Math.min(1, g.flow + dt * 0.055); if (Math.random() < dt * 22) { const a = Math.random() * 6.28, p = g.r.pos; g.scn.spray(p.x + Math.cos(a) * 1.4, p.y + 0.3 + Math.random() * 1.6, p.z + Math.sin(a) * 1.4, g.r.V, 0.9, g.w.c, 0.05, 0.9, null, 0.8, -1, 0); } if (c.t > 2.5 && !c.done) { c.done = true; this.clear = 7; g.ui.toast('Ясность: силы возвращаются быстрее'); g.audio.ring(); R.emit('clear', { who: R.me }); } }
    if (c.id === 'hero' && c.t > 1.5 && !c.shot) { c.shot = true; if (g.photo) g.photo.ask('Поза для кадра'); g.trick('Поза для кадра', 180, { quiet: true }); }
    if (c.t > c.T) this.stop();
  }
}
