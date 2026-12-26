// Волны: кадры заезда и числа — высота вала под героем, скорость, падения.
{ const g = G9, C = D9.club, c = D9.save.career; c.on = true; c.tut = 6; c.els = ['water']; c.el = 'water'; for (const k of ['e1', 'e2', 'e3', 'e4']) c.seen['l_' + k] = 1; D9.useOwn(); C.start(window.TRK9 || 'e3'); await new Promise((r) => setTimeout(r, 1800)); const R = g.race, me = R.me, L = [], P = window.P9 || 'w'; go9(4);
  let fall = 0, hmax = 0, vmax = 0, last = false;
  for (let s = 0; s < 6; s++) { for (let i = 0; i < 270; i++) { me.fx.inv = Math.max(me.fx.inv, 0); g.step(1 / 60, { steer: 0, ...bot9() }); hmax = Math.max(hmax, me.w ? me.w.H0 * (me.r.c?.E || 1) : 0); vmax = Math.max(vmax, me.r.V); const u = g.r.state !== 'ride'; if (u && !last) fall++; last = u; } shot9(P + s); }
  L.push('валы ' + R.waves.map((w) => w.lane + ':' + w.H0.toFixed(0)).join(' '), 'макс высота ' + hmax.toFixed(0) + ' скорость ' + vmax.toFixed(0) + ' падений ' + fall + ' x=' + me.x.toFixed(0) + ' state ' + g.r.state);
  [L, errs9]; }
