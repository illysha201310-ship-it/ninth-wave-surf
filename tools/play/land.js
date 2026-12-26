// Игра с водой: стена поднимает гору, глыба роняет провал; соперник в них теряет ход, герой впереди.
{ const g = G9, C = D9.club, c = D9.save.career, L = []; c.on = true; c.tut = 6; c.els = ['water']; c.el = 'water'; for (const k of ['e1', 'e2', 'e3', 'e4']) c.seen['l_' + k] = 1; D9.useOwn(); C.start('e3'); await new Promise((r) => setTimeout(r, 1800)); const R = g.race, B = g.bend, me = R.me, W = innerWidth, H = innerHeight; go9(5);
  const step = (n) => { for (let i = 0; i < n; i++) { g.r.inv = Math.max(g.r.inv, 0.05); me.fx.inv = 1; g.step(1 / 60, { steer: 0, ...bot9() }); me.pow.e = 0.95; g.r.wob = 0; } };
  const scr = (P) => { const v = P.clone().project(g.cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  for (const kind of ['zig', 'hold']) {
    step(120); const foe = R.foes.find((f) => !f.out && !f.done); foe.w = me.w; foe.r.x = me.x + 22; foe.r.v = me.r.v; foe.cd3 = [99, 99, 99]; step(1); foe.sh = null; foe.fx.inv = 0; const f = scr(foe.pos), h0 = B.stat.hit, V0 = foe.r.V, n0 = R.shape.L.length;
    B.begin(...f);
    if (kind === 'zig') for (const [dx, dy] of [[-90, -40], [-30, 50], [30, -50], [90, 40], [0, 0]]) { for (let k = 1; k <= 3; k++) { B.move(f[0] + dx * k / 3, f[1] + dy * k / 3); step(1); } } else step(90);
    const form = B.on ? B.list().join('+') : 'сорвалось', q = scr(foe.pos); B.nx = q[0] / W * 2 - 1; B.ny = 1 - q[1] / H * 2; if (B.trail) { const c9 = B.trail.length; for (const p of B.trail) { p[0] += q[0] - f[0]; p[1] += q[1] - f[1]; } } B.release(); step(2); const made = R.shape.L.length - n0; step(50); shot9('land_' + kind); step(60);
    L.push(`${kind}: ${form}, изменений рельефа ${made}, попаданий ${B.stat.hit - h0}, ход соперника ${V0.toFixed(0)}→${foe.r.V.toFixed(0)}`);
  }
  [L, errs9]; }
