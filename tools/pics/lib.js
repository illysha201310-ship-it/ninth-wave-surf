window.D9 = window.__dbg; D9.hold = true; window.errs9 = []; addEventListener('error', (e) => errs9.push(e.message));
for (let i = 0; i < 400 && D9.scn && game9life(); i++) {} function game9life() { return window.__game.life.left && window.__game.life.pump(); }
window.G9 = window.__game; window.F9 = (v) => (v - 0.22) / 0.52;
// бот-игрок: качается по стене, объезжает скалы, перелетает вовремя, иногда жмёт стихии
window.bot9 = (o = {}) => { const g = G9, r = g.r, i = { steer: 0, up: true, down: false, jump: false }; const R = g.race; if (r.state === 'under') { i.jump = Math.random() < 0.3; return i; } if (r.qte) { i.jump = true; return i; } if (r.state !== 'water') return i; const w = g.w, f = F9(r.v), left = w.seg[1] - r.x; if (r.mode === 'rail') { i.down = true; return i; }
  let want = null; for (const q of w.pat) if (q.ty === 5 && q.a < r.x + 26 && q.b > r.x) want = F9(q.c); for (const q of w.TT) if (q.x0 < r.x + 20 && q.x1 > r.x) want = 0.34; for (const q of w.obs) { const dx = q.x - r.x; if (dx > 0 && dx < 46 && Math.abs(q.f - f) < 0.27) { want = q.f > 0.48 ? q.f - 0.32 : q.f + 0.32; break; } }
  window.dir9 ??= 1; if (want == null) { if (f > 0.68) dir9 = -1; else if (f < 0.24) dir9 = 1; i.steer = Math.max(-1, Math.min(1, (dir9 * 0.8 - r.th) * 3)); } else i.steer = Math.max(-1, Math.min(1, (Math.max(-0.95, Math.min(0.9, (want - f) * 3.2)) - r.th) * 3));
  if (left < 170 && r.x < R.goal - 30) i.hop = Math.random() < 0.5; if (o.high && Math.random() < 0.01) { i.hop = true; } if (o.cast) { i.a1 = Math.random() < 0.02; i.a2 = Math.random() < 0.02; i.flow = g.flow >= 1; } return i; };
window.go9 = (T, o = {}) => { const n = Math.round(T * 60); for (let k = 0; k < n; k++) { G9.step(1 / 60, { steer: 0, ...bot9(o) }); if (!G9.race.on || G9.race.sent) break; if (o.each) o.each(k / 60); } };
window.shot9 = (n) => { D9.scn && D9.hud(0.016); D9.draw(); __save(n + '|' + D9.renderer.domElement.toDataURL('image/jpeg', 0.9).split(',')[1]); };
