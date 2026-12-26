// Обвал: три случая — наверху накрывает, понизу проскакиваешь, молнией разбиваешь. Плюс приём собирает звёзды по пути.
{ const g = G9, C = D9.club, c = D9.save.career, L = []; c.on = true; c.tut = 6; c.els = ['bolt']; c.el = 'bolt'; for (const k of ['e1', 'e2', 'e3', 'e4']) c.seen['l_' + k] = 1; D9.useOwn(); C.start('e3'); await new Promise((r) => setTimeout(r, 1800)); const R = g.race, me = R.me; go9(5);
  const S = () => R.surge, step = (n, steer) => { for (let i = 0; i < n; i++) { g.step(1 / 60, { steer: 0, ...bot9(), ...(steer ? steer() : {}) }); if (me.pow) me.pow.e = 0.9; } };
  const VOF9 = (f) => 0.3 + f * 0.4;
  for (const mode of ['high', 'low', 'break']) {
    S().z = null; S().wait = 0; step(2); let n = 0; while (!S().z && n++ < 400) step(1); if (!S().z) { L.push(mode + ': обвал не начался'); continue; }
    const before = JSON.stringify(S().stat), r = g.r, z = S().z; r.inv = 0;
    if (mode === 'high') { let shot = false; for (let k = 0; k < 600 && S().z; k++) { step(1); if (!shot && S().z && S().z.t > 2.6 && S().z.x0 - r.x < 45) { shot = true; shot9('surge_high'); } } }
    else if (mode === 'break') { step(150); shot9('surge_warn'); if (S().z) S().hit(S().point(S().z.x0 + 17, 0.8).clone(), 3); }
    else { // низкий проход: высоту игра берёт из положения, поэтому здесь ставим её прямо и зовём только сам обвал
      const x0 = r.x, v0 = r.v; z.t = 3; z.w = g.w; r.state = 'water'; r.x = z.x0 + 5; r.v = window.__vOf(0.12); S().step(0.016); r.x = z.x0 + 36; S().step(0.016); r.x = x0; r.v = v0; }
    L.push(mode + ': ' + before + ' → ' + JSON.stringify(S().stat));
  }
  [L, errs9]; }
