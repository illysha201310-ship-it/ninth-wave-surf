import { Net } from './net.js';
import { GEM } from './loot.js';
import * as THREE from '../vendor/three.module.js';
import { createScenery, createPost, createU } from './scenery.js';
import { setU, model, layers } from './assets.js';
import { createHub } from './hub.js';
import { PACE, slices } from './sculpt.js';
import { createHome } from './home.js';
import { Game, CONTEST, SKILLS } from './game.js';
import { FACTS } from './facts.js';
import { BOARDS, makeBoard } from './boards.js';
import { RIDERS, makeRider } from './rider.js';
import { SPOTS } from './spots.js';
import { Audio } from './audio.js';
import { sea, lx, lz } from './wave.js';
import { KITS } from './kits.js';
import { icon } from './icons.js';
import { moveNames } from './moves.js';
import { createHydroHud } from './hydrohud.js';
import { createActs, waveGauge, bubbles, fillIcons, key } from './hud.js';
import { createRaceHud } from './racehud.js';
import { MEETS } from './reactions.js';
import { FOES, raceSpot, loadCareer } from './career.js';
import { Wild, seaEv, giantEv } from './wild.js';
import { createWildHud } from './wildhud.js';
import { Zone, createEyes } from './zone.js';
import { Clips } from './clips.js';
import { Judge } from './judge.js';
import { Wake, HAND } from './wake.js';
import { Soul } from './soul.js';
import { Photo } from './photo.js';
import { Mastery } from './mastery.js';
import { Coach } from './coach.js';
import { createClub } from './club.js';
import { createWorkshop } from './workshop.js';
import { createCraft } from './craft.js';
import { flaws, FLAW, CORE } from './forge.js';
import { Hull } from './hull.js';
import { createPassport } from './passport.js';
import { book, note, logSea } from './blog.js';

// Порядок запуска: сохранение → главный экран с героем → мир собирается по кусочкам, пока игрок смотрит меню → игра.
export async function main() {
const kept = new WeakSet();
const T0 = performance.now(), $ = (s) => document.querySelector(s), fmt = (n) => Math.round(n).toLocaleString('ru-RU');
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

// ---------- сохранение ----------
const KEY = 'devyaty-val-2', save = { stars: 0, boards: ['wood'], best: {}, wins: {}, board: 'wood', rider: 'capy', spot: 'bay', mode: 'free', sound: true, music: true, seen: false, xp: 0, up: { sp: 0, tu: 0, pop: 0, st: 0 }, dev: true, times: {}, legends: [], fact: 0, world: { step: 0, gift: {}, rings: 0, race: 0, seen: [] }, v4: false };
try { const old = JSON.parse(localStorage.getItem('devyaty-val-1') || '{}'); if (old.boards) Object.assign(save, { stars: old.stars || 0, boards: old.boards, rider: old.rider || 'capy' }); Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* без сохранения тоже играем */ }
if (!save.v4) Object.assign(save, { v4: true, spot: 'world', rider: 'lio' }); // первая встреча с открытым миром
save.world = { step: 0, gift: {}, rings: 0, race: 0, seen: [], ...save.world }; if (save.world.v !== 2) Object.assign(save.world, { v: 2, step: 0, rings: 0, race: 0 }); // новая история начинается сначала, всё накопленное остаётся
save.career = loadCareer(save.career);
save.opt = { cast: 1, voice: 'chirp', films: true, clips: !matchMedia('(pointer: coarse)').matches, calm: false, amb: 1, fx: 1, talk: 0.9, ...save.opt }; if (!save.opt.v9) { save.opt.v9 = 1; save.opt.cast = 1; } if (!save.opt.v10) { save.opt.v10 = 1; save.opt.cast = Math.min(save.opt.cast, 1); } if (save.opt.voice === 'speech') save.opt.voice = 'chirp'; // синтезированный голос убран 26.12
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* нет доступа */ } };

// ---------- прокачка ----------
// режим разработчика виден только на своём компьютере (файл или localhost) или с адресом ?dev
const local = ['file:', ''].includes(location.protocol) || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || /[?&]dev\b/.test(location.search), dev = () => local && save.dev;
const need = (l) => Math.round(3500 * Math.pow(l, 1.4) / 100) * 100, levelOf = (xp) => { let l = 1; while (l < 20 && xp >= need(l)) { xp -= need(l); l++; } return { l, xp, need: need(l) }; }, level = () => (dev() ? 99 : levelOf(save.xp).l);
const UP = [['sp', 'Скорость', 0.02], ['tu', 'Поворот', 0.03], ['pop', 'Прыжок', 0.03], ['st', 'Баланс', 0.06]], upCost = (n) => [20, 45, 90, 160, 260][n];
function addXP(n) { if (!(n > 0)) return; const a = levelOf(save.xp).l; save.xp += Math.round(Math.min(20000, n < 5000 ? n : 5000 + (n - 5000) * 0.15)); /* большие комбо не должны открывать всё сразу */ const b = levelOf(save.xp).l; store(); if (b > a) { const got = SKILLS.filter((q) => q[1] > a && q[1] <= b).map((q) => q[2]), pl = SPOTS.filter((q) => q.lvl > a && q.lvl <= b).map((q) => q.name); game.lvl = level(); ui.announce(`УРОВЕНЬ ${b}`, 'flow'); audio.ring(); if (got.length || pl.length) setTimeout(() => ui.toast([got.length ? 'Новый трюк: ' + got.join(', ') : '', pl.length ? 'открыто место: ' + pl.join(', ') : ''].filter(Boolean).join('; ')), 1600); } }

const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(65, 1, 0.15, 5200), audio = new Audio(); let renderer = null, K9 = null, hub = null, scn = null, post = null, game = null, club = null, ready = false;
let screen = 'menu', paused = false, panel = null, card = 0;
const board = () => (view === 'own' && save.career.bd ? shop.board() : BOARDS.find((b) => b.id === view) || BOARDS[0]), owned = (b) => b.own || dev() || save.boards.includes(b.id), rider = () => RIDERS.find((r) => r.id === save.rider) || RIDERS[0], spot = () => SPOTS.find((s) => s.id === save.spot) || SPOTS[0], open = (s) => level() >= s.lvl;
let view = save.board; // доску можно рассмотреть и до покупки
const isTouch = matchMedia('(pointer: coarse)').matches; document.body.classList.toggle('touch', isTouch); fillIcons();
// портреты и снимки досок сняты заранее с этих же моделей (tools/bake.mjs): меню не грузит десять героев ради картинок
const faces = {}, decks = {}; for (const r of RIDERS) faces[r.id] = `pic/r_${r.id}.jpg`; for (const b of BOARDS) decks[b.id] = `pic/b_${b.id}.png`;
const rigs = {}, rigOf = (r) => (game ? game.riders : rigs)[r.id] ||= makeRider(r);
const shop = createWorkshop({ save, store, audio, show: (b) => { hub.look(b); home.draw(); }, has: (k, v) => !!club && club.has(k, v), lock: (k, v) => (club ? club.lock(k, v) : '') });
const dress = () => { if (hub) hub.look(board(), rigOf(rider())); home.draw(); };
const stat = (b, k) => Math.max(0.08, Math.min(1, (b[k] * (1 + UP.find((q) => q[0] === k)[2] * save.up[k]) - 0.72) / 0.62));
let ask = null; const when = (k, f) => { audio.start(); if (ready) { f(); return; } ask = f; PACE.ms = 30; home.hold(k); }; // мир ещё строится: запомнили, куда идти
const home = createHome({ save, levelOf, rider, board, boards: BOARDS, get hub() { return hub; }, v3: () => new THREE.Vector3(), stats: () => Object.fromEntries(UP.map(([k]) => [k, stat(board(), k)])), open: (p) => openPanel(p), go: (k) => when(k, () => (k === 'dive' ? diveGo() : isle())), drawMap: (c) => game.world.drawMap(c), say: (t) => { const a = $('#toast'); a.textContent = t; a.className = 'on'; } });
const turn = (d) => pick(BOARDS[(BOARDS.indexOf(board()) + d + BOARDS.length) % BOARDS.length].id);
$('#prev').onclick = () => turn(-1); $('#next').onclick = () => turn(1);
$('#buy').onclick = () => { const b = board(); if (save.stars < b.price || owned(b)) return; save.stars -= b.price; save.boards.push(b.id); audio.start(); audio.ring(); pick(b.id); };
$('#dev').onchange = (e) => { save.dev = e.target.checked; if (!owned(board())) view = save.board = save.boards[0]; store(); if (game) game.lvl = level(); dress(); renderMenu(); };
document.querySelectorAll('#modes button').forEach((x) => (x.onclick = () => { save.mode = x.dataset.m; store(); renderMenu(); }));
document.querySelectorAll('#panel [data-go]').forEach((x) => (x.onclick = () => openPanel(x.dataset.go))); $('#list [data-c=nine]').onclick = () => when('nine', () => club.ladder()); document.querySelector('#panel [data-c=album]').onclick = () => when('album', () => club.album()); $('#bSea').onclick = () => when('sea', () => sea9()); $('#close').onclick = () => openPanel(null); $('#fact').onclick = dropCard;
$('#goSea').onclick = () => when('place', () => play()); $('#again').onclick = () => play(true); $('#toMenu').onclick = menu; $('#resume').onclick = () => pause(false); $('#restart').onclick = () => { pause(false); if (nowEv && nowEv.wild) sea9(); else if (nowEv) race(nowEv); else play(true); }; $('#quit').onclick = () => { pause(false); if (nowEv && nowEv.wild) { wild.over = false; wild.ashore(true); } else if (nowEv) endRace(null); else finish(true); }; $('#pbtn').onclick = () => pause(true);
$('#how').onclick = () => { $('#help').showModal(); }; $('#helpClose').onclick = () => $('#help').close(); $('#how2').onclick = () => $('#help').showModal();
document.querySelectorAll('.snd').forEach((b) => (b.onclick = toggleSound)); document.querySelectorAll('.mus').forEach((b) => (b.onclick = () => { save.music = !save.music; audio.music = save.music; store(); labels(); }));
for (const q of ['#bRace', '#bWay', '#bNews', '#bDuo']) $(q).onclick = () => when(q, () => $(q).click()); // настоящие действия придут вместе с миром
// ---------- настройки эфира и звука: лежат в паузе ----------
const OPT = [['cast', 'Комментаторы', [[2, 'болтают'], [1, 'только важное'], [0, 'молчат']]], ['voice', 'Голоса', [['chirp', 'птичьи'], ['mute', 'без звука']]], ['films', 'Старт и финиш глазами оператора', [[true, 'да'], [false, 'нет']]], ['clips', 'Записывать лучшие моменты', [[true, 'да'], [false, 'нет']]], ['calm', 'Вспышки и тряска', [[false, 'обычные'], [true, 'слабее']]]], VOL = [['amb', 'Океан и ветер', 'amb'], ['fx', 'Удары и силы', 'fx'], ['talk', 'Комментаторы, громкость', 'voice']];
function applyOpt() { const o = save.opt; if (!game) return; game.race.cast.set = o.cast; game.crew.want = true; game.films = o.films; if (game.clips) game.clips.on = o.clips; game.calm = o.calm; audio.voice = o.voice; for (const [k, , b] of VOL) audio.level(b, o[k]); if (!o.cast) game.race.cast.ui(null); }
function drawOpt() { for (const B of document.querySelectorAll('.opts9')) { B.innerHTML = ''; for (const [k, n, L] of OPT) { const i = Math.max(0, L.findIndex((q) => q[0] === save.opt[k])), b = el('button'); b.append(el('span', '', n), el('b', '', L[i][1])); b.onclick = () => { save.opt[k] = L[(i + 1) % L.length][0]; store(); applyOpt(); drawOpt(); }; B.append(b); } for (const [k, n] of VOL) { const l = el('label'), r = el('input'); r.type = 'range'; r.min = 0; r.max = 1.5; r.step = 0.05; r.value = save.opt[k]; r.oninput = () => { save.opt[k] = +r.value; applyOpt(); }; r.onchange = store; l.append(el('span', '', n), r); B.append(l); } } }
drawOpt();
// сначала страница, потом видеокарта: кнопки видны и работают, пока создаётся 3D
show('menu'); openPanel(null); home.progress(0); home.draw(); $('#load').hidden = true; await new Promise((r) => { requestAnimationFrame(() => setTimeout(r)); setTimeout(r, 150); });
// ---------- сцена ----------
try { renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); } catch { document.body.innerHTML = '<p style="padding:40px;font:20px sans-serif;color:#fff">Браузер не дал включить 3D (WebGL). Включи аппаратное ускорение в настройках браузера и обнови страницу.</p>'; throw new Error('no webgl'); }
$('#stage').append(renderer.domElement); renderer.shadowMap.enabled = true; const rest9 = () => new Promise((r) => { requestAnimationFrame(() => setTimeout(r)); setTimeout(r, 120); }); await rest9(); K9 = createU(); setU(K9.U); await rest9(); hub = createHub(renderer, K9.U);
// герой крутится пальцем или мышью, касание без движения: он отвечает
{ let id = null, x0 = 0, mv = 0; const c = renderer.domElement, on = (e) => screen !== 'play' && e.target === c; const P = new Map(); let gap = 0;
  addEventListener('pointerdown', (e) => { if (!on(e)) return; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size > 1) { gap = 0; return; } id = e.pointerId; x0 = e.clientX; mv = 0; c.style.cursor = 'grabbing'; });
  addEventListener('pointermove', (e) => { if (screen === 'play') return; if (!P.has(e.pointerId)) { c.style.cursor = e.target === c ? 'grab' : ''; return; } P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size > 1) { const [a, b] = [...P.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) hub.zoomBy(gap / g); gap = g; return; } if (e.pointerId === id) { const d = e.clientX - x0; x0 = e.clientX; mv += Math.abs(d); hub.drag(d); } });
  for (const v of ['pointerup', 'pointercancel']) addEventListener(v, (e) => { if (!P.delete(e.pointerId)) return; c.style.cursor = ''; if (e.pointerId === id) { id = null; if (v === 'pointerup' && mv < 6 && screen === 'menu') { audio.start(); if (panel && !document.body.classList.contains('ob') && innerWidth > innerHeight) openPanel(null); else hub.tap(); } } });
  addEventListener('wheel', (e) => { if (on(e)) hub.zoomBy(e.deltaY > 0 ? 1.07 : 0.935); }, { passive: true }); }

document.querySelectorAll('#cnt,.wallet').forEach((e) => (e.textContent = save.stars)); addEventListener('resize', resize);
const pxTop = Math.min(devicePixelRatio || 1, 1.6); let pxLow = Math.min(0.8, pxTop), px = pxTop, weak = false, upN = 0;
// чёткость в игре меняем только внутри: холст остаётся прежним, иначе видеокарта встаёт на полсекунды
function requal() { scn.setPx(innerHeight * px * 0.9); post.size(Math.round(innerWidth * px), Math.round(innerHeight * px)); }
function resize() {
  const w = innerWidth, h = innerHeight; if (renderer.getPixelRatio() !== pxTop) renderer.setPixelRatio(pxTop); renderer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); hub.size(w, h, pxTop); home.layout();
  if (post) { scn.setPx(h * px * 0.9); post.size(Math.round(w * px), Math.round(h * px)); }
}

// одна тёплая лампа на всю игру: горит у костра, в море стоит с нулевой силой
const ember = new THREE.PointLight(0xff8a3c, 0, 13, 1.6); scene.add(ember);
function light9() { const a = game.ember; let v = !!a; for (let q = a; q && v; q = q.parent) v = q.visible; ember.intensity = v ? a.intensity : 0; if (v) a.getWorldPosition(ember.position); }
// шейдер, который ещё собирается, пропускает кадр: предмет появится чуть позже, зато игра не замирает
const draw = () => { scn.paint(renderer, game.t, cam); light9(); renderer.waiting = 0; renderer.softCompile = !!window.__dbg && !window.__dbg.hold; try { post.render(scene, cam, game.t); } finally { renderer.softCompile = false; } eyes9 && eyes9(screen === 'play'); };
// снимок оператора: сцена рисуется ещё раз из его объектива в отдельную картинку
let PC = null, PT = null; async function shot() {
  const C = game.crew, a = innerWidth / innerHeight, W = Math.round(Math.min(a > 1 ? 1600 : 1000, innerWidth * px) / 2) * 2, H = Math.round(W / a / 2) * 2; PC ||= new THREE.PerspectiveCamera(); if (!PT || PT.width !== W || PT.height !== H) { if (PT) PT.dispose(); PT = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false }); }
  PC.near = cam.near; PC.far = cam.far; PC.aspect = a; PC.fov = C.view(PC, a < 0.8 ? 1.3 : 1); PC.updateProjectionMatrix(); const v = C.G.visible, eyes = game.fpN && game.rig.eyesOn; C.G.visible = false; if (eyes) game.rig.eyesOn(false); scn.paint(renderer, game.t, PC); post.render(scene, PC, game.t, PT); C.G.visible = v; if (eyes) game.rig.eyesOn(true);
  const d = new Uint8Array(W * H * 4); await renderer.readRenderTargetPixelsAsync(PT, 0, 0, W, H, d); renderer.setRenderTarget(null); const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), I = x.createImageData(W, H), row = W * 4; for (let y = 0; y < H; y++) I.data.set(d.subarray((H - 1 - y) * row, (H - y) * row), y * row); for (let i = 3; i < I.data.length; i += 4) I.data[i] = 255; x.putImageData(I, 0, 0);
  const u = W / 1600, F = getComputedStyle(document.body).fontFamily, g = x.createLinearGradient(0, H - 150 * u, 0, H); g.addColorStop(0, 'rgba(6,28,44,0)'); g.addColorStop(1, 'rgba(6,28,44,.72)'); x.fillStyle = g; x.fillRect(0, H - 150 * u, W, 150 * u); x.fillStyle = '#fff1d6'; x.font = `800 ${46 * u}px ${F}`; x.fillText('Девятый вал', 44 * u, H - 38 * u); x.font = `400 ${26 * u}px ${F}`; x.textAlign = 'right'; x.fillText(`${rider().name}, ${game.race.T ? game.race.T.def.name : ''}. Снял Пеликан`, W - 44 * u, H - 40 * u);
  return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92));
}

// ---------- табло ----------
const acts = createActs(), gauge = waveGauge(), breath = bubbles();
let line = []; // надписи ждут очереди, пока на экране итог волны
let annT = 0, trickT = 0, toastT = 0, waveT = 0, legT = 0, tipT = 0, tipI = 0, hintT = 0, hintI = 0;
const ui = {
  announce(txt, cls = '') { if (waveT > 0.4) { line = line.filter((q) => q[0] !== 'announce'); line.push(['announce', txt, cls]); return; } const a = $('#ann'); a.textContent = txt; a.className = 'on ' + cls; annT = 2.2; },
  toast(txt) { if (waveT > 0.4) { line = line.filter((q) => q[0] !== 'toast'); line.push(['toast', txt]); return; } const a = $('#toast'); a.textContent = txt; a.className = 'on'; toastT = 2.6; },
  trick(name, val, mult, note, rep) {
    if (game.race.on && game.race.kind !== 'trick' && val < 700 && !note) return;
    const t = $('#trick'); t.innerHTML = ''; t.append(el('b', '', name), el('span', '', '+' + fmt(val))); if (note) t.append(el('i', note === 'криво' ? 'bad' : '', note)); else if (rep > 1) t.append(el('i', 'bad', 'повтор'));
    t.className = ''; void t.offsetWidth; t.className = 'on' + (val > 4000 ? ' huge' : ''); trickT = 1.9;
  },
  live(name, t, pts) { const l = $('#live'); if (!name) { l.classList.remove('on'); return; } if (t < 0.35) return; l.classList.add('on'); l.textContent = `${name}  ${t.toFixed(1).replace('.', ',')} с  +${fmt(pts)}`; },
  wipe(why) { const w = $('#wipe'); w.innerHTML = ''; w.append(el('b', '', why), el('span', '', isTouch ? 'Жми ПРЫЖОК, чтобы всплыть' : 'Жми пробел, чтобы всплыть быстрее')); w.className = 'on'; $('#trick').className = ''; },
  respawn() { $('#wipe').className = ''; },
  wave(s, total, n, fell) { const w = $('#wave'); w.innerHTML = ''; w.append(el('small', '', fell ? 'Волна до падения' : 'Волна проехана'), el('b', '', fmt(s))); w.className = 'on'; $('#ann').className = $('#toast').className = $('#trick').className = ''; annT = toastT = trickT = 0; waveT = 3.2; addXP(s); if (!fell && game.w && game.w.leg && s > 1500 && !save.legends.includes(game.w.leg.name)) { save.legends.push(game.w.leg.name); store(); this.toast(`Легенд проехано: ${save.legends.length} из 8`); } },
  rival(name, s) { this.toast(`${name}: ${fmt(s)}`); },
  end() { finish(); },
  talk(who, text, more, opts) { const t = $('#talk'); t.hidden = !who; if (!who) return; t.innerHTML = ''; const pic = npcFace(who); t.classList.toggle('bare', !pic); if (pic) { const im = el('img'); im.src = pic; im.alt = ''; t.append(im); } t.append(el('b', '', who), el('p', '', text)); const k = el('div'), kb = (b, c, s) => { b.innerHTML = isTouch ? '' : key(c); b.append(s); }; if (opts) opts.forEach((o, i) => { const b = el('button'); kb(b, i ? 'Q' : 'E', o); b.onpointerdown = (e) => { e.stopPropagation(); tap.add(i ? 'KeyQ' : 'KeyE'); }; k.append(b); }); else { const b = el('button'); kb(b, 'E', more ? 'Дальше' : 'Понятно'); b.onpointerdown = (e) => { e.stopPropagation(); tap.add('KeyE'); }; k.append(b); } t.append(k); },
  goal(t) { $('#goal').textContent = isTouch ? (t || '').replace('пробел', 'жми ПРЫГ') : t || ''; $('#goal').hidden = !t; },
  fade(k) { $('#fade').style.background = '#071a20'; $('#fade').style.opacity = k; },
  kit(K) { acts.kit(K); },
  lock(n, l) { this.toast(`${n}: откроется на уровне ${l}`); },
  legend(l) { const c = $('#legend'); c.innerHTML = ''; c.append(el('small', '', `${l.where}, ${l.when}`), el('b', '', l.name), el('p', '', l.who ? `На доске: ${l.who}. ${l.note}` : l.note)); c.className = 'on'; legT = 11; },
};
let eyes9 = null;
resize(); dress(); const M9 = window.__marks = [['экран', performance.now() - T0]];
// время куска: спокойно 6 мс на кадр, а если игрок уже ждёт у двери, почти весь кадр
let hubC = 1, odd9 = 0; // цена кадра меню для процессора: по ней видно слабое устройство
let hubL = performance.now(), hub0 = 0, steps = 0, t9 = performance.now(); const STEPS9 = 1700;
function hubFrame(now) { if (!ready && hubC > 3 && (odd9 ^= 1)) return; const raw = now - hubL; hubL = now; const dt = Math.min(0.05, Math.max(0, raw / 1000)); if (club && club.view && club.view !== 'res') return; if (ready) hub.pace(raw, dt); { const c = performance.now(); hub.frame(dt, now); hubC = hubC * 0.92 + Math.min(12, performance.now() - c) * 0.08; if (!ready && !ask) PACE.ms = Math.min(16, Math.max(6, hubC * 3)); } if (screen === 'menu') home.tick(); if (ready && audio.ctx) audio.update(dt, { speed: 0.15, tube: 0, air: 0, near: 0.12, big: 0.5, flow: false, ride: false, under: false, chop: 0.32 }); }
const early = (now) => { if (ready) return; hubFrame(now); requestAnimationFrame(early); }; requestAnimationFrame(early);
// порция работы между кадрами: быстрому 7 мс, слабому до 20, иначе он строил бы мир минутами
const part9 = () => Math.min(20, Math.max(7, hubC * 4));
const br = async () => { steps++; if (performance.now() - t9 < (ask ? 30 : part9())) return; if (!(steps & 3)) home.progress(Math.min(0.97, steps / STEPS9)); await new Promise((r) => { let d = 0; const f = () => { if (!d) { d = 1; r(); } }; requestAnimationFrame(() => setTimeout(f)); setTimeout(f, 120); }); t9 = performance.now(); };
void hub0; hub.props(); await br();
// мир начинает строиться, когда герой уже стоит: иначе его шейдеры ждут в хвосте сотни чужих
for (const t = performance.now(); !hub.heroOn && performance.now() - t < 5000;) { t9 = 0; await br(); } M9.push(['герой', performance.now() - T0]);
for (const k of ['palm', 'rock_moss_set_01', 'colossus', 'ruins', 'reef', 'reef2', 'coast_land_rocks_03', 'namaqualand_cliff_02']) { await model(k); await br(); } await layers('land_col'); await br(); await layers('land_nor'); await br(); M9.push(['модели', performance.now() - T0]);
scn = await createScenery(scene, K9, br); post = createPost(renderer, scn.U); await br(); hub.show();
{ const l = scn.sun; l.castShadow = true; l.shadow.mapSize.set(2048, 2048); const c = l.shadow.camera; c.left = -9; c.right = 9; c.top = 9; c.bottom = -9; c.near = 1; c.far = 80; l.shadow.bias = -0.0006; l.shadow.normalBias = 0.02; l.shadow.radius = 3; }
M9.push(['природа', performance.now() - T0]); await br();
game = new Game(scene, cam, scn, ui, audio); game.riders = rigs; game.boost = (b) => Object.fromEntries(UP.map(([k, , v]) => [k, b[k] * (1 + v * save.up[k])])); scn.onThunder = () => audio.thunder();
game.prep = (o, one) => { const kids = o.children; if (one) o.children = []; renderer.setRenderTarget(post.rt); try { renderer.compile(o, cam, scene); } finally { o.children = kids; renderer.setRenderTarget(null); } }; game.ws = save.world; game.keep = store; game.gift = (n) => { save.stars += n; store(); }; game.buzz = (k) => { for (const p of navigator.getGamepads ? navigator.getGamepads() : []) if (p && p.vibrationActuator) p.vibrationActuator.playEffect('dual-rumble', { duration: 140, strongMagnitude: Math.min(1, k), weakMagnitude: k * 0.4 }).catch(() => {}); if (isTouch && navigator.vibrate) navigator.vibrate(12 + 40 * k); };
window.__sea = sea; ui.hydro = createHydroHud(game); audio.cam = cam; const rh = createRaceHud(game); Object.assign(ui, { count: rh.count, pass: rh.pass, finish: rh.finish, foeCast: rh.foeCast, voice: rh.voice, wheel: rh.wheel, wheelSel: rh.wheelSel, photo: (p) => { if (club.view === 'res') club.film9(); else if (game.race.on) rh.photo(p); }, film: (on) => { $('#film').className = on ? 'on' : ''; document.body.classList.toggle('filming', on); }, press: rh.press, cast: rh.cast, deny: rh.deny, deny3: rh.deny3, levelUp: rh.levelUp, hitMark: rh.hitMark, meet(id) { const c = save.career, first = !(c.meets ||= {})[id]; c.meets[id] = (c.meets[id] || 0) + 1; if (first) { store(); ui.toast(`Новая встреча стихий: ${MEETS[id].name}`); } }, raceEnd(res) { pend = res; } }); let pend = null;

// ---------- управление ----------
const padS = [], SPK = ['KeyE', 'KeyR', 'KeyF'], spare = () => {}; // щит, печать, обманка
const AIMK = [], UPK = [], inRace = () => screen === 'play' && !paused && game.race.on; // в гонке курсор свободен: им целятся
const down = new Set(), touch = { x: 0, y: 0, jump: false, g1: false, g2: false, g3: false, flow: false, exit: false, skip: false, a1: false, a2: false }, mb = { a1: false, a2: false };
const tap = new Set(), K = (...c) => c.some((k) => down.has(k) || tap.has(k)); // tap держит короткое нажатие до следующего кадра, иначе оно теряется
addEventListener('keydown', (e) => {
  if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && e.target.tagName !== 'INPUT' && screen === 'play') e.preventDefault(); if (e.target.tagName === 'INPUT' && e.target.type === 'text') { if (e.code === 'Enter' || e.code === 'Escape') e.target.blur(); return; } if (e.repeat) return; if (game.modal) { if (e.code === 'Escape') { if (pass.on) pass.stop(); else craft.stop(); } return; } if (card) { dropCard(); return; } if (screen === 'play' && !paused && game.open && game.world.hydro.key(e.code)) return; if (inRace()) { const n = AIMK.indexOf(e.code); if (n >= 0) { game.aim.down(n, 'key'); return; } if (e.code === 'KeyT') { game.social.down(); return; } if (e.code === 'KeyG') { game.photo.ask(); return; } if (e.code === 'KeyV') { game.race.riv.press(); return; } if (e.code === 'KeyN') { game.cctv = game.cctv ? 0 : 1; return; } const z = SPK.indexOf(e.code); if (z >= 0) { spare(z); return; } const u = game.r.state === 'air' ? -1 : UPK.indexOf(e.code); if (u >= 0 && game.race.me.pow && game.race.me.pow.pts > 0) { game.race.me.pow.up(u); return; } if (e.code === 'Escape' && game.aim.cancel()) return; } down.add(e.code); tap.add(e.code);
  if (game.modal) return; if (e.code === 'Tab' && screen === 'play' && !paused && game.open) mapOn(!$('#map').hidden ? false : true); if (e.code === 'KeyM') toggleSound(); if (e.code === 'KeyH' && screen === 'play' && !paused) game.eyes(!game.fp); if ((e.code === 'Escape' || e.code === 'KeyP') && performance.now() - pausedAt > 350) { if (screen === 'play') pause(!paused); else if (screen === 'end') menu(); else if (panel) { club.close(); openPanel(null); } }
  if (e.code === 'KeyR' && screen === 'play' && !paused) game.lineupGo(); if ((e.code === 'Enter' || e.code === 'Space') && screen !== 'play' && !club.busy && !(document.activeElement && ['BUTTON', 'INPUT'].includes(document.activeElement.tagName))) { if (screen === 'end') play(true); else if (document.body.classList.contains('ob')) $('#obGo').click(); else if (panel === 'place') play(); else if (!panel) isle(); }
});
addEventListener('keyup', (e) => { down.delete(e.code); const n = AIMK.indexOf(e.code); if (n >= 0) game.aim.up(n, 'key'); if (e.code === 'KeyT') game.social.up(); }); addEventListener('blur', () => { game.bend.cancel(); down.clear(); game.social.sel = -1; game.social.open && game.social.up(); game.aim.cancel(); if (screen === 'play' && !paused) pause(true); });
function input() {
  const i = { steer: (K('KeyA', 'ArrowLeft') ? 1 : 0) - (K('KeyD', 'ArrowRight') ? 1 : 0) - touch.x, up: K('KeyW', 'ArrowUp') || touch.y < -0.55, down: K('KeyS', 'ArrowDown') || touch.y > 0.55, jump: K('Space') || touch.jump, g1: K('KeyJ', 'KeyZ') || touch.g1, g2: K('KeyK', 'KeyX') || touch.g2, g3: K('KeyL', 'KeyC') || touch.g3, flow: K('ShiftLeft', 'ShiftRight') || !game.race.on && K('KeyF') || touch.flow, exit: K('KeyE') || touch.exit, e: K('KeyE') || touch.exit, leave: K('KeyG', 'Backspace'), skip: K('KeyT') || touch.skip, look: K('KeyB'), hop: K('KeyQ') || touch.hop, a1: mb.a1 || tap.has('m1') || touch.a1 || K('KeyU'), a2: mb.a2 || tap.has('m2') || touch.a2 || K('KeyI'), a3: K('KeyO') };
  for (const p of navigator.getGamepads ? navigator.getGamepads() : []) if (p && p.connected) {
    const b = (n) => p.buttons[n] && p.buttons[n].pressed, ax = p.axes[0] || 0, ay = p.axes[1] || 0; if (Math.abs(ax) > 0.2) i.steer -= ax; if (b(14)) i.steer += 1; if (b(15)) i.steer -= 1;
    i.up ||= ay < -0.55 || b(12); i.down ||= ay > 0.55 || b(13); i.jump ||= b(0); i.g1 ||= b(2); i.g2 ||= b(3); i.g3 ||= b(1); i.flow ||= b(5); i.exit ||= b(4); i.e ||= b(4); i.leave ||= b(9); i.a1 ||= b(6); i.a2 ||= b(7); if (game.race.on && game.r.state === 'water') { i.a3 ||= b(3); i.g2 = false; } if (game.race.on) [4, 10, 11].forEach((n, k) => { const q = !!b(n); if (q && !padS[k]) spare(k); padS[k] = q; }); i.skip ||= b(8); if (game.race.on) { i.hop ||= b(4) || b(1); i.exit = i.e = false; } i.look ||= b(11); const cx = p.axes[2] || 0, cy = p.axes[3] || 0; if (Math.hypot(cx, cy) > 0.18) game.mouse(cx * 18, cy * 14); break;
  }
  for (const k of ['jump', 'g1', 'g2', 'g3', 'flow', 'exit', 'hop', 'a1', 'a2']) if (tap.has('t_' + k)) i[k] = true;
  tap.clear(); return i;
}
// сенсор: левая половина = джойстик, справа кнопки
{ let id = null, ox = 0, oy = 0; const s = $('#stick'), n = $('#stick i');
  s.addEventListener('pointerdown', (e) => { id = e.pointerId; ox = e.clientX; oy = e.clientY; s.setPointerCapture(id); });
  s.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; touch.x = Math.max(-1, Math.min(1, (e.clientX - ox) / 55)); touch.y = Math.max(-1, Math.min(1, (e.clientY - oy) / 65)); n.style.transform = `translate(${touch.x * 34}px,${touch.y * 34}px)`; });
  const up = () => { id = null; touch.x = touch.y = 0; n.style.transform = ''; }; s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up);
  document.querySelectorAll('#pad button').forEach((b) => { const k = b.dataset.k; b.addEventListener('pointerdown', (e) => { e.preventDefault(); touch[k] = true; tap.add('t_' + k); }); for (const v of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(v, () => (touch[k] = false)); }); }

// мышь крутит камеру. Захват курсора просим по клику; если браузер не дал, камера идёт за обычной мышью
const cv = renderer.domElement; let pausedAt = 0, noLock = false; document.addEventListener('pointerlockerror', () => (noLock = true)); const lock = () => { if (isTouch || nowEv || document.pointerLockElement === cv) return; try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => { noLock = true; }); } catch { noLock = true; /* камера без захвата */ } };
{ const at = new Map(); const nd = (x, y) => [x / innerWidth * 2 - 1, 1 - y / innerHeight * 2]; addEventListener('pointermove', (e) => { if (!inRace()) return; const T = game.aim.touch; if (e.pointerType === 'touch') { if (T && T[0] === e.pointerId) game.aim.move((e.clientX - T[1]) / innerWidth * 5, 0.05 - (e.clientY - T[2]) / innerHeight * 5); } else { game.aim.move(...nd(e.clientX, e.clientY)); [game.bend.nx, game.bend.ny] = nd(e.clientX, e.clientY); game.bend.move(e.clientX, e.clientY); } if (e.pointerType === 'touch' && game.bend.on && game.bend.on.id === e.pointerId) { [game.bend.nx, game.bend.ny] = nd(e.clientX, e.clientY); game.bend.move(e.clientX, e.clientY); } }); for (const v of ['pointerup', 'pointercancel']) addEventListener(v, (e) => { const T = game.aim.touch; if (e.pointerType === 'touch' && !(T && T[0] === e.pointerId)) return; game.aim.up(null, 'icon'); if (T) game.aim.touch = null; if (e.button === 0) game.aim.up(1, 'mouse'); if (e.button === 2) game.aim.up(2, 'mouse'); });
  // вода лепится жестом: ПКМ держать, ЛКМ выпустить. mousedown, потому что второе нажатие мыши не даёт pointerdown
  cv.addEventListener('mousedown', (e) => { if (screen !== 'play' || paused || isTouch || !game.bend.usable()) return; [game.bend.nx, game.bend.ny] = nd(e.clientX, e.clientY); if (e.button === 0 || e.button === 2) game.bend.begin(e.clientX, e.clientY, e.button); });
  addEventListener('mouseup', (e) => { if ((e.button === 0 || e.button === 2) && game.bend.on) { [game.bend.nx, game.bend.ny] = nd(e.clientX, e.clientY); game.bend.release(e.button); } });
  // на телефоне: палец по воде лепит, отпустил — выпустил
  cv.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch' || screen !== 'play' || paused) return; [game.bend.nx, game.bend.ny] = nd(e.clientX, e.clientY); if (game.bend.begin(e.clientX, e.clientY)) game.bend.on.id = e.pointerId; });
  for (const v of ['pointerup', 'pointercancel']) addEventListener(v, (e) => { if (game.bend.on && game.bend.on.id === e.pointerId) { if (v === 'pointerup') game.bend.release(); else game.bend.cancel(); } });
  cv.addEventListener('pointerdown', (e) => { if (screen !== 'play' || paused || e.button === 1) return; if (e.pointerType !== 'touch' && game.bend.usable()) return; if (game.race.on && e.pointerType !== 'touch') { game.aim.move(...nd(e.clientX, e.clientY)); if (e.button === 0) game.aim.down(1, 'mouse'); else if (e.button === 2 && !(game.aim.on && game.aim.on.src !== 'mouse' ? game.aim.cancel() : game.aim.on && game.aim.on.i === 1 && game.aim.cancel())) game.aim.down(2, 'mouse'); return; } if (e.pointerType === 'touch') at.set(e.pointerId, [e.clientX, e.clientY]); else { if (document.pointerLockElement === cv || noLock) { const k = e.button === 2 ? 'a2' : e.button === 0 ? 'a1' : null; if (k) { mb[k] = true; tap.add(k === 'a1' ? 'm1' : 'm2'); } } else lock(); } });
  // камера: зажми колесо (или боковую кнопку) и веди — смотри куда хочешь. Щёлкнул без движения — вернулась за спину
  { let drag = null; const O = () => (game.orbit ||= { yaw: 0, pit: 0 });
    addEventListener('mousedown', (e) => { if (![1, 3, 4].includes(e.button) || screen !== 'play' || paused) return; e.preventDefault(); drag = { x: e.clientX, y: e.clientY, moved: 0 }; });
    addEventListener('mousemove', (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy); const o = O(); o.yaw = Math.atan2(Math.sin(o.yaw + dx * 0.008), Math.cos(o.yaw + dx * 0.008)); o.pit = Math.max(-0.35, Math.min(0.9, o.pit + dy * 0.005)); });
    addEventListener('mouseup', (e) => { if (!drag || ![1, 3, 4].includes(e.button)) return; e.preventDefault(); if (drag.moved < 6) { const o = O(); o.yaw = o.pit = 0; } drag = null; }); }
  cv.addEventListener('contextmenu', (e) => e.preventDefault()); addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') return; if (e.button === 2) mb.a2 = false; else if (e.button === 0) mb.a1 = false; }); addEventListener('blur', () => { mb.a1 = mb.a2 = false; });
  addEventListener('pointermove', (e) => { if (screen !== 'play' || paused || game.race.on) return; if (e.pointerType === 'touch') { const p = at.get(e.pointerId); if (!p) return; game.mouse((e.clientX - p[0]) * 2.4, (e.clientY - p[1]) * 2.4); p[0] = e.clientX; p[1] = e.clientY; } else if (Math.abs(e.movementX) < 300) game.mouse(e.movementX, e.movementY); });
  for (const v of ['pointerup', 'pointercancel']) addEventListener(v, (e) => at.delete(e.pointerId)); addEventListener('wheel', (e) => { if (screen === 'play' && !paused) game.wheel(e.deltaY); }, { passive: true });
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && screen === 'play' && !paused && !nowEv && !game.modal) pause(true); }); }

// ---------- экраны ----------
const nextB = () => BOARDS.find((b) => !save.boards.includes(b.id));
function rack() { game.beach.setBoards([...(save.career.bd ? [shop.board()] : []), ...BOARDS.filter(owned).map((b) => b.id)], board().id, dev() ? BOARDS[3] : owned(board()) ? nextB() : board()); }
function show(s) { screen = s; if (hub) { if (s === 'play') hub.hide(); else { hub.show(); hub.reset(); } } if (s !== 'play' && document.pointerLockElement) document.exitPointerLock(); paused = false; document.body.dataset.screen = s; $('#pause').hidden = true; if (s !== 'menu') openPanel(null); }
function shore() { game.auto = false; game.lvl = level(); game.start(spot(), 'menu', board(), rider()); $('#wipe').className = $('#legend').className = $('#tip').className = ''; ui.live(null); resize(); dress(); }
function menu() { show('menu'); shore(); renderMenu(); store(); }
function openPanel(p) { panel = p; document.body.dataset.panel = p || ''; for (const x of document.querySelectorAll('#panel section')) x.hidden = x.dataset.p !== p; $('#panel').hidden = !p; $('#panel').scrollTop = 0; if (p === 'forge') { const had = save.career.bd; void shop.board(); if (view !== 'own' || !had) useOwn(); shop.render(); } if (p) renderMenu(); home.panel(p); }
function useOwn() { void shop.board(); view = save.board = 'own'; store(); if (game && screen === 'play') { game.setLook(board(), rider()); rack(); } else dress(); }
// с пляжа в воду: серфер хватает доску и бежит, потом карточка с фактом
function play(quick) {
  const s = spot(), b = owned(board()) ? board() : BOARDS.find((x) => x.id === save.board && owned(x)) || BOARDS[0]; if (!open(s)) { openPanel('place'); return; } if (game.beach.running) return; view = b.own ? 'own' : b.id; audio.start(); audio.mute(save.sound); audio.music = save.music; lock(); openPanel(null); if (document.activeElement) document.activeElement.blur();
  launch(b);
}
function launch(b = board()) {
  if (spot().world) rack();
  const s = spot(), m = s.trial ? 'trial' : s.legends || s.world ? 'free' : save.mode; show('play'); document.body.dataset.panel = ''; game.auto = false; game.lvl = level(); game.start(s, m, b, rider()); hintI = save.seen ? 99 : 0; hintT = 0; for (const k of ['#hint', '#wipe', '#trick', '#toast', '#wave', '#legend', '#tip']) $(k).className = ''; $('#time').hidden = m === 'free'; $('#table').hidden = m !== 'contest'; resize(); ui.kit(game.kit); mapOn(false); ui.talk(null); document.body.classList.toggle('world', !!s.world); $('#fade').style.opacity = 0; $('#fade').style.background = ''; if (!window.__dbg.hold) { chill = 3; curtain(true); } if (s.world) { card = 0; $('#fact').hidden = true; lock(); if (!save.world.met) { save.world.met = true; store(); setTimeout(() => ui.toast(isTouch ? 'Слева идти, пальцем по экрану смотреть' : 'WASD идти, мышь смотреть, Shift бежать, E говорить, Tab карта'), 900); } } else { ui.goal(''); ui.announce(s.name); factCard(); }
}
// ---------- состязание ----------
function race(ev) { audio.start(); audio.mute(save.sound); audio.music = save.music; if (document.pointerLockElement) document.exitPointerLock(); openPanel(null); if (document.activeElement) document.activeElement.blur(); show('play'); document.body.dataset.panel = ''; game.auto = false; game.lvl = 99; nowEv = ev; audio.tune(ev.kind === 'lesson' ? 'sea' : ev.track === 'ninth' ? 'last' : ev.kind === 'boss' ? 'boss' : 'race'); game.start(raceSpot(ev), 'race', ev.board || board(), rider()); for (const k of ['#hint', '#wipe', '#trick', '#toast', '#wave', '#legend', '#tip', '#ann']) $(k).className = ''; $('#time').hidden = true; $('#table').hidden = true; $('#fact').hidden = true; card = 0; mapOn(false); ui.talk(null); ui.goal(''); document.body.classList.remove('world'); $('#fade').style.opacity = 0; resize(); rh.open(ev); game.race.el.prime(); if (!window.__dbg.hold) { chill = 3; curtain(true); } }
let nowEv = null; function endRace(res) { rh.close(); audio.tune('sea'); const e = nowEv; nowEv = null; if (e && e.id === 'duo') { menu(); net.finished(res); return; } if (e && e.id === 'ray9') { game.race.end(); if (res && res.place === 1) { if (!save.world.duel) save.stars += 80; save.world.duel = 1; } store(); isle(); ui.announce(res && res.place === 1 ? 'ТЫ ПЕРВЫЙ' : res ? 'РЭЙ ПЕРВЫЙ. ЕЩЁ РАЗ?' : 'РЭЙ ЖДЁТ', res && res.place === 1 ? 'flow' : ''); return; } const M9 = game.race.minds; M9.last = res && e && e.id !== 'les' && !e.gym ? M9.result(save.career.rel ||= {}) : []; game.soul.raceEnd(res && e && e.id !== 'les' && !e.gym ? res : null, e || {}); menu(); club.done(res, e || {}); if (club.view === 'res') hub.focus = 'rider'; }
function factCard() { const f = FACTS[save.fact++ % FACTS.length]; tipI = save.fact; store(); $('#fact b').textContent = f[0]; $('#fact p').textContent = f[1]; const s = spot(); $('#fact').style.setProperty('--a', s.c.mid); $('#fact').style.setProperty('--b', s.c.deep); $('#fact').hidden = false; card = 7.5; }
function mapOn(on) { $('#map').hidden = !on; if (on) game.world.drawMap($('#map canvas')); }
function dropCard() { if (!card) return; card = 0; $('#fact').hidden = true; down.clear(); tap.clear(); lock(); }
function pause(p) { if (!p && $('#pause').hidden) return; paused = p; pausedAt = performance.now(); $('#pause').hidden = !p; $('#quit').textContent = nowEv ? (nowEv.id === 'les' ? 'Пропустить урок' : nowEv.wild ? 'На берег с добычей' : 'Сойти с трассы') : 'Выйти на берег'; if (p) { if (document.pointerLockElement) document.exitPointerLock(); } else if (screen === 'play') lock(); audio.pause(p); down.clear(); tap.clear(); if (p) $('#resume').focus({ preventScroll: true }); }
const clock = (t) => `${t / 60 | 0}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function finish(quit) {
  const s = spot(), g = game, contest = g.mode === 'contest' && !quit, trial = g.mode === 'trial', done = trial && !quit, time = g.clock, falls = g.falls || 0; if (trial) { const pts = Math.round(g.score); g.waves.push(pts); g.best.wave = pts; g.score = 0; addXP(pts); } else if (g.ride) g.endWave(); g.falls = 0; const T = g.table(), place = T.findIndex((q) => q.me) + 1, prev = save.best[s.id] || 0, rec = g.best.wave > prev, bonus = contest && g.total > 0 ? [0, 60, 30, 15, 0][place] : done ? 25 : 0;
  save.stars += g.stars + bonus; if (rec) save.best[s.id] = g.best.wave; if (contest && place === 1) save.wins[s.id] = (save.wins[s.id] || 0) + 1; const pt = save.times[s.id], fast = done && (!pt || time < pt); if (fast) save.times[s.id] = time; save.seen = save.seen || hintI > 3; store();
  ui.goal(''); ui.talk(null); mapOn(false); show('end'); shore();
  $('#endTitle').textContent = done ? 'Испытание пройдено' : trial ? 'Не доехал' : contest ? ['', 'Ты первый!', 'Второе место', 'Третье место', 'Четвёртое место'][place] : 'Накатался'; $('#endScore').textContent = done ? clock(time) : fmt(contest ? g.lastTotal : g.lastBest.wave);
  $('#endNote').textContent = done ? (fast ? 'Лучшее время. ' : `Лучшее время: ${clock(pt)}. `) + `Падений: ${falls}` : (contest ? 'Сумма двух лучших волн. ' : trial ? '' : 'Лучшая волна этого выхода. ') + (rec && prev ? 'Новый рекорд этого места.' : prev && !rec ? `Рекорд: ${fmt(prev)}.` : '');
  const O = $('#endTable'); O.innerHTML = ''; O.hidden = !contest; if (contest) T.forEach((q, i) => { const li = el('li', q.me ? 'me' : ''); li.append(el('span', '', `${i + 1}. ${q.name}`), el('b', '', fmt(q.s))); O.append(li); });
  const b = g.lastBest, L = levelOf(save.xp), d = $('#endStats'); d.innerHTML = ''; for (const [k, v] of [trial ? ['Очки', fmt(b.wave)] : ['Волн поймано', String(g.lastWaves)], ['Лучший трюк', b.name ? `${b.name}, ${fmt(b.trick)}` : 'нет'], ['Самый высокий вылет', b.air.toFixed(1).replace('.', ',') + ' м'], ['Дольше всего в трубе', b.tube.toFixed(1).replace('.', ',') + ' с'], ['Ракушки', `+${g.lastStars}${bonus ? ` и ${bonus} за ${done ? 'финиш' : 'место'}` : ''}`], ['Уровень', `${L.l}, до следующего ${fmt(L.need - L.xp)}`]]) d.append(el('dt', '', k), el('dd', '', v));
}
function toggleSound() { save.sound = !save.sound; audio.mute(save.sound); store(); labels(); }
function labels() { document.querySelectorAll('.snd').forEach((b) => (b.innerHTML = icon(save.sound ? 'snd' : 'sndoff') + 'Звук')); document.querySelectorAll('.mus').forEach((b) => (b.innerHTML = icon(save.music ? 'mus' : 'musoff') + 'Музыка')); }

// портреты снимаются с самих моделей
function npcFace(who) { const k = { 'Ома': 'oma', 'Тик': 'tik', 'Рэй': 'ray' }[who]; return k ? `pic/${k}.jpg` : null; }
function kitCard(kt) { const d = el('div', 'kit'), id = kt.id; d.style.setProperty('--c', kt.col); for (const [ic, k, s] of kt.card) { const r = el('div'); r.innerHTML = icon(ic); const p = el('p'); p.innerHTML = key(k); p.append(s); r.append(p); d.append(r); } void id; return d; }
// фон карточки: мягкие тропические сумерки, размытые огни и пальмы, у каждого свой оттенок
const duskC = document.createElement('canvas'); let duskT = null;
function duskCard(r) {
  duskC.width = duskC.height = 256; const x = duskC.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256), c = new THREE.Color(r.suit2 || '#7fb8e0'), mix = (a, k) => '#' + new THREE.Color(a).lerp(c, k).getHexString(); g.addColorStop(0, mix('#6fa9d8', 0.12)); g.addColorStop(0.55, mix('#bcdcee', 0.18)); g.addColorStop(0.72, mix('#ffe0bd', 0.2)); g.addColorStop(1, mix('#4f7f96', 0.2)); x.filter = 'none'; x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  x.filter = 'blur(5px)'; x.fillStyle = 'rgba(38,84,92,.55)'; for (const [px, h, s] of [[28, 120, 1], [70, 84, 0.7], [214, 132, 1.1], [244, 90, 0.8]]) { x.fillRect(px - 2 * s, 190 - h, 4 * s, h); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; x.beginPath(); x.ellipse(px + Math.cos(a) * 17 * s, 190 - h + Math.sin(a) * 9 * s + 4, 18 * s, 3.4 * s, a * 0.7, 0, 7); x.fill(); } } x.filter = 'blur(2px)'; for (let i = 0; i < 26; i++) { const v = Math.sin(i * 91.7) * 43758.5, q = v - Math.floor(v), w = Math.sin(i * 37.1) * 9631.3, e = w - Math.floor(w); x.fillStyle = `rgba(255,${200 + 50 * e | 0},${150 + 80 * q | 0},${0.12 + 0.2 * e})`; x.beginPath(); x.arc(q * 256, 150 + e * 60, 3 + 8 * e, 0, 7); x.fill(); } x.filter = 'none';
  if (!duskT) { duskT = new THREE.CanvasTexture(duskC); duskT.colorSpace = THREE.SRGBColorSpace; } duskT.needsUpdate = true; return duskT;
}
function portraits(list = RIDERS, out = faces) {
  const N = 360, rt = new THREE.WebGLRenderTarget(N, N, { samples: 4, type: THREE.HalfFloatType }), sc = new THREE.Scene(), c = new THREE.PerspectiveCamera(26, 1, 0.1, 20), k = new THREE.DirectionalLight(0xffe6c4, 3.0), rim = new THREE.DirectionalLight(0x8fd0ff, 4.2), px = new Uint16Array(N * N * 4), cvs = document.createElement('canvas'), x = cvs.getContext('2d'); sc.add(new THREE.HemisphereLight(0xd8ecff, 0x8a6a52, 0.9), k, k.target, rim, rim.target); if (scene.environment) { sc.environment = scene.environment; sc.environmentIntensity = 0.9; } cvs.width = cvs.height = N;
  for (const r of list) {
    if (!r.rig) game.setLook(BOARDS[0], r); const rig = r.rig || game.rig, home = rig.group.parent; sc.add(rig.group); sc.background = duskCard(r); rig.reset(); for (let i = 0; i < 90; i++) rig.update(0.03, r.pose || 'shaka', {}); sc.updateMatrixWorld(true); const h = rig.head.getWorldPosition(new THREE.Vector3()), f = new THREE.Vector3(0, 0, -1).applyQuaternion(rig.head.getWorldQuaternion(new THREE.Quaternion())); f.y = 0; f.normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), r.side ?? 0.5); k.intensity = r.key || 3; c.position.copy(h).addScaledVector(f, r.near || 2.25); c.position.y += 0.12; c.lookAt(h.x, h.y - 0.07, h.z); k.position.copy(h).addScaledVector(f, 3).add(new THREE.Vector3(1.4, 2.4, 0)); k.target.position.copy(h); rim.target.position.copy(h); rim.position.copy(h).addScaledVector(f, -2.4).add(new THREE.Vector3(-1.6, 1.5, 0));
    renderer.setRenderTarget(rt); renderer.render(sc, c); renderer.readRenderTargetPixels(rt, 0, 0, N, N, px); const im = x.createImageData(N, N); for (let j = 0; j < N; j++) for (let i = 0; i < N * 4; i++) { const v = px[(N - 1 - j) * N * 4 + i]; im.data[j * N * 4 + i] = i % 4 === 3 ? 255 : 255 * Math.pow(Math.min(1, THREE.DataUtils.fromHalfFloat(v)), 1 / 2.2); } x.putImageData(im, 0, 0); out[r.id] = cvs.toDataURL('image/jpeg', 0.92); if (rig.done) rig.done(); if (home) home.add(rig.group); else sc.remove(rig.group);
  }
  renderer.setRenderTarget(null); rt.dispose();
}

function renderMenu() {
  const S = $('#spots'), s = spot(), can = open(s), lv = levelOf(save.xp); S.innerHTML = '';
  for (const q of SPOTS) {
    const b = el('button', 'spot' + (q.id === save.spot ? ' sel' : '') + (open(q) ? '' : ' lock')); for (const [k, v] of [['--a', q.c.top], ['--b', q.c.hor], ['--c', q.c.mid], ['--d', q.c.deep], ['--h', Math.min(58, 10 + q.H * 1.2) + 'px']]) b.style.setProperty(k, v);
    b.append(el('i'), el('span', '', q.name), el('small', '', !open(q) ? `уровень ${q.lvl}` : q.trial ? (save.times[q.id] ? clock(save.times[q.id]) : 'испытание') : q.legends ? `${save.legends.length} из 8` : q.world ? `островов: ${save.world.seen.length} из 6` : `${Math.round(q.H * 0.5)}–${Math.round(Math.min(62, q.H * 1.9))} м` + (save.wins[q.id] ? ', победа' : ''))); b.setAttribute('aria-pressed', q.id === save.spot); b.onclick = () => { save.spot = q.id; store(); renderMenu(); }; S.append(b);
  }
  $('#spotTag').textContent = s.tag + (save.best[s.id] ? `. Рекорд: ${fmt(save.best[s.id])}` : '');
  const b = board(), own = owned(b); $('#bName').textContent = b.name; $('#bPerk').textContent = b.perk; $('#bNo').textContent = b.own ? 'Своя' : `${BOARDS.indexOf(b) + 1} из ${BOARDS.length}`;
  for (const [k] of UP) $('#st-' + k).style.width = stat(b, k) * 100 + '%';
  const buy = $('#buy'); buy.hidden = own; buy.textContent = save.stars >= b.price ? `Доточить и забрать за ${b.price}` : `Нужно ${b.price} ракушек, у тебя ${save.stars}`; buy.disabled = save.stars < b.price; document.querySelectorAll('.wallet').forEach((w) => (w.textContent = fmt(save.stars)));
  rackUi(); { const H9 = $('#hands'), W9 = game && game.hand9; H9.innerHTML = ''; if (W9) for (const h of HAND) { const b = el('button', h.id === W9.d.id ? 'sel' : ''), ok = W9.open(h); b.append(el('b', '', h.name), ok ? h.txt : `${Math.floor(W9.d[h.need[0]])} из ${h.need[1]} ${h.need[2]}`); b.disabled = !ok; b.onclick = () => { W9.d.id = h.id; store(); renderMenu(); }; H9.append(b); } } const Rr = $('#riders'); Rr.innerHTML = ''; for (const r of RIDERS) { const x = el('button', r.id === save.rider ? 'sel' : ''), im = el('img'); if (faces[r.id]) im.src = faces[r.id]; im.alt = ''; const t = el('div'); const kt = KITS[save.world.gift[r.id] || r.kit]; t.append(el('span', '', r.name), el('small', '', `${save.world.gift[r.id] ? kt.name : r.kind}. ${r.line}`)); x.append(im, t); if (kt && r.id === save.rider) x.append(kitCard(kt)); x.setAttribute('aria-pressed', r.id === save.rider); x.onclick = () => { save.rider = r.id; dress(); renderMenu(); store(); }; Rr.append(x); }
  $('#mNine').textContent = club ? club.rank() : ''; $('#toGrow').textContent = `Уровень ${lv.l}: трюки и навыки`;
  $('#lvTxt').textContent = `до уровня ${lv.l + 1}: ${fmt(lv.need - lv.xp)}`;
  const K = $('#skills'); K.innerHTML = ''; for (const [k, l, n, key] of SKILLS) { const li = el('li', level() >= l ? 'has' : ''); li.append(el('b', '', n), el('span', '', level() >= l ? key : `уровень ${l}`)); K.append(li); void k; }
  const U = $('#ups'); U.innerHTML = ''; for (const [k, n] of UP) { const v = save.up[k], x = el('button'), pips = el('i'); for (let i = 0; i < 5; i++) pips.append(el('u', i < v ? 'on' : '')); x.append(el('b', '', n), pips, el('span', '', v >= 5 ? 'максимум' : `${upCost(v)} ракушек`)); x.disabled = v >= 5 || (!dev() && save.stars < upCost(v)); x.onclick = () => { if (v >= 5) return; if (!dev()) save.stars -= upCost(v); save.up[k]++; store(); audio.start(); audio.ring(); renderMenu(); }; U.append(x); }
  $('#devRow').hidden = !local; $('#dev').checked = save.dev; $('#modes').hidden = !!(s.trial || s.legends || s.world); $('#goSea').textContent = can ? (s.world ? 'На остров' : 'В воду') : `Нужен уровень ${s.lvl}`; $('#goSea').disabled = !can;
  document.querySelectorAll('#modes button').forEach((x) => { x.classList.toggle('sel', x.dataset.m === save.mode); x.setAttribute('aria-pressed', x.dataset.m === save.mode); });
  labels(); home.draw();
}
// доски в панели: настоящие модели, снятые сверху
function deckPics() { const w = 96, h = 276, rt = new THREE.WebGLRenderTarget(w, h, { samples: 4, type: THREE.HalfFloatType }), sc = new THREE.Scene(), k = new THREE.DirectionalLight(0xfff4e0, 2.6), c = new THREE.OrthographicCamera(-0.5, 0.5, 1.44, -1.44, 0.1, 9), px = new Uint16Array(w * h * 4), cvs = document.createElement('canvas'), x = cvs.getContext('2d'), a0 = renderer.getClearAlpha(); cvs.width = w; cvs.height = h; k.position.set(1.2, 3, 1.6); sc.add(new THREE.HemisphereLight(0xf2faff, 0xa09078, 2.1), k); c.position.set(0, 4, 0); c.up.set(1, 0, 0); c.lookAt(0, 0, 0); renderer.setClearAlpha(0); renderer.setRenderTarget(rt); for (const b of BOARDS) { const m = makeBoard(b).clone(); sc.add(m); renderer.clear(); renderer.render(sc, c); renderer.readRenderTargetPixels(rt, 0, 0, w, h, px); const im = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const s = ((h - 1 - j) * w + i) * 4, d = (j * w + i) * 4, al = THREE.DataUtils.fromHalfFloat(px[s + 3]); for (let q = 0; q < 3; q++) im.data[d + q] = 255 * Math.pow(Math.min(1, THREE.DataUtils.fromHalfFloat(px[s + q]) / Math.max(al, 0.01)), 1 / 2.2); im.data[d + 3] = al * 255; } x.putImageData(im, 0, 0); decks[b.id] = cvs.toDataURL(); sc.remove(m); } renderer.setRenderTarget(null); renderer.setClearAlpha(a0); rt.dispose(); }
function rackUi() { const R = $('#rackUi'); if (panel !== 'board') return; R.innerHTML = ''; for (const b of BOARDS) { const o = owned(b), x = el('button', (b === board() ? 'sel ' : '') + (o ? '' : 'lk')), im = el('img'); im.src = decks[b.id]; im.alt = b.name; x.title = b.name; x.append(im); if (!o) { const s = el('small'); s.innerHTML = icon('shell') + b.price; x.append(s); } x.onclick = () => pick(b.id); R.append(x); } }
function pick(id) { view = id; if (owned(board())) { save.board = view; store(); } dress(); renderMenu(); }
const at = new THREE.Vector3();

applyOpt();

// ---------- подсказки первого выхода ----------
const S = (g, ...k) => k.includes(g.r.state), HINTS = isTouch ? [
  ['sea', 'Жми ПРЫЖОК в любой момент: встанешь, как только волна поднимет', (g) => S(g, 'water'), 60],
  ['ride', 'Палец влево: вверх по волне. Вправо: вниз', (g) => Math.abs(g.r.th) > 0.8, 9], ['ride', 'Въезжай на гребень полого, и доска заскользит по кромке. Круто: улетишь в небо', (g) => S(g, 'air') || g.r.mode === 'rail', 14], ['ride', 'Палец вниз: притормозить. Козырёк накроет тебя трубой', (g) => g.best.tube > 0.7, 12],
] : [
  ['sea', 'Жди волну. ПРОБЕЛ в любой момент: встанешь на той высоте, куда она тебя подняла', (g) => S(g, 'water'), 60],
  ['ride', 'A: вверх по волне. D: вниз', (g) => Math.abs(g.r.th) > 0.8, 9], ['ride', 'Въезжай на гребень полого, и доска заскользит по кромке. Круто: улетишь в небо', (g) => S(g, 'air') || g.r.mode === 'rail', 14], ['ride', 'Держи S: козырёк накроет трубой. S вместе с A или D: пауэрслайд', (g) => g.best.tube > 0.7, 12],
];
function hints(dt) { const h = $('#hint'), H = HINTS[hintI]; if (!H || (game.open && !game.ride)) { h.className = ''; return; } const on = (H[0] === 'ride') === !!game.ride && game.r.state !== 'under'; if (!on) { h.className = ''; if (H[0] === 'sea' && game.ride) { hintI = HINTS.findIndex((q) => q[0] === 'ride'); hintT = 0; } return; } hintT += dt; if (hintT < 1.6) return; h.textContent = H[1]; h.className = 'on'; if (H[2](game) || hintT > H[3]) { hintI++; hintT = 0; h.className = ''; if (hintI >= HINTS.length) { save.seen = true; store(); } } }

// ---------- цикл ----------
let mvS = '', mvT = 0;
function moveHint(dt, g) { // подсказка приёмов живёт, пока их не запомнили
  const st = g.r.state, L = !g.moves || g.ride && g.r.age < 1.5 ? null : moveNames(st), k = $('#moves'); if (st !== mvS) { mvS = st; mvT = 9; if (L) { k.innerHTML = ''; for (const [c, n] of L) { const d = el('div'); d.innerHTML = (c ? c.split(' ').map((q) => key(q)).join('') + '<b>+</b>' : '<b>держи</b>') + key('E'); d.append(n); k.append(d); } } } mvT -= dt; const know = (g.moves?.did[st] || 0) + (save.mv?.[st] || 0); k.className = L && !g.world?.dlg && mvT > 0 && mvT < 8.4 && know < 6 && !g.can ? 'on' : ''; if (g.moves && (g.moves.did[st] || 0) >= 2 && !(save.mv?.[st] > 5)) { (save.mv ||= {})[st] = 6; }
}
let clk = '', hin = '', mapT = 0, last = performance.now(), sdt = 1 / 60, avg = 16, slowT = 0, fastT = 0, shown = 0, tabT = 0;
function hud(dt) {
  if (game.race.on) { rh.update(dt); if ((annT -= dt) < 0) $('#ann').className = ''; if ((trickT -= dt) < 0) $('#trick').className = ''; if ((toastT -= dt) < 0) $('#toast').className = ''; return; }
  const g = game, r = g.r, sea = r.state === 'sea', H = $('#hud'); H.dataset.s = g.ride ? 'ride' : r.state; shown += (g.score - shown) * Math.min(1, dt * 10); if (g.score < shown) shown = g.score; $('#score').textContent = fmt(shown); $('#mult').textContent = '×' + g.mult; $('#mult').style.setProperty('--k', Math.max(0, g.comboT / 6)); $('#mult').classList.toggle('hot', g.mult >= 5); $('#mult').classList.toggle('one', g.mult <= 1);
  if (g.mode === 'trial') { $('#time').textContent = `${clock(g.clock)}, ${Math.max(0, Math.round(g.goal - r.x))} м`; $('#time').classList.remove('low'); }
  { const q = $('#qte'), on = !!r.qte; q.hidden = !on; if (on) q.style.setProperty('--f', Math.max(0, r.qte.t / r.qte.T)); const rail = g.ride && r.mode === 'rail' && r.railT > 1; $('#bal').hidden = !rail; if (rail) $('#bal').style.setProperty('--x', Math.max(-1, Math.min(1, -r.bal))); }
  { const n = g.nv, on = !g.open && r.state === 'sea' && r.idle > 4 && n && n.eta > 7 && g.warp < 2 && legT <= 0; tipT -= dt; if (on && tipT < 0) { const f = FACTS[tipI++ % FACTS.length]; $('#tip b').textContent = f[0]; $('#tip p').textContent = f[1]; tipT = 16; } $('#tip').className = on ? 'on' : ''; if ((legT -= dt) < 0) $('#legend').className = ''; }
  if (g.mode === 'contest') { const t = Math.ceil(g.time); $('#time').textContent = clock(t); $('#time').classList.toggle('low', t <= 20); if ((tabT -= dt) < 0) { tabT = 0.5; const O = $('#table'); O.innerHTML = ''; for (const q of g.table()) { const li = el('li', q.me ? 'me' : ''); li.append(el('span', '', q.name + (q.ride ? ' едет' : '')), el('b', '', fmt(q.s))); O.append(li); } } } $('#cnt').textContent = g.stars;
  $('#vig').style.opacity = g.danger || 0; document.body.classList.toggle('inflow', g.flowT > 0);
  if (sea) { const n = g.nv, eta = n ? n.eta : 99, calm = r.idle > 5 && eta > 16; H.classList.toggle('calm', calm); $('#stam').style.setProperty('--f', r.stam); $('#stam').style.opacity = r.stam < 0.98 ? 1 : 0; const go = !!g.can; $('#prompt').classList.toggle('go', go); $('#ptxt').textContent = go ? (g.can.foam ? (isTouch ? 'ВЫПРЫГИВАЙ!' : 'ПРОБЕЛ: ВЫПРЫГНУТЬ ИЗ ПЕНЫ') : `${isTouch ? 'ВСТАТЬ' : 'ПРОБЕЛ: ВСТАТЬ'}, ВЫСОТА ${Math.max(1, Math.round(r.pos.y))} М`) : r.arm > 0 ? 'Готов. Встанешь сам, как только волна поднимет' : !n ? 'Тихо. Сет ещё далеко' : g.warp > 1 ? 'Время летит' : `Волна ${Math.round(n.w.H0)} м через ${Math.max(0, Math.round(eta))} с`; $('#arrow').style.opacity = !go && n && n.dist > 45 ? 1 : 0; if (n) $('#arrow').style.transform = `rotate(${n.rel}rad)`; $('#jet').hidden = !g.far; }
  acts.update(dt, g, g.input || {}); moveHint(dt, g);
  if (g.open) { const W = g.world, t = W.target(), mk = $('#mark'), P = $('#prompt'); { const c = W.scn.env.clock(); if (c !== clk) { clk = c; const h = +c.split(':')[0]; $('#clock').innerHTML = icon(h > 5 && h < 20 ? 'sun' : 'moon') + c; } } $('#breath').hidden = r.state !== 'dive'; breath(W.breath); { const V = W.diver, b = $('#bub9'), h = r.state === 'dive' && V.has('tear'); if (b.hidden === h) { b.hidden = !h; document.body.classList.toggle('bub', h); } if (h) { b.style.setProperty('--e', (V.en * 100).toFixed(0)); b.classList.toggle('on', V.on); } } $('#eprompt').hidden = !W.hint; if (W.hint && trickT > 0) trickT = 0; if (W.hint && W.hint !== hin) { hin = W.hint; $('#eprompt').innerHTML = isTouch ? '' : key('E'); $('#eprompt').append(W.hint); }
    P.classList.toggle('foot', r.state === 'foot' || r.state === 'dive'); if (r.state === 'sea' && !g.can && !(r.arm > 0) && !g.nv) { $('#ptxt').textContent = sea ? (W.res > 0.985 ? 'Море слушает. ПРОБЕЛ: позвать' : W.res >= 0.25 ? 'ПРОБЕЛ: позвать волну. Держи курс, она растёт' : r.sp > 1.5 ? (W.align > 0.75 ? 'Дрожь близко, держи курс' : 'Где круги чаще, туда и плыви') : 'Плыви и слушай воду') : ''; $('#arrow').style.opacity = 0; } gauge(W.res, g.t); $('#res').hidden = !(r.state === 'sea' && !g.nv); $('#jet').hidden = true;
    if (t) { at.set(lx(t.x, t.z), t.y, lz(t.x, t.z)); const d = at.distanceTo(r.pos); at.project(cam); let x = at.x, y = at.y; const back = at.z > 1; if (back) { x = x > 0 ? -9 : 9; y = 0.1; } const w = innerWidth, h = innerHeight, m = Math.max(Math.abs(x) / 0.92, Math.abs(y) / 0.78); if (back || m > 1) { x /= Math.max(m, 0.01); y /= Math.max(m, 0.01); } mk.hidden = d < 4 || !!W.dlg; mk.style.transform = `translate(${((x + 1) / 2 * w).toFixed(1)}px,${((1 - y) / 2 * h).toFixed(1)}px) translate(-50%,-100%)`; mk.className = back || Math.abs(x) > 0.915 ? (x < 0 ? 'l' : 'r') : ''; mk.textContent = `${W.toName()}, ${Math.round(d)} м`; } else mk.hidden = true;
    const R = W.ray; if (R.on && !R.wait && g.ride && g.w === R.w) { const d = Math.round(r.x - R.r.x); $('#time').hidden = false; $('#time').textContent = d >= 0 ? `Рэй позади на ${d} м` : `Рэй впереди на ${-d} м`; } else if (g.w && g.w.got != null) { $('#time').hidden = false; $('#time').textContent = `Кольца ${g.w.got} из 5`; } else $('#time').hidden = true; if (!$('#map').hidden && (mapT -= dt) < 0) { mapT = 0.2; W.drawMap($('#map canvas')); }
  } else { for (const q of ['#mark', '#eprompt', '#breath', '#res']) $(q).hidden = true; $('#clock').textContent = clk = ''; $('#prompt').classList.remove('foot'); }
  if ((annT -= dt) < 0) $('#ann').className = ''; if ((trickT -= dt) < 0) $('#trick').className = ''; if ((toastT -= dt) < 0) $('#toast').className = ''; if ((waveT -= dt) < 0) $('#wave').className = ''; if (waveT < 0.3 && line.length) { const L = line; line = []; for (const [f, ...a] of L) ui[f](...a); } hints(dt);
}
// первый показ модели дорогой: видеокарта дособирает шейдер и грузит сетку. Показываем всё гоночное один раз под затемнением
function firstDraw() {
  game.beatRing(); if (game.bend) { game.bend.init(); game.bend.dress('water'); } const R = game.race, L = [...scene.children.filter((o) => (o.isMesh || o.isSprite) && !o.visible), ...(R.wild?.on ? R.wild.warm() : []), ...R.el.parts(), ...(R.stones.all ? R.stones.all() : []), ...game.aim.meshes(), ...R.chg.meshes(), ...R.epic.meshes(), ...R.beast.meshes(), R.gate, R.riv.G, game.ringM, ...(R.side ? R.side.all || [] : [])].filter(Boolean), was = [];
  for (const o of L) o.traverse((m) => { was.push([m, m.visible, m.frustumCulled]); m.visible = true; m.frustumCulled = false; }); draw(); for (const [m, v, c] of was) { m.visible = v; m.frustumCulled = c; } R.wild?.warmed();
  const lod = []; scene.traverse((o) => { if (o.userData.lod && o.children[0]) lod.push(o); }); const seen = new Set(); for (const o of lod) { const q = o.userData.lod[0], m = o.children[0]; if (seen.has(q)) continue; seen.add(q); const w = [m.geometry, o.visible, m.frustumCulled]; m.geometry = q; o.visible = true; m.frustumCulled = false; draw(); m.geometry = w[0]; o.visible = w[1]; m.frustumCulled = w[2]; }
  draw();
}
// стекло камеры: капли после нырка и в грозу, смаз краёв на большой скорости
let wetU = false; function lens(dt) { const U = scn.U, r = game.r, un = U.uUnder.value > 0.5, play = screen === 'play', low9 = weak || game.calm; scn.nature.reef9.far = weak ? 0.6 : 1; if (wetU && !un && play) U.uWet.value = 1; wetU = un; const rest = play && !low9 ? 0.3 * U.uStorm.value : 0; U.uWet.value = low9 ? 0 : Math.max(rest, U.uWet.value - dt * 0.34); const want = play && !low9 && !un && (r.state === 'water' || r.state === 'air') && game.base ? Math.max(0, Math.min(1, (r.V / game.base - 1.02) * 2.2)) : 0; U.uSp.value += (want - U.uSp.value) * (1 - Math.exp(-dt * 4)); }
// занавес: пока шейдеры нового места собираются, время стоит, а вместо фриза видно спокойную заставку
// первое касание готового шейдера (опрос его входов) видеокарта выполняет с остановкой. Касаемся заранее: под занавесом пачкой, в игре по одному за кадр
function tend(ms) { const t = performance.now(); for (const p of renderer.info.programs) { if (kept.has(p)) continue; if (!p.isReady()) { if (ms < 5) return false; continue; } p.getUniforms(); p.getAttributes(); kept.add(p); if (performance.now() - t > ms) return false; } return true; }
// предметы, которые достроились уже в игре: собираем их шейдеры заранее и по одному, до первой встречи
const met9 = new WeakMap(); let scoutQ = [], scoutT = 2; function scout(dt) {
  if (scoutQ.length) { const o = scoutQ.pop(); if (o.parent) game.prep(o, true); return; } if (!tend(1) || (scoutT -= dt) > 0) return; scoutT = 1.5;
  scene.traverse((o) => { const m = o.material; if (!m || Array.isArray(m)) return; const k = (o.isInstancedMesh ? 1 : 0) + (o.isSkinnedMesh ? 2 : 0) + (o.receiveShadow ? 4 : 0) + (o.instanceColor ? 8 : 0), s = met9.get(m) || 0, b = 1 << k; if (s & b) return; met9.set(m, s | b); if (!renderer.properties.get(m).currentProgram || s) scoutQ.push(o); }); }
let veil = 0; const ready9 = () => renderer.waiting === 0 && tend(8) && renderer.info.programs.every((p) => p.isReady()); function curtain(on) { const f = $('#fade'); f.style.opacity = on ? 1 : 0; f.classList.toggle('wait', on); }
let chill = 0, chillT = 0; // через сколько кадров после старта гонки готовить шейдеры: лампы пляжа к этому времени погасли
function loop(now) {
  requestAnimationFrame(loop); const rawDt = Math.max(0, now - last); last = now; if (paused || window.__dbg.hold) return;
  // шаг сглаживаем: одиночный долгий кадр не дёргает картинку
  const real = Math.min(0.05, rawDt / 1000); sdt += (real - sdt) * (Math.abs(real - sdt) > 0.012 ? 0.5 : 0.12); const dt = sdt;
  if (chill) { if (chill === 3) warm(); if (chill > 1) chill--; else if ((chillT += real) > 5 || renderer.info.programs.every((p) => p.isReady()) && tend(10)) { chill = chillT = 0; try { firstDraw(); } finally { veil = 6; last = performance.now(); } } return; }
  if (veil) { if (game.open) { scn.sun.shadow.autoUpdate = true; scn.nature.shadows(true); } /* тени берега тоже рисуются впервые под занавесом */ veil -= real; if (veil <= 0 || ready9()) { veil = 0; curtain(false); } draw(); last = performance.now(); return; }
  if (screen === 'play') { if (card) { card -= real; $('#fact').style.setProperty('--f', Math.max(0, card / 7.5)); if (card <= 0) { card = 0.01; dropCard(); } return; } game.step(dt, input()); wh.step(dt); if (pend) { const q = pend; pend = null; endRace(q); } else if (screen === 'play') hud(dt); }
  else { hubFrame(now); return; }
  lens(dt); draw(); if (screen === 'play') scout(dt); if (screen === 'play') game.clips.frame(rawDt / 1000); 
  // чёткость подстраивается под видеокарту, но никогда не падает ниже честного пикселя
  if (rawDt < 200) { avg = avg * 0.96 + rawDt * 0.04; slowT = avg > 21 ? slowT + dt : 0; if (slowT > 1.5 && !weak && px <= Math.max(pxLow, pxTop * 0.88)) { weak = true; scn.U.uSsr.value = 0; pxLow = Math.min(0.62, pxLow); post.low(true); scn.sun.shadow.mapSize.set(1024, 1024); if (scn.sun.shadow.map) { scn.sun.shadow.map.dispose(); scn.sun.shadow.map = null; } slowT = 0; avg = 17; requal(); } /* слабая карта: дешевле сглаживание и тень, потом чёткость */ if (slowT > 1.5 && px > pxLow) { px = Math.max(pxLow, px * 0.86); slowT = 0; avg = 17; requal(); if (upN) upN = 9; } /* карта освободилась: возвращаем чёткость, но если снова тяжело, больше не пробуем */ fastT = avg < 17.6 && px < pxTop ? fastT + dt : 0; if (fastT > 12 && upN < 4) { fastT = 0; upN++; px = Math.min(pxTop, px * 1.12); requal(); } }
}
$('#jet').onclick = () => game.lineupGo();
document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'play' && !paused) pause(true); });
const marks = M9;
for (const k in FOES) rh.faces[k] = `pic/${k}.jpg`; for (const k of ['tsypa', 'kolibri']) rh.faces[k] = `pic/${k}.jpg`;
game.photo = new Photo(game, shot); game.race.zone = new Zone(game, game.race); game.judge = new Judge(game); game.hand9 = new Wake(game, save, store); eyes9 = createEyes(renderer, game); game.clips = new Clips(game, renderer.domElement); game.clips.on = save.opt.clips; game.soul = new Soul(game, { save, store, faces, clips: game.clips, race: (ev) => { club.start(ev); }, sea: () => sea9() }); game.mast = new Mastery(game, { save, store }); game.coach = new Coach(game, { save, store });
club = createClub({ game, save, store, audio, race, openPanel, faces, addXP, tc: rh.tc, touch: isTouch, useOwn, home() { openPanel(null); document.body.classList.remove('ob'); if (C9().tut >= 4 && screen !== 'play') isle(); else renderMenu(); } });
// вдвоём: соперник в гонке это друг из сети
const net = new Net(game, { rider: () => save.rider || RIDERS[0].id, start(seed, peer) { const c = save.career, look = RIDERS.find((r) => r.id === peer.rider) || RIDERS[0]; c.el = 'water'; c.els = ['water']; c.tut = Math.max(c.tut || 0, 4); FOES.net = { id: 'net', name: 'Друг', team: 'gale', look: { ...look }, board: 'neon', el: 'water', pace: 1, risk: 0.3, wits: 0.3, net: true }; rh.faces.net = rh.faces[look.id]; if (game.race.on) { game.race.end(); rh.close(); } club.start({ id: 'duo', rank: 9, kind: 'speed', name: 'Вдвоём', track: 'reef', foes: ['net'], seed, rep: 0, stars: 0, say: ['Друг', ''] }); } });
// свободное море: заплыв, зов Девятого вала и возвращение на берег с добычей
const wild = (game.race.wild = new Wild(game.race, save, store)), wh = createWildHud(game, (k, after) => { if (k) game.modal = false; if (k === 'sea') sea9(); else if (k === 'isle') isle(); else if (!after || screen === 'play') modal(false); });
const sea9 = () => { if (game.race.on) { game.race.end(); rh.close(); } wild.load().then(() => goWild(seaEv())); }, goWild = (ev) => { race(ev); $('#pf').hidden = false; $('#pf').textContent = 'РЫВОК'; }, C9 = () => save.career, isle = () => { audio.start(); if (home.wait) home.done(); const c = C9(); c.on = true; c.el ||= 'water'; if (!c.els.includes('water')) c.els.push('water'); if (c.tut < 4) c.tut = 4; save.spot = 'world'; store(); launch(); };
// дайвинг: сразу над рифом Рассветной, где глубина уже есть, но дно ещё светлое
function diveGo() { isle(); const at9 = scn.T.at, r = game.r, W = game.world; let X = 34, Z = -250; while (Z > -420 && at9(X, Z) > -7.5) Z -= 1; r.state = 'foot'; r.x = lx(X, Z); r.z = lz(X, Z); r.y = 0; r.pos.set(r.x, 0, r.z); r.skim = r.fx = r.fz = r.vy = 0; game.cy = r.a = -PI9 / 2; W.toBoard(1); W.goDive(); }
const PI9 = Math.PI;
// остров это и есть меню: гонки, газета, путь и работа над доской открываются на берегу, поверх живого мира
const craft = createCraft({ audio, onClose: () => modal(false) }), modal = (on) => { game.modal = on; if (on) { down.clear(); if (document.pointerLockElement) document.exitPointerLock(); } else lock(); };
const watch9 = (q) => { modal(true); const t = setInterval(() => { if (!document.querySelector(q)) { clearInterval(t); if (game.modal && screen === 'play') modal(false); } }, 200); };
game.hull = new Hull(game, { save, store });
// новая доска не стирает прежнюю: старая со всей историей уходит на стену, её можно вернуть
const pass = createPassport({ save, store, close: () => modal(false), work: (k) => game.world.work(k), fit() { shop.reset(); useOwn(); store(); }, take(i) { const c = C9(), o = c.shelf.splice(i, 1)[0]; book(c); c.shelf.unshift(c.bd); c.bd = o; shop.reset(); useOwn(); store(); } });
ui.passport = () => { if (!C9().bd) return ui.craft('shape', save.world.log || 'cedar'); modal(true); useOwn(); pass.open(); };
ui.craft = (k, log, then) => { modal(true); const c = C9(), old = c.bd, anew = k === 'shape' && save.world.step > 4 && !!old, d = craft.start(old), was = flaws(old).length; if (old) book(c); if (anew) { delete d.h; delete d.sc; delete d.dm; d.df = []; d.wk = {}; } if (c.bd && !c.bd0) c.bd0 = { ...c.bd }; if (k === 'shape' && save.world.step < 5) { d.core = log; d.wk = {}; } d.core ||= log; craft.run(k, d, ['wave', 'sun', 'wing'], (b, q) => { b.name = anew ? `Доска ${(c.shelf || []).length + 2}` : old ? old.name : 'Моя'; if (anew) (c.shelf ||= []).unshift(old); c.bd = b; const h = book(c); if (k === 'shape') note(h, 'born', `Выстругана: ${(CORE[b.core] || CORE.cedar).name.toLowerCase()}`); if (k === 'wax') b.sc = []; const m = was - flaws(b).length; if (k === 'fix' && m > 0) { b.dm = 0; h.fixed += m; note(h, 'fix', `Починка: ${q > 0.85 ? 'шов почти не видно' : q > 0.65 ? 'держится крепко' : 'грубо, но держит'}`); } for (const [t, v] of [['shape', b.shape], ['art', b.art], ['mat', 'wood']]) if (!c.parts[t].includes(v)) c.parts[t].push(v); shop.reset(); useOwn(); store(); if (then) then(q); }); };
ui.flaws = () => flaws(C9().bd).length;
ui.hub = (k) => { if (k === 'race') { menu(); club.go(); } else if (k === 'lesson') { menu(); club.lesson(); } else if (k === 'news') { game.soul.show().then(() => watch9('.paper')); modal(true); } else { modal(true); wh.sheet(wild.path, null); } };
Object.assign(ui, { wild: wh, wildGo(k) { if (k === 'giant') { rh.close(); goWild(giantEv()); wh.clear(); return; } const B = wild.bag, P = wild.path; game.race.end(); rh.close(); nowEv = null; audio.tune('sea'); save.stars += B.pearls + (B.gems || 0) * GEM; logSea(C9(), B.dist, game.board.own ? 'own' : game.board.id); save.gems = (save.gems || 0) + (B.gems || 0); P.w.best.dist = Math.max(P.w.best.dist, B.dist || 0); P.w.best.bag = Math.max(P.w.best.bag, B.pearls); store(); game.soul.seaEnd(B); isle(); modal(true); wh.sheet(P, B); }, sea: sea9, duel: () => club.start({ id: 'ray9', rank: 9, kind: 'speed', name: 'Один на один', track: 'lagoon', foes: ['ray'], seed: 9, pace: 0.95, rep: 0, stars: 0, say: ['Рэй', 'Одна дистанция, ты и я.'] }), way: () => ui.hub('way') });
$('#bRace').onclick = () => club.go(); $('#bWay').onclick = () => { audio.start(); wh.sheet(wild.path, null); }; wild.load();
game.soul.badge(); $('#bNews').onclick = () => { audio.start(); game.soul.show(); };
$('#bDuo').onclick = () => { audio.start(); net.open(); };
{ const room = new URLSearchParams(location.search).get('room'); if (room) net.open(room); }
window.__dbg = { craft, pass, isle, modal, put(X, Z, a, p = 0.1) { const r = game.r, W = game.world; r.state = 'foot'; r.x = lx(X, Z); r.z = lz(X, Z); r.y = W.floor(X, Z, 9); r.ground = true; r.skim = r.fx = r.fz = r.vy = 0; r.pos.set(r.x, r.y, r.z); game.cy = r.a = a; game.cp = p; }, net, club, shop, useOwn, endRace, dropCard, launch, race, FOES, openPanel, addXP, levelOf, portraits, faces, BOARDS, SPOTS, RIDERS, hold: false, hud, renderer, play, menu, save, CONTEST, scn, cam, draw: () => (screen === 'play' ? draw() : hub.frame(0, 0)), hub, home, bake: { portraits, deckPics, faces, decks }, frame(n, inp, dt = 1 / 60) { for (let i = 0; i < n; i++) game.step(dt, { steer: 0, ...inp }); this.draw(); } };
marks.push(['игра', performance.now() - T0]);
function warm() { // шейдер зависит от числа горящих ламп: лампы спрятанных мест гасим, иначе готовится не тот вариант
  const hid = [], lamps = []; cam.layers.enableAll(); scene.traverse((o) => { if (o.isLight && o.visible) for (let q = o.parent; q; q = q.parent) if (!q.visible) { lamps.push(o); break; } }); for (const o of lamps) o.visible = false;
  scene.traverse((o) => { if (!o.visible && !o.isLight) { hid.push(o); o.visible = true; } }); renderer.setRenderTarget(post.rt); renderer.compile(scene, cam); post.prep(); hid.forEach((o) => (o.visible = false)); lamps.forEach((o) => (o.visible = true)); }
// мир один раз встаёт в то состояние, в котором его увидит игрок: собираются ровно те шейдеры, что понадобятся
for (const b of BOARDS) if (owned(b)) { makeBoard(b); await br(); } rack(); await br();
game.lvl = level(); game.start(SPOTS[0], 'free', board(), rider()); dress(); await br(); game.beatRing(); await br(); game.bend.init(); game.bend.dress('water'); await br();
{ const seen = new Map(), gather = () => { const L = []; scene.traverse((o) => { const m = o.material; if (!m || Array.isArray(m)) return; const k = (o.isInstancedMesh ? 1 : 0) + (o.isSkinnedMesh ? 2 : 0) + (o.receiveShadow ? 4 : 0) + (o.instanceColor ? 8 : 0), v = seen.get(m) || 0; if (v & (1 << k)) return; seen.set(m, v | (1 << k)); L.push(o); }); return L; }; cam.layers.enableAll();
  hub.hide(); scn.paint(renderer, game.t, cam); renderer.setRenderTarget(null); hub.show(); await br(); // небо и отражения: от них тоже зависит, какие шейдеры нужны
  // лампы спрятанных мест в счёт не идут: от числа ламп зависит сам шейдер
  const prep = (o, one) => { const off = []; scene.traverse((q) => { if (q.isLight && q.visible) for (let p = q.parent; p; p = p.parent) if (!p.visible) { off.push(q); break; } }); for (const q of off) q.visible = false; try { game.prep(o, one); } finally { for (const q of off) q.visible = true; } };
  const busy = () => renderer.info.programs.filter((p) => !p.isReady()).length; prep(game.rig.group); await br(); for (const o of gather()) { prep(o, true); await br(); } marks.push(['отдано карте', performance.now() - T0]);
  // видеокарта собирает шейдеры, процессор в это же время лепит живность
  while (game.life.left > (ask ? 6 : 0)) { await game.life.pump(); await br(); } marks.push(['живность', performance.now() - T0]); for (const o of gather()) { prep(o, true); await br(); } post.prep(); await br();
  // картинки уходят в видеокарту здесь, по одной за кадр, а стопки картинок по слою: иначе всё это ложилось на первый кадр острова
  const calm = async () => { const gl = renderer.getContext(), f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); for (let i = 0; i < 120 && gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED; i++) { t9 = 0; await br(); } gl.deleteSync(f); };
  { const P = renderer.properties, T9 = new Set(), take = (x) => { if (x && x.isTexture && !x.isRenderTargetTexture && x.version > 0 && x.image && !P.get(x).__webglTexture) T9.add(x); };
    scene.traverse((o) => { for (const m of [].concat(o.material || [])) { for (const k in m) take(m[k]); const u = P.get(m).uniforms || m.uniforms; for (const k in u) { const v = u[k] && u[k].value; Array.isArray(v) ? v.forEach(take) : take(v); } } });
    for (const x of T9) { if (!ask && (x.image.width || 0) >= 1024) await calm(); if (!x.isDataArrayTexture) { renderer.initTexture(x); await br(); continue; }
      const n = x.image.depth; for (let i = 0; i < n; i++) { x.addLayerUpdate(i); if (i) x.needsUpdate = true; renderer.initTexture(x); await br(); } }
    const all = []; scene.traverse((o) => { if (o.geometry && (o.isMesh || o.isPoints || o.isLine) && o.geometry.attributes.position) all.push(o); }); for (const o of all) { renderer.upload9(o); await br(); } marks.push(['картинки', performance.now() - T0]); }
  for (let i = 0; i < 400 && busy(); i++) { t9 = 0; await br(); } await calm(); // пусть видеокарта сначала разберёт присланное
  while (!tend(ask ? 60 : 1)) { t9 = 0; await br(); } } // первое касание тоже здесь, по одному за кадр
marks.push(['шейдеры', performance.now() - T0]); game.start(spot(), 'menu', board(), rider()); dress(); await br(); ready = true; PACE.ms = 6; home.progress(1, true); dress(); if (panel) openPanel(panel); else renderMenu(); store(); marks.push(['мир готов', performance.now() - T0], ['шагов', steps]); window.__game = game; window.__load = performance.now() - T0; last = performance.now(); requestAnimationFrame(loop);
if (ask) { const f = ask; ask = null; PACE.ms = 6; $('#toast').className = ''; home.done(); f(); }
// необязательное: живность и ведущие лепятся после, по одному и только пока открыто меню
// кто нажал рано, тот не ждёт кита и корабль: они долепятся порциями уже в игре
(async () => { while (game.life.left) { await new Promise((r) => setTimeout(r, 400)); await game.life.pump(); } })();
slices(game.world.mapGen(900), 5).then(() => setTimeout(() => { if (!game.crew.ok) game.crew.load(); }, 1500)); // бумажная карта и ведущие: по одному, когда всё остальное готово
}
