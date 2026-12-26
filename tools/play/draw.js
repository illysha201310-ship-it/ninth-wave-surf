// Рисуешь путь — туда летит: настоящие события мыши, попадания по тем, через кого провели, камера стоит, колесо крутит.
{ const g = G9, C = D9.club, c = D9.save.career, L = [], E9 = window.ELT || 'bolt'; c.on = true; c.tut = 6; c.els = [E9]; c.el = E9; for (const k of ['e1', 'e2', 'e3', 'e4']) c.seen['l_' + k] = 1; D9.useOwn(); C.start('e3'); await new Promise((r) => setTimeout(r, 1800)); const R = g.race, B = g.bend, me = R.me, W = innerWidth, H = innerHeight, cv = D9.renderer.domElement; go9(6);
  const ev = (el, type, button, x, y) => el.dispatchEvent(new (type.startsWith('pointer') ? PointerEvent : MouseEvent)(type, { button, clientX: x, clientY: y, bubbles: true, cancelable: true, pointerType: 'mouse' }));
  const step = (n) => { for (let i = 0; i < n; i++) { me.fx.inv = 1; g.r.inv = 0.5; g.step(1 / 60, { steer: 0, ...bot9() }); me.pow.e = 0.9; } };
  const cc = document.createElement('canvas'), rec = (n) => { D9.draw(); const s = cv; cc.width = s.width; cc.height = s.height; const x = cc.getContext('2d'); x.drawImage(s, 0, 0); if (B.on) x.drawImage(B.ink, 0, 0, cc.width, cc.height); __save(n + '|' + cc.toDataURL('image/jpeg', 0.9).split(',')[1]); };
  const scr = (P) => { const v = P.clone().project(g.cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  let hits = 0; const os = B.strike.bind(B); B.strike = (...a) => { const ok = os(...a); if (ok) hits++; return ok; };
  const draw = (pts) => { ev(cv, 'mousedown', 2, ...pts[0]); let [x, y] = pts[0]; for (let i = 1; i < pts.length; i++) { for (let k = 1; k <= 6; k++) { ev(cv, 'pointermove', -1, x + (pts[i][0] - x) * k / 6, y + (pts[i][1] - y) * k / 6); step(1); } [x, y] = pts[i]; } step(20); return B.on ? B.list().join('+') : 'нет'; };
  let n = 0; for (const kind of ['line', 'line', 'circle', 'zig', 'self', 'tap']) {
    step(60); const foe = R.foes.filter((f) => !f.out && !f.done && f.w)[n++ % 3]; foe.w = me.w; foe.r.x = me.x + 24; foe.r.v = me.r.v; foe.fx.inv = 0; foe.sh = null; foe.cd3 = [99, 99, 99]; step(2); foe.sh = null;
    const f = scr(foe.pos), h = scr(me.pos), cx = W * 0.6, cy = H * 0.4;
    const P = { line: [[h[0], h[1] - 60], [(h[0] + f[0]) / 2 + 120, (h[1] + f[1]) / 2], f, [f[0] + 90, f[1] - 40]], circle: [...Array(14)].map((_, i) => [cx + 90 * Math.cos(i / 13 * 6.6), cy + 90 * Math.sin(i / 13 * 6.6)]), zig: [[cx - 150, cy], [cx - 50, cy - 80], [cx - 40, cy + 70], [cx + 60, cy - 80], [cx + 70, cy + 70], [cx + 170, cy - 60]], self: [[h[0] + 40, h[1] - 320], [h[0] + 10, h[1] - 160], h], tap: [[cx, cy], [cx + 2, cy]] }[kind];
    const y0 = g.oy, got = draw(P); if (n <= 3) rec(E9 + '_' + kind + n + '_draw'); const h0 = hits, v0 = me.V; ev(window, 'mouseup', 2, ...P[P.length - 1]); step(9); if (n <= 3) rec(E9 + '_' + kind + n + '_go'); step(100);
    L.push(`${kind}: ${got} попаданий ${hits - h0}${kind === 'self' ? ' разгон ' + v0.toFixed(0) + '→' + me.V.toFixed(0) : ''} камера мышью ${Math.abs(g.oy - y0).toFixed(3)}`);
  }
  ev(cv, 'mousedown', 1, 400, 300); ev(window, 'mousemove', 1, 600, 300); step(30); const turned = g.oy.toFixed(2); rec(E9 + '_orbit'); ev(window, 'mouseup', 1, 600, 300); ev(cv, 'mousedown', 1, 400, 300); ev(window, 'mouseup', 1, 400, 300); step(40); L.push(`колесо: повернул ${turned}, щелчок вернул ${g.oy.toFixed(2)}`);
  [L, errs9]; }
