// Погода гонки: фазы сменяются, ночь наступает, светлячки видны, волны и ветер меняются.
{ const g = G9, C = D9.club, c = D9.save.career, L = []; c.on = true; c.tut = 6; c.els = ['water']; c.el = 'water'; for (const k of ['e1', 'e2', 'e3', 'e4']) c.seen['l_' + k] = 1; D9.useOwn(); C.start('e3'); await new Promise((r) => setTimeout(r, 1800)); const R = g.race, me = R.me; go9(4);
  for (let p = 0; p < 6; p++) { for (let i = 0; i < 30 * 14; i++) { g.r.inv = Math.max(g.r.inv, 0.5); me.fx.inv = 1; R.goal = 1e5; g.step(1 / 30, { steer: 0, ...bot9() }); } const A = R.wx.air, e = R.wx.env; L.push(`${p}: ${A.P.say} | час ${e.tod.toFixed(1)} ночь ${e.night.toFixed(2)} волны x${R.shape.amp.toFixed(2)} ветер ${R.wx.wind.toFixed(1)} светлячки ${A.flies.visible}`); shot9('sky' + p); }
  [L, errs9]; }
