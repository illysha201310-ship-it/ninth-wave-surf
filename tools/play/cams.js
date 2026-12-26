// Стихия в руках: вид со стороны и своими глазами, пока жест держат, и полёт после выпуска. ELT: water fire bolt earth
{ const g = G9, C = D9.club, c = D9.save.career, L = [], E9 = window.ELT || 'water'; c.on = true; c.tut = 6; c.els = [E9]; c.el = E9; for (const k of ['e1', 'e2', 'e3']) c.seen['l_' + k] = 1; D9.useOwn(); C.start('e3'); await new Promise((r) => setTimeout(r, 1800)); const R = g.race, B = g.bend, me = R.me, W = innerWidth, H = innerHeight; go9(6);
  const step = (n) => { for (let i = 0; i < n; i++) { me.fx.inv = 1; g.r.inv = 0.5; g.step(1 / 60, { steer: 0, ...bot9() }); me.pow.e = 0.9; } };
  const hold = (tag, dx, dy) => { B.begin(W / 2, H / 2); for (let i = 1; i <= 30; i++) { B.move(W / 2 + i * dx, H / 2 - i * dy); step(2); } step(30); shot9(E9 + tag); };
  step(60); hold('_hold', 4, 5); step(1); B.release(); step(22); shot9(E9 + '_fly');
  step(150); g.eyes(true); step(90); hold('_eyes', 2, 3); B.cancel(); g.eyes(false);
  [L, errs9]; }
