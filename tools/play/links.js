// Связи: путь оставляет след нужного вида; звёзды на пути собираются; вода на жаре даёт пар.
{ const g = G9, C = D9.club, c = D9.save.career, L = [], E9 = window.ELT || 'water'; c.on = true; c.tut = 6; c.els = [E9]; c.el = E9; for (const k of ['e1', 'e2', 'e3', 'e4']) c.seen['l_' + k] = 1; D9.useOwn(); C.start('e3'); await new Promise((r) => setTimeout(r, 1800)); const R = g.race, B = g.bend, me = R.me, W = innerWidth, H = innerHeight; go9(6);
  const step = (n) => { for (let i = 0; i < n; i++) { me.fx.inv = 1; g.r.inv = 0.5; g.step(1 / 60, { steer: 0, ...bot9() }); me.pow.e = 0.9; } };
  const ch = { water: 'U', fire: 'T', bolt: 'Q', earth: null }[E9];
  if (E9 === 'water') for (let i = 0; i <= 6; i++) R.field.paint(g.w, me.x + 8 + i * 5, me.r.v, 8, 0.3, 'T', 1, 99);
  const st0 = R.rx.found.steam || 0, stars0 = g.stars;
  for (let i = 0; i < 3; i++) g.items.push({ type: 'star', x: me.x + 16 + i * 6, v: me.r.v, w: g.w, mesh: Object.assign(g.pool.star.find((m) => !m.visible), { visible: true }) });
  step(2); B.begin(W / 2, H * 0.62); for (let k = 1; k <= 30; k++) { B.move(W / 2 + k * 3, H * 0.62 - k * 8); step(1); } B.nx = 0.1; B.ny = 0.2; B.release(); let peak = 0; for (let i = 0; i < 90; i++) { step(1); if (ch) for (let x = 0; x < 70; x += 4) for (const v of [0.3, 0.4, 0.5, 0.6, 0.7, 0.8]) peak = Math.max(peak, Math.abs(R.field.at(g.w, me.x - 20 + x, v)[ch])); }
  L.push(E9 + ': след ' + ch + ' ' + peak.toFixed(2) + ' звёзды +' + (g.stars - stars0) + ' пар ' + ((R.rx.found.steam || 0) - st0));
  [L, errs9]; }
