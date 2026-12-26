// Жестовая магия воды: каждая форма настоящими штрихами мыши, кадры и попадания. Плюс раскачка.
{ const g = G9, C = D9.club, c = D9.save.career, L = []; c.on = true; c.tut = 6; const E9 = window.ELT || 'water'; c.els = [E9]; c.el = E9; for (const k of ['e1', 'e2', 'e3', 'e4']) c.seen['l_' + k] = 1; D9.useOwn(); C.start(window.EV || 'e3'); await new Promise((r) => setTimeout(r, 1800)); const R = g.race;
  { const o = console.error; console.error = (...a) => { errs9.push(a.join(' ').slice(0, 500)); o(...a); }; }
  D9.renderer.debug.checkShaderErrors = true;
  go9(6);
  const B = g.bend, me = R.me, W = innerWidth, H = innerHeight, S = Math.min(W, H);
  const step = (n) => {
    for (let i = 0; i < n; i++) { me.fx.inv = 1; g.r.inv = 0.5; g.step(1 / 60, { steer: 0, ...bot9() }); me.pow.e = Math.max(me.pow.e, 0.9); }
  };
  const stroke = (pts) => {
    let [x, y] = pts[0];
    for (let i = 1; i < pts.length; i++) {
      for (let k = 1; k <= 8; k++) { B.move(x + (pts[i][0] - x) * k / 8, y + (pts[i][1] - y) * k / 8); if (k % 2 === 0) step(3); }
      [x, y] = pts[i];
    }
  };
  const P = (u, v) => [W / 2 + u * S, H / 2 - v * S];
  const circle = [...Array(17)].map((_, i) => P(0.14 * Math.cos(i / 16 * 7.2), 0.14 * Math.sin(i / 16 * 7.2)));
  const G = { jet: [P(0, 0), P(0.03, 0.02)], wall: [P(-0.3, 0), P(0.3, 0.03)], rise: [P(0, -0.2), P(0.02, 0.25)], mass: [P(0, 0.2), P(0.02, -0.22)], vortex: circle, combo: [P(-0.2, -0.1), P(0.2, -0.05), P(-0.05, 0.3), P(-0.05, -0.2)] };
  const os = B.strike.bind(B), hits = [];
  B.strike = (q, ...a) => { const d = `${q.name} air ${!!q.air} sh ${!!q.sh}`, ok = os(q, ...a); hits.push(d + ' ' + ok); return ok; };
  for (const name of (window.FORMS9 || 'jet wall vortex rise mass combo').split(' ')) {
    step(40); me.pow.e = 1; hits.length = 0;
    const foe = R.foes.filter((f) => !f.out && !f.done && f.w).sort((a, b) => Math.abs(a.x - me.x - 20) - Math.abs(b.x - me.x - 20))[0];
    if (foe) { foe.w = me.w; foe.r.x = me.x + 20; foe.r.v = me.r.v; foe.fx.inv = 0; foe.sh = null; foe.cd3 = [99, 99, 99]; }
    if (!B.begin(...G[name][0])) { L.push(name + ': не начался ' + g.r.state); continue; }
    stroke(G[name]); step(70);
    if (!B.on) { L.push(name + ': сорвалось'); continue; }
    const got = B.list().join('>'), lv = B.on.lv; step(1); hits.push('жгут ' + B.hand.m.visible + ' par ' + (B.hand.m.parent === g.scene) + ' P0 ' + B.hand.P[0].toArray().map((v) => v.toFixed(1)) + ' pos ' + B.hand.pos.slice(0, 3).join(',') + ' me ' + me.pos.toArray().map((v) => v.toFixed(0)) + ' мир ' + (g.scn.world ? 'w' : '-') + ' layers ' + B.hand.m.layers.mask); shot9(name + '_a');
    if (foe) { foe.sh = null; const Sv = foe.pos.clone().project(g.cam); B.nx = Sv.x; B.ny = Sv.y; }
    const ok = B.release(); step(14); shot9(E9 + '_' + name + '_m'); const T8 = B.fx.length && B.fx[B.fx.length - 1].tg; hits.push('цель=' + (T8 && T8.foe ? T8.foe.name : 'вода')); step(20); if (T8 && T8.foe) hits.push('d=' + (T8.foe.x - me.x).toFixed(0) + ' shot ' + (foe.pos.clone().project(g.cam).toArray().map((v) => v.toFixed(2)).join(','))); step(40); shot9(E9 + '_' + name + '_b'); step(120);
    L.push([name, 'как', got, 'ур', lv, ok ? 'пущено' : 'СБОЙ', hits.join(', ')].join(' '));
  }
  me.pow.e = 1; B.jabT = 0; L.push('удар ' + B.jab());
  // раскачка: переклад, как только доска встала под 0.7
  let d = 1, pn = 0; g.r.pm = null;
  for (let i = 0; i < 600; i++) { if (g.r.th * d > 0.7) d = -d; me.fx.inv = 1; g.r.inv = 0.5; g.step(1 / 60, { steer: d, up: true }); pn = Math.max(pn, g.r.pm ? g.r.pm.n : 0); }
  L.push('раскачка: серия ' + pn + ', ход ' + g.r.V.toFixed(1) + ' ' + g.r.state);
  // настоящие события мыши: ПКМ держим, ведём, ЛКМ выпускает; ПКМ отпустили без ЛКМ — отмена
  { const cv = D9.renderer.domElement, ev = (el, type, button, x, y) => el.dispatchEvent(new (type.startsWith('pointer') ? PointerEvent : MouseEvent)(type, { button, clientX: x, clientY: y, bubbles: true, pointerType: 'mouse' }));
    step(90); const n0 = B.stat.cast; ev(cv, 'mousedown', 2, W / 2, H / 2); const a1 = !!B.on; for (let i = 1; i <= 12; i++) { ev(cv, 'pointermove', -1, W / 2 + i * 25, H / 2); step(2); } const f = B.on && B.list().join('>'); ev(cv, 'mousedown', 0, W / 2 + 300, H / 2); const a2 = B.stat.cast - n0; ev(window, 'mouseup', 2, 0, 0); step(120);
    ev(cv, 'mousedown', 2, W / 2, H / 2); const a3 = !!B.on; step(20); ev(window, 'mouseup', 2, 0, 0); L.push(`мышь: начал ${a1} форма ${f} выпущено ${a2} отмена ${a3 && !B.on && !me.ch}`);
    let t = 0; B.begin(W / 2, H / 2); for (let i = 0; i < 120; i++) { B.move(W / 2 + 200 * Math.sin(i / 9), H / 2 + 120 * Math.cos(i / 9)); const t0 = performance.now(); B.step(1 / 60); t += performance.now() - t0; } B.cancel(); L.push('цена жгута ' + (t / 120).toFixed(2) + ' мс на кадр'); }
  [L, errs9]; }
