// Меню и герои: видны только нужные кнопки, выбрать можно только обезьян, соперники тоже обезьяны.
{ const L = []; const vis = [...document.querySelectorAll('#list button')].filter((b) => getComputedStyle(b).display !== 'none').map((b) => b.querySelector('span').textContent); L.push('меню: ' + vis.join(', '), 'герои: ' + D9.RIDERS.map((r) => r.name).join(', '));
  D9.openPanel('rider'); await new Promise((r) => setTimeout(r, 2500)); L.push('карточек ' + document.querySelectorAll('#riders button').length); D9.openPanel(null);
  const g = G9, C = D9.club, c = D9.save.career; c.on = true; c.tut = 6; c.els = ['water']; c.el = 'water'; for (const k of ['e1', 'e2', 'e3', 'e4']) c.seen['l_' + k] = 1; D9.useOwn(); C.start('e3'); await new Promise((r) => setTimeout(r, 2500)); go9(8); L.push('соперники: ' + g.race.foes.map((f) => f.d.name + (f.rig && f.rig.bones ? '' : '?')).join(', ')); shot9('menu_race');
  [L, errs9]; }
