// Новые жесты настоящими штрихами: вбок — удар, по центру вверх — подъём, сбоку вверх — стенка. И удар соперника: со стенкой отбит, без неё пропущен.
{ const g = G9, C = D9.club, c = D9.save.career, L = []; c.on = true; c.tut = 6; c.els = ['water']; c.el = 'water'; for (const k of ['e1', 'e2', 'e3', 'e4']) c.seen['l_' + k] = 1; D9.useOwn(); C.start('e3'); await new Promise((r) => setTimeout(r, 1800)); const R = g.race, B = g.bend, me = R.me, W = innerWidth, H = innerHeight, m = Math.min(W, H); go9(5);
  R.goal = 1e5; L.push('камней по полосам ' + R.waves.map((w) => w.obs.length).join('/'));
  const step = (n) => { for (let i = 0; i < n; i++) { if (!B.th) { g.r.inv = Math.max(g.r.inv, 0.05); me.fx.inv = Math.max(me.fx.inv, 0.05); } g.step(1 / 60, { steer: 0, ...bot9() }); me.pow.e = 0.95; g.r.wob = 0; } };
  const hero = () => { const v = me.pos.clone().project(g.cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  const stroke = (x0, y0, x1, y1) => { B.thWait = 99; if (!B.begin(x0, y0)) return 'не начал'; for (let i = 1; i <= 8; i++) { B.move(x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8); step(1); } const f = B.on ? B.list().join('+') : 'сорвалось'; B.release(); return f; };
  for (const [name, d] of [['right', [0.05, -0.1, 0.45, -0.1]], ['left', [-0.05, -0.1, -0.45, -0.1]], ['lift', [0, 0.12, 0, -0.25]], ['guard', [0.3, 0.05, 0.3, -0.3]]]) {
    while (g.r.state !== 'water') step(10); step(100); const [hx, hy] = hero(), y0 = g.r.pos.y, f = stroke(hx + d[0] * m, hy + d[1] * m, hx + d[2] * m, hy + d[3] * m); let top = 0; for (let i = 0; i < 36; i++) { step(1); top = Math.max(top, g.r.pos.y - y0); } shot9('duel_' + name); L.push(name + ': ' + f + (name === 'lift' ? ' взлёт ' + top.toFixed(1) + ' м' : ''));
  }
  for (const wall of [true, false]) {
    while (g.r.state !== 'water') step(10); step(240); { const f = R.foes.find((q) => !q.out && !q.done) || R.foes[0]; R.goal = 1e5; f.out = f.done = false; f.w = me.w; f.r.x = me.x + 16; f.r.v = me.r.v; step(2); } while (g.r.state !== 'water') step(10); B.guard = null; B.th = null; B.thWait = 0; g.r.inv = 0; me.fx.inv = 0; for (let i = 0; i < 300 && !B.th; i++) { g.r.inv = 0; me.fx.inv = 0; g.step(1 / 60, { steer: 0, ...bot9() }); } if (!B.th) { L.push('удара не было'); continue; }
    const s0 = { b: B.stat.block || 0, t: B.stat.took || 0 }; if (wall) B.fx.push({ t: 0, f: 'guard', lv: 2, pw: 1, dir: B.th.dir, tg: { w: me.w }, step: null }); let shot = false; for (let i = 0; i < 150 && B.th; i++) { g.r.inv = 0; me.fx.inv = 0; g.step(1 / 60, { steer: 0, ...bot9() }); if (!shot && B.th && B.th.t > 1.1) { shot = true; shot9('duel_hit' + (wall ? 'W' : '')); } }
    L.push((wall ? 'со стенкой' : 'без стенки') + ': отбил ' + ((B.stat.block || 0) - s0.b) + ' пропустил ' + ((B.stat.took || 0) - s0.t));
  }
  [L, errs9]; }
