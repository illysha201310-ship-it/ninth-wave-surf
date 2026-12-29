// Открытый мир: ходьба, ныряние, зов волны, люди островов. Сюжет: своя доска руками, ответ воды, другие, кто её слышит, Девятый вал.
// Всё живое считается в системе волны (локально), а суша, люди и жемчужины стоят в мировых координатах.
import { Dive } from './dive.js';
import { Hydro } from './hydro.js';
import * as THREE from '../vendor/three.module.js';
import { sea, makeWave, stepWave, wx, wz, lx, lz, fr, seaY, amb, bend, frame, newFrame } from './wave.js';
import { makeRider } from './rider.js';
import { makeBoard, BOARDS } from './boards.js';
import { ISLES } from './terrain.js';
import { Road } from './road.js';
import { rideCore, vOf, fOf } from './ride.js';

const PI = Math.PI, TAU = PI * 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt)), ang = (a) => Math.atan2(Math.sin(a), Math.cos(a)), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const HEAD = 0.607; // серфер едет по волне наискосок: этот угол и есть его курс в системе волны
const PEOPLE = {
  oma: { id: 'oma', body: 'human', name: 'Ома', x: 5, z: -223.4, fur: '#a8714f', belly: '#c08a66', dark: '#3b2c5a', hair: '#e8e4ea', suit: '#7a5ab8', suit2: '#ffd98a', iris: '#6a4a2a', cut: 'knot' },
  tik: { id: 'tik', body: 'human', name: 'Тик', x: 17, z: -223.3, k: 0.84, fur: '#c98a5e', belly: '#e0a880', dark: '#1d5f7a', hair: '#ffb12e', suit: '#23a6b8', suit2: '#fff1d6', iris: '#3f8f9a', cut: 'spike' },
  ray: { id: 'ray', body: 'human', name: 'Рэй', x: -15.3, z: -225.4, fur: '#e8bd9a', belly: '#f4d0b2', dark: '#1a2036', hair: '#2b3a6b', suit: '#2c3f8f', suit2: '#8fe6ff', iris: '#3f7fd0', cut: 'braid' },
};
const TALK = {
  start: ['Дышишь. Это главное. Доску твою море вернуло двумя половинками, а тебя целиком.', 'Не горюй о ней. Чужая доска везёт. Своя слушается.', 'Море вчера выложило на берег три дерева. Обойди их, потрогай. Какое отзовётся, то и неси Тику.'],
  wood: ['Кедр у старого корабля, олива под своим деревом, бальза за пирсом. Не торопись: с этим деревом тебе жить.'],
  tikWood: ['О-о-о, да это же оно! Чувствуешь, как пахнет? Клади, клади!', 'Я держу, ты строгаешь. Мои доски все кривые, зато у меня опыт. Кривой.'],
  tikShape: ['Смотри, какая! Только кромка тупая, как моя голова утром.', 'Камень у Рэя. Он будет ворчать. Не бойся, он на всех ворчит.'],
  rayEdge: ['Кромка это не украшение. Тупая скользит, острая держит. Между ними падение.', 'Прижимай, но не жги. Камень сам скажет, когда хорошо: он звенит.'],
  rayDone: ['Годится. Для первой.', 'Воск у Омы. Скажи, что я поздоровался. Нет, не говори.'],
  omaWax: ['Рэй опять не поздоровался? Ну и ладно, я слышала, как камень звенел.', 'Воск держит ноги, а знак помнит, чья доска. Выбирай знак и три.'],
  omaGo: ['Вот теперь она твоя. Иди на глубину, держи курс и слушай, как дрожит вода. Где дрожь чаще, туда и плыви.', 'Поймаешь волну, не дёргайся. Веди доску длинной дугой, вверх и вниз. И смотри, что ответит.'],
  wait: ['Иди от берега на глубину. Круги пойдут чаще, тогда зови. Придут большие валы.'],
  gift: ['Вода поднялась сама? Рядом с доской, как собака у ноги? Садись. Рассказывать буду долго.', 'Раньше волны шли на голос. Их звали домой, как лодки. Потом кто-то сказал: это сила. И все захотели больше.', 'Вода не ушла. Она просто перестала отвечать тем, кто приказывает.', 'Тебе ответила. Значит, просить ты умеешь. Проведи по ней рукой, как по гриве: она подхватит, поднимет, довернёт. Но поедешь всё равно ты.', 'И ты такой не один. Рэй слышит. Вольт слышит, Мила, Мако. Кто-то давно слушает только себя. Разберёшься.'],
  try: ['Выйди в море от досок. Зажми кнопку мыши и веди рукой: линия это течение, вверх это подъём, вбок это вираж. Три раза, и рука запомнит.'],
  tik0: ['Рука тёплая? После воды всегда тёплая. У меня нет. Я проверял на супе.', 'Зато я разложил на валах ракушки! Прямо дугой, как ты ездишь. Собери мне одну дорожку почти целиком.'],
  tik1: ['Дорожка ждёт! Выходи в море и веди доску прямо по ракушкам.'],
  ray0: ['Видел твои дуги. С пирса. Случайно.', 'Меня вода тоже слышит. Я быстрее всех и поэтому чаще всех падаю. Одна дистанция, ты и я. Поехали.'],
  ray1: ['Ещё раз? Я на старте.'],
  rayAsk: 'Честно выиграно. Теперь ты знаешь: воду можно гнать, а можно слушать. Я гоню. Ома слушает. А ты?',
  night: ['Днём море говорит, ночью поёт. Выйди в море, когда вода светится.', 'Ложись у огня. Я разбужу, как взойдёт луна.'],
  nine: ['Ты слышишь? Нет, не ухом. Доской. Девятый идёт.', 'Его боялись, на него охотились, его проклинали. Прокатиться с ним до конца никто не попросил.', 'Выйди в море и жди. Когда его объявят, плыви к нему. Не бейся с ним. Проедь.'],
  endFast: ['Прошёл с тобой до самых ворот. И не сбросил. А ты ведь гнал.', 'Рэй стоял на пирсе и забыл включить секундомер. Запомни этот день, второго такого не будет.', 'Вода ответила на скорость. Что ж. Может, это я чего-то не знала.'],
  endSlow: ['Он ушёл тихо. Так уходят, когда их наконец услышали.', 'Первый остров лежит там, под водой. Говорят, он поднимется, когда Девятого проводят девять раз. Я считала. Это был первый.', 'Садись. Суп горячий, а море подождёт. Оно теперь тебя знает.'],
  oma7: ['Море никуда не денется. Плыви, куда смотришь.'], tikIdle: ['Я ничего не трогал! Почти. Оно само упало.'], rayIdle: ['Не сейчас. Слушаю камень.'],
};
const LOGS = { cedar: ['Кедр', 'Обломок киля. На нём кто-то десять лет плыл домой, и дерево запомнило дорогу. Держит ход и прощает ошибки.'], olive: ['Олива', 'Плотная, тяжёлая, корнями держала берег. Из такой когда-то вырезали порог дома. Цепко режет дугу.'], raft: ['Бальза', 'Плот, который нимфа построила, чтобы отпустить. Лёгкая, почти смеётся в руках. Высоко летит.'] };
// главы истории: цель, куда вести стрелку, кто из людей ждёт на месте
export const STEPS = [
  { goal: 'Поговори с Омой у навеса', to: 'oma' }, { goal: 'Найди дерево для своей доски', to: 'wood' }, { goal: 'Отнеси дерево Тику в мастерскую', to: 'tik' }, { goal: 'Заточи кромку на камне у Рэя', to: 'ray' }, { goal: 'Возьми у Омы воск и выбери знак доски', to: 'oma' },
  { goal: 'Первая волна: плыви от берега на глубину и держи курс. Когда вода задрожит, жми пробел. В море проведи три длинные дуги' }, { goal: 'Расскажи Оме, что сделала вода', to: 'oma' }, { goal: 'Выйди в море от досок и трижды проведи воду рукой', to: 'boards' }, { goal: 'Тик придумал дорожку из ракушек', to: 'tik' }, { goal: 'Рэй зовёт на гонку один на один', to: 'ray' }, { goal: 'Рэй хочет что-то спросить', to: 'ray' },
  { goal: 'Прокатись в море ночью, когда вода светится. Ома знает, как дождаться', to: 'oma' }, { goal: 'Выйди в море и проедь Девятый вал до конца', to: 'boards' }, { goal: 'Расскажи Оме о Девятом', to: 'oma' }, { goal: '' },
];

export class World {
  constructor(g) {
    this.g = g; this.scn = g.scn; this.T = g.scn.T; this.W = g.scn.W; this.res = 0; this.ph = 0; this.vein = -1.2; this.on = false; this.dlg = null; this.arm = null; this.breath = 1; this.C = V3();
    this.npc = {}; for (const [k, d] of Object.entries(PEOPLE)) { const rig = makeRider(d), G = new THREE.Group(); G.add(rig.group); G.scale.setScalar(d.k || 1); this.W.add(G); this.npc[k] = { d, rig, G, X: d.x, Z: d.z, y: 0, a: -PI / 2, near: 0 }; }
    // соперник едет на той же физике, что и игрок
    const b = makeBoard(BOARDS.find((q) => q.id === 'bolt')).clone(); this.ray = new Racer(g, this.npc.ray, b); this.road = new Road(this); this.diver = new Dive(this); this.hydro = new Hydro(this);
  }
  get st() { return this.g.ws; }
  // старые дары (упругость, нить, лёд) на острове и в свободном море не действуют: воду ведёт рука
  kitOf(def, s = this.g.spot) { return s && (s.world || s.isle) ? null : def.kit || null; }

  // ---------- вход и выход ----------
  enter() {
    const g = this.g, r = g.r; this.on = true; this.road.stop(); this.road.warm(); this.hydro.build(); this.res = 0; this.dlg = null; this.arm = null; this.wv = null; this.breath = 1; this.lastIsle = null; this.fadeK = 0; this.ray.stop(); this.ray.stay = false; this.scn.nature.turtle.call = null;
    r.state = 'foot'; r.x = lx(1.2, -245.5); r.z = lz(1.2, -245.5); r.a = PI / 2; r.fx = r.fz = 0; r.vy = 0; r.skim = 0; r.y = this.floor(1.2, -245.5, 9); r.ground = true; r.pos.set(r.x, r.y, r.z); g.cy = PI / 2; g.cp = 0.1; g.ty = NaN; this.pick(); this.saw = new Set(); this.arcs = 0; this.glow9 = 0; this.gone = false;
    { const w = this.sea9, s = this.st; if (s.step === 7 && (w.n.form || 0) - (s.f0 || 0) >= 3) { s.step = 8; g.keep(); setTimeout(() => g.ui.announce('РУКА ЗАПОМНИЛА ВОДУ', 'flow'), 1200); } if (s.step === 12 && w.giants > (s.g0 || 0)) { s.step = 13; g.keep(); } if (s.step === 5 && this.woke) { s.step = 6; g.keep(); } if (s.step === 8 && s.l0 != null && (w.n.line || 0) > s.l0) { s.step = 9; s.rings = 5; g.keep(); } if (s.step === 9 && s.duel) { s.step = 10; g.keep(); } if (s.step === 11 && s.moon) { s.step = 12; s.g0 = w.giants; g.keep(); setTimeout(() => g.ui.toast('Глубоко внизу что-то повернулось. Ома уже на ногах'), 1500); } } this.logs(); this.goal(); g.kit.set(this.kitOf(g.riderDef));
  }
  get yard() { return this.scn.nature.yard; }
  get sea9() { return this.g.race.wild ? this.g.race.wild.path.w : { n: {}, giants: 0, got: [], rep: {} }; }
  logs() { for (const q of this.yard.logs) q.m.visible = this.st.step < 2; }
  // дуга на первом выходе в море (зовёт wild.js): на третьей вода отвечает сама
  arc() { const g = this.g, w = g.w; if (!this.st || this.st.step !== 5 || !w || this.woke) return; if (++this.arcs >= 3) this.wake9(); else g.ui.toast(this.arcs === 1 ? 'Вода дрогнула. Ещё дугу' : 'Она идёт рядом. Ещё одну'); }
  wake9() { const g = this.g; this.woke = true; this.glow9 = 4.5; g.ui.announce('ВОДА ОТВЕТИЛА', 'flow'); g.audio.flow(); g.addFlow(1); g.kick = 1; g.r.V += 3; }
  leave() { this.on = false; this.hydro.leave(); this.road.stop(); this.dlg = null; this.g.ui.talk(null); this.g.ui.goal(''); this.ray.stop(); this.scn.U.uCall.value.w = 0; this.scn.nature.turtle.call = null; }
  goal() { const s = this.st, v = this.road?.st.v.length || 0; this.g.ui.goal(s.step === 14 ? (v < 5 ? `Голоса островов: ${v} из 5. Плыви за птицами, вал отнесёт` : s.road.song ? '' : 'Сыграй песню островов на камне у деревни') : s.step === 8 && s.l0 != null ? 'Выйди в море и собери для Тика одну линию ракушек почти целиком' : STEPS[s.step].goal); }
  advance(n) { if (n <= this.st.step) return; this.st.step = n; if (n === 7) this.st.f0 = this.sea9.n.form || 0; if (n === 12) this.st.g0 = this.sea9.giants; this.g.keep(); this.logs(); this.goal(); this.g.audio.ring(); }
  toName() { return { oma: 'Ома', tik: 'Тик', ray: 'Рэй', wood: 'Дерево', boards: 'Доски' }[STEPS[this.st.step].to] || ''; }
  target() { const s = STEPS[this.st.step]; if (!s.to) return null; if (this.st.step === 8 && this.st.l0 != null) return this.C.set(0.4, this.T.at(0.4, -240) + 1.9, -240); if (s.to === 'wood') { const r = this.g.r, X = wx(r.x, r.z), Z = wz(r.x, r.z), L = this.yard.logs, F = L.filter((q) => !this.saw?.has(q.id)), q = (F.length ? F : L).slice().sort((a, b) => Math.hypot(a.x - X, a.z - Z) - Math.hypot(b.x - X, b.z - Z))[0]; return this.C.set(q.x, this.T.at(q.x, q.z) + 1.1, q.z); } if (s.to === 'boards') return this.C.set(0.4, this.T.at(0.4, -240) + 1.9, -240); const n = this.npc[s.to]; return this.C.set(n.X, n.y + 2.1, n.Z); }

  // ---------- земля под ногами ----------
  floor(X, Z, y) { let h = this.T.at(X, Z); if (X > 23 && X < 25 && Z > -262.4 && Z < -237.4 && y > 0.7) h = Math.max(h, 1.42); for (const u of this.scn.nature.huts) if (y > u.y - 1.0 && Math.hypot(X - u.x, Z - u.z) < 2.45) h = Math.max(h, u.y + 0.09); return this.scn.nature.yard.floor(X, Z, y, h); }
  foot(dt, inp) {
    if (this.g.moves) inp = this.g.moves.lift.drive(dt, inp);
    const g = this.g, r = g.r, K = g.kit, f = (inp.up ? 1 : 0) - (inp.down ? 1 : 0), s = -inp.steer, look = g.cy; let dx = Math.cos(look) * f - Math.sin(look) * s, dz = Math.sin(look) * f + Math.cos(look) * s; if (inp.dir) [dx, dz] = inp.dir; const L = Math.hypot(dx, dz), go = L > 0.2; if (L > 1) { dx /= L; dz /= L; }
    const X = wx(r.x, r.z), Z = wz(r.x, r.z), gy = this.floor(X, Z, r.y), wade = clamp(-gy / 0.7, 0, 1); r.run = go && inp.flow; const top = (go ? (r.run ? 8.6 : 4.8) : 0) * (1 - 0.5 * wade), acc = r.ground ? 9 : 2.2;
    if (r.ground || go) { r.fx = damp(r.fx, dx * top, acc, dt); r.fz = damp(r.fz, dz * top, acc, dt); } if (go) r.a += clamp(ang(Math.atan2(dz, dx) - r.a), -11 * dt, 11 * dt);
    // ЛКМ: у воды бросить доску и скользить, на песке рывок своим телом. ПКМ: пустить камешек
    this.wet = gy < 0.5 && gy > -0.5 ? 1 : 0; const cx = Math.cos(look), cz = Math.sin(look), id = K.id, hot = K.p1 && K.rec <= 0; if (hot && r.skim > 0) { r.skim = 0; r.vy = 6.5; r.ground = false; g.audio.jump(0.4); K.rec = 0.4; K.act('air', 0.3); }
    else if (hot && this.wet) { K.rec = 0.5; r.skim = 6; r.sv = Math.max(r.sp, 4) + 5.5; r.a = go ? Math.atan2(dz, dx) : look; r.vy = 2.6; r.ground = false; g.audio.whoosh(); g.audio.splash(0.35); g.kick = 0.7; g.burst(r.pos, 24, 0.2, 4); }
    else if (hot) { K.rec = 0.9; g.kick = 0.6; if (id === 'elastic') { K.arm = { pt: V3(r.x + cx * 17, Math.max(this.floor(wx(r.x + cx * 17, r.z + cz * 17), wz(r.x + cx * 17, r.z + cz * 17), 99), 0) + 0.4, r.z + cz * 17), t: 0, T: 0.6 }; r.vy = 8.5; r.fx = cx * 15; r.fz = cz * 15; } else if (id === 'thread') { r.vy = 11.5; r.fx = cx * 8; r.fz = cz * 8; } else { const s = id === 'mantis' ? 17 : 12; r.fx = cx * s; r.fz = cz * s; r.vy = id === 'ice' ? 0 : 4; r.a = look; } if (id === 'mantis') K.act('mantis', 0.35); r.ground = false; g.audio.whoosh(); }
    if (r.skim > 0) return this.skimming(dt, inp);
    if (K.v2.id === 'stone' && r.ground) { if (inp.a2 && !K.st) { K.sc = Math.min(1, (K.sc || 0) + dt * 1.1); K.act('windup', 0.12); } else if (K.up2 && K.sc > 0.05) { r.a = look; K.toss(K.sc); K.sc = 0; } else K.sc = 0; } else K.sc = 0;
    const glide = id === 'thread' && inp.a2 && !r.ground; if (glide) { r.vy = Math.max(r.vy, -1.8); r.fx = damp(r.fx, Math.cos(look) * 9, 1.5, dt); r.fz = damp(r.fz, Math.sin(look) * 9, 1.5, dt); }
    const press = inp.jump && !r.jh; r.jh = !!inp.jump; if (press && r.ground) { r.vy = K.id === 'elastic' ? 10.5 : K.id === 'mantis' ? 9 : 7.4; r.ground = false; g.audio.jump(0.3); }
    // шаг с упором в крутой склон: скользим вдоль него
    const step = (vx, vz) => { const nx = r.x + vx * dt, nz = r.z + vz * dt, h = this.floor(wx(nx, nz), wz(nx, nz), r.y + 0.6), d = Math.hypot(vx, vz) * dt; if (h - r.y > 1.15 * d + (r.ground ? 0.34 : 0.05)) return false; r.x = nx; r.z = nz; return true; }; if (!step(r.fx, r.fz)) { if (!step(r.fx, 0)) { if (step(0, r.fz)) r.fx = 0; else r.fx = r.fz = 0; } else r.fz = 0; }
    { const q = this.yard.push([wx(r.x, r.z), wz(r.x, r.z)]); if (r.y < 4) { r.x = lx(q[0], q[1]); r.z = lz(q[0], q[1]); } } const X1 = wx(r.x, r.z), Z1 = wz(r.x, r.z), h = this.floor(X1, Z1, r.y + 0.35); r.vy -= 21 * dt; r.y += r.vy * dt; if (r.y <= h || (r.ground && r.y - h < 0.45)) { if (!r.ground && r.vy < -5) { g.audio.noise(420, 120, 0.16, 0.25, 'lowpass'); g.rig.hit(Math.min(7, -r.vy * 0.4)); if (K.id === 'elastic' && inp.jump && r.vy < -6) { r.vy = Math.min(17, -r.vy * 1.12); r.y = h; r.pos.set(r.x, r.y, r.z); g.audio.tone(150, 0.25, 0.2, 'triangle', 0, 420); return; } } r.y = h; r.vy = 0; r.ground = true; } else r.ground = false;
    r.step = (r.step || 0) + Math.hypot(r.fx, r.fz) * dt; r.sp = Math.hypot(r.fx, r.fz); r.V = r.sp; r.pos.set(r.x, r.y, r.z); r.nrm = UP; if (r.ground && r.step - (r.lstep || 0) > 1.25 && r.sp > 1) { r.lstep = r.step; g.audio.noise(h < 0.1 ? 1100 : 700, h < 0.1 ? 300 : 220, 0.10, h < 0.1 ? 0.10 : 0.045, h < 0.1 ? 'lowpass' : 'bandpass'); if (h < 0.05) { this.scn.ripple.splat(X1, Z1, 0.5, 0.22, 0.6); for (let i = 0; i < 6; i++) this.scn.spray(r.x, 0.1, r.z, r.fx * 0.5 + Math.random() * 2 - 1, 1 + Math.random() * 2, r.fz * 0.5 + Math.random() * 2 - 1, 0.07, 0.5); } }
    const w = amb(r.x, r.z); if (h < -0.62 && r.y < w - 0.3) this.toBoard(1);
  }
  // доска на тонкой плёнке воды: мокрый песок почти не тормозит, сухой останавливает
  skimming(dt, inp) {
    const g = this.g, r = g.r, X = wx(r.x, r.z), Z = wz(r.x, r.z), gy = this.floor(X, Z, r.y), sea0 = amb(r.x, r.z), y = Math.max(gy, Math.min(sea0, gy + 0.9)), wet = gy < 0.55; r.skim -= dt * 0.2; { const at = (o) => this.floor(wx(r.x + Math.cos(r.a + o) * 3.5, r.z + Math.sin(r.a + o) * 3.5), wz(r.x + Math.cos(r.a + o) * 3.5, r.z + Math.sin(r.a + o) * 3.5), 9), err = clamp((at(0) - 0.12) * 1.6, -1, 1), sl = at(0.6) - at(-0.6); if (Math.abs(sl) > 0.02) r.a -= Math.sign(sl) * err * 2.4 * dt * (1 - 0.6 * Math.abs(inp.steer)); /* доска сама держится мокрой полосы */ } r.a += inp.steer * -1.9 * dt * (r.ground ? 1 : 0.4); r.edge = damp(r.edge || 0, inp.steer, 8, dt); r.sv = Math.max(0, r.sv - dt * (r.ground ? (wet ? 1.1 + (gy < -0.3 ? 1.4 : 0) : 7) : 0.2)); r.sp = r.sv; r.V = r.sv;
    const nx = r.x + Math.cos(r.a) * r.sv * dt, nz = r.z + Math.sin(r.a) * r.sv * dt, h = this.floor(wx(nx, nz), wz(nx, nz), r.y + 0.4); if (h - gy > 0.9 * r.sv * dt + 0.05) r.sv *= 0.5; else { r.x = nx; r.z = nz; } if (inp.jump && !r.jh && r.ground) { r.vy = 5.6; r.ground = false; g.audio.jump(0.4); g.kick = 0.4; this.sp0 = 0; } r.jh = !!inp.jump;
    r.vy -= 17 * dt; r.y += r.vy * dt; if (!r.ground) this.sp0 = (this.sp0 || 0) + (inp.a2 ? 9 : 0) * dt; if (r.y <= y) { if (!r.ground && r.vy < -3) { g.rig.hit(3); g.audio.splash(0.3); g.burst(r.pos, 18, 0.2, 3); if (this.sp0 > 4.5) { g.reward(1); g.ui.toast('Оборот на скиме'); } this.sp0 = 0; } r.y = y; r.vy = 0; r.ground = true; } r.pos.set(r.x, r.y, r.z); r.nrm = UP;
    if (r.ground && wet && r.sv > 1) { this.scn.ripple.splat(X, Z, 0.7, -0.2, 0.9); const s = r.edge < 0 ? 1 : -1; for (let i = 0; i < 1 + r.sv * 0.35; i++) this.scn.spray(r.x - Math.cos(r.a) * 0.5 * Math.random(), r.y + 0.05, r.z - Math.sin(r.a) * 0.5 * Math.random(), Math.cos(r.a) * r.sv * 0.3 - Math.sin(r.a) * s * (1 + 3 * Math.abs(r.edge)) * Math.random(), 0.8 + Math.random() * 1.8, Math.sin(r.a) * r.sv * 0.3 + Math.cos(r.a) * s * (1 + 3 * Math.abs(r.edge)) * Math.random(), 0.12, 0.45); if ((this.sn = (this.sn || 0) - dt) < 0) { this.sn = 0.16; g.audio.noise(2600, 1500, 0.2, 0.05 + r.sv * 0.006, 'bandpass'); } }
    if (r.sv < 1.6 || r.skim <= 0) { r.skim = 0; r.fx = Math.cos(r.a) * r.sv; r.fz = Math.sin(r.a) * r.sv; r.ground = true; } if (gy < -0.75 && r.ground && r.sv < 5) { r.skim = 0; this.toBoard(1); }
  }
  toBoard(soft) { const g = this.g, r = g.r, old = r.pos.clone(); r.state = 'sea'; r.idle = 0; r.sp = soft ? 3 : 1; r.dive = r.arm = 0; r.jh = true; r.inv = 1; r.stam = 1; r.pos.set(r.x, seaY(r.x, r.z), r.z); g.glide(old, 0.6, 0.5); g.audio.splash(0.25); g.kit.arm = null; this.breath = 1; this.quiet = 3; }
  toFoot() { const g = this.g, r = g.r, old = r.pos.clone(); r.state = 'foot'; r.y = this.floor(wx(r.x, r.z), wz(r.x, r.z), 9); r.fx = Math.cos(r.a) * r.sp; r.fz = Math.sin(r.a) * r.sp; r.vy = 0; r.ground = true; r.jh = true; r.pos.set(r.x, r.y, r.z); g.glide(old, 0.45, 0.35); this.res = 0; }

  // ---------- под водой по своей воле ----------
  toX(p) { return wx(p.x, p.z); }
  toZ(p) { return wz(p.x, p.z); }
  get BUB() { return BUB; }
  goDive() { const g = this.g, r = g.r; r.state = 'dive'; r.bx = r.x; r.bz = r.z; r.y = seaY(r.x, r.z) - 0.4; r.vel.set(Math.cos(r.a) * 2, -3.2, Math.sin(r.a) * 2); r.idle = 0; r.br = 0; this.jet = 0; this.riding = null; g.audio.splash(0.35); g.burst(r.pos, 16, 0.2, 3); g.cp = Math.max(g.cp, 0.25); this.under = 0; if (!g.kit.swim && !this.told) { this.told = true; g.ui.toast('Дар тянет ко дну. Иди по песку, ЛКМ вернёт к доске. Держи ПКМ у дна и отпусти: выпрыгнешь'); } }
  dive(dt, inp) {
    const g = this.g, r = g.r, K = g.kit, f = (inp.up ? 1 : 0) - (inp.down ? 1 : 0), s = -inp.steer, cy = g.cy, pit = -g.cp * 0.9 + 0.12, top = seaY(r.x, r.z), X = wx(r.x, r.z), Z = wz(r.x, r.z), bed = this.T.at(X, Z) + 0.02; this.under += dt; const v = r.vel;
    if (r.rise > 0) { r.rise -= dt; const k = 1 - Math.exp(-6 * dt); r.x += (r.bx - r.x) * k; r.z += (r.bz - r.z) * k; r.y += (top - r.y) * k; r.pos.set(r.x, r.y, r.z); if (r.rise <= 0 || top - r.y < 0.5) { r.rise = 0; this.up(); } return; }
    if (K.swim) { const sp = (inp.flow ? 6.6 : 4.4) * this.diver.speed, cp = Math.cos(pit); T1.set(Math.cos(cy) * cp * f - Math.sin(cy) * s, Math.sin(pit) * f, Math.sin(cy) * cp * f + Math.cos(cy) * s); if (T1.lengthSq() > 1) T1.normalize(); T1.multiplyScalar(sp); if (inp.jump) T1.y += 3.6; if (inp.g3 && this.under > 0.5) T1.y -= 3; v.lerp(T1, 1 - Math.exp(-2.6 * dt)); }
    else { const sp = inp.flow ? 4.6 : 3.1; T1.set((Math.cos(cy) * f - Math.sin(cy) * s) * sp, 0, (Math.sin(cy) * f + Math.cos(cy) * s) * sp); v.x = damp(v.x, T1.x, 3, dt); v.z = damp(v.z, T1.z, 3, dt); v.y = damp(v.y, -3.4, 1.6, dt); if (inp.jump && !r.jh && r.y - bed < 0.15) v.y = 5.2; r.jh = inp.jump; }
    const nx = r.x + v.x * dt, nz = r.z + v.z * dt, nb = this.T.at(wx(nx, nz), wz(nx, nz)); if (nb < -0.9 && nb - r.y < 1.2) { r.x = nx; r.z = nz; } else { v.x *= 0.2; v.z *= 0.2; } r.y += v.y * dt; const fl = Math.max(bed, nb) + (K.swim ? 0.45 : 0.02); if (r.y < fl) { r.y = fl; v.y = Math.max(v.y, 0); } r.walk = !K.swim && r.y - fl < 0.12; this.diver.body(dt, inp);
    const hs = Math.hypot(v.x, v.z); if (hs > 0.4) r.a += clamp(ang(Math.atan2(v.z, v.x) - r.a), -5 * dt, 5 * dt); r.tilt = damp(r.tilt || 0, K.swim ? Math.atan2(v.y, Math.max(hs, 0.8)) : 0, 4, dt); r.stroke += dt * (1.5 + v.length() * 1.1); r.step = (r.step || 0) + hs * dt; r.sp = hs; r.pos.set(r.x, r.y, r.z); r.nrm = UP;
    const D = Math.hypot(r.x - r.bx, r.z - r.bz); if (D > 14) { r.bx += (r.x - r.bx) * (1 - 14 / D); r.bz += (r.z - r.bz) * (1 - 14 / D); } // доска плывёт следом на лише
    { const N = this.scn.nature, tu = N.turtle, near = (o) => o && o.p && Math.hypot(o.p.x - X, o.p.z - Z) < 4.2 && Math.abs(o.p.y - r.y) < 3; this.grabbable = !this.saved && near(tu) && !tu.call ? tu : near(N.manta) ? N.manta : null; if (!this.grabbable) this.grabbable = g.deep.near(X, Z, r.y);
      if (K.p1 && K.rec <= 0) { if (K.swim) { K.rec = 0.55; const cp = Math.cos(pit); v.set(Math.cos(cy) * cp, Math.sin(pit), Math.sin(cy) * cp).multiplyScalar(9.5); g.kick = 0.6; this.breath -= 0.02; g.audio.noise(300, 900, 0.3, 0.25, 'lowpass'); for (let i = 0; i < 26; i++) this.scn.spray(r.x + Math.random() * 0.4 - 0.2, r.y + 0.3, r.z + Math.random() * 0.4 - 0.2, -v.x * 0.2 + Math.random() - 0.5, 0.5 + Math.random(), -v.z * 0.2 + Math.random() - 0.5, 0.02 + Math.random() * 0.03, 1.5, BUB, 0.55, -1.5); } else { this.pullBoard(); K.arm = { to: 'board', t: 0, T: 0.6 }; } }
      if (inp.a2 && this.riding == null && this.grabbable && K.p2) { this.riding = this.grabbable; g.audio.tone(420, 0.2, 0.12, 'sine', 0, 620); g.ui.toast(this.riding.steer ? 'Держись! Разгонись и задери нос: гиппокамп выпрыгнет из воды' : 'Держись крепче'); }
      if (this.riding) { const o = this.riding; if (!inp.a2) { this.riding = null; r.br = 0; o.ride = null; v.set(Math.cos(cy) * 6, 2, Math.sin(cy) * 6); } else { o.ride = o === tu || o.steer ? { yaw: cy + fr.a, pit: Math.sin(pit) } : 1; const LX = lx(o.p.x, o.p.z), LZ = lz(o.p.x, o.p.z), k = 1 - Math.exp((o.steer ? -26 : -7) * dt); if (o.steer) { const ca = Math.cos(o.a), sa = Math.sin(o.a); r.a = Math.atan2(lz(ca, sa) - lz(0, 0), lx(ca, sa) - lx(0, 0)); r.tilt = o.pit; r.walk = false; } r.x += (LX - r.x) * k; r.z += (LZ - r.z) * k; r.y += (o.p.y + (o.steer ? 0.34 : 0.5) - r.y) * k; v.multiplyScalar(0.9); this.breath = Math.min(1, this.breath + dt * 0.02); r.br = 0; } }
      else if (inp.a2) { r.br = Math.min(1, (r.br || 0) + dt * 0.9); v.multiplyScalar(Math.exp(-2.2 * dt)); v.y -= dt * 2.2; K.act('tuckP', 0.1); }
      else if (r.br > 0.12) { const q = r.br; r.br = 0; if (K.swim || r.y - fl < 0.3) { this.jet = 0.9; v.set(Math.cos(cy) * 3.5, 9 + 8 * q, Math.sin(cy) * 3.5); this.jq = q; g.kick = 0.9; g.audio.noise(260, 1400, 0.6, 0.35, 'lowpass'); g.audio.whoosh(); } else r.br = 0; }
      if (this.jet > 0) { this.jet -= dt; v.y = Math.max(v.y, 7 + 6 * this.jq); for (let i = 0; i < 3; i++) this.scn.spray(r.x + Math.random() * 0.5 - 0.25, r.y - 0.2, r.z + Math.random() * 0.5 - 0.25, Math.random() - 0.5, -1, Math.random() - 0.5, 0.03, 1.2, BUB, 0.6, -1.5); if (r.y > top - 0.45) { this.jet = 0; return this.breach(this.jq); } } }
    if (Math.random() < dt * 5) for (let i = 0; i < 4; i++) this.scn.spray(r.x + Math.random() * 0.2, r.y + 0.6, r.z, 0, 0.9 + Math.random() * 0.8, 0, 0.02 + Math.random() * 0.025, 1.6, BUB, 0.55, -1.5);
    const wet = top - r.y > 0.55; this.breath = Math.min(1, this.breath + this.diver.air(dt, wet, inp.flow, K.id === 'mantis' ? 60 : 38)); if (this.breath < 0.22 && this.breath > 0 && (this.beat = (this.beat || 0) + dt) > 0.8) { this.beat = 0; g.audio.tone(62, 0.22, 0.35, 'sine', 0, 48); }
    if (this.breath <= 0) { this.breath = 0.001; this.rescue('Воздух кончился'); return; }
    if (!wet && !this.riding && this.under > 0.8 && (K.swim ? r.y > top - 0.3 && (v.y > 0.3 || inp.jump) : true)) this.up();
  }
  up() { const g = this.g, r = g.r; r.x = r.bx; r.z = r.bz; this.toBoard(); g.audio.gasp(); g.burst(r.pos, 24, 0.22, 4); if (-this.T.at(wx(r.x, r.z), wz(r.x, r.z)) < 0.6) this.toFoot(); }
  // свечка: вылетаешь из воды и падаешь прямо на доску
  breach(q) { const g = this.g, r = g.r; r.bx = r.x; r.bz = r.z; const old = r.pos.clone(); old.y = seaY(r.x, r.z); this.toBoard(); g.glide(old, 0.95 + 0.35 * q, 2.2 + 3.4 * q); r.leap = 0.9 + 0.35 * q; r.inv = 2; g.audio.splash(0.8); g.audio.gasp(); g.burst(old, 90, 0.35, 8); g.shake = 0.5; g.trick(q > 0.8 ? 'Свечка с самого дна' : 'Свечка', 200 + 400 * q, { quiet: true }); this.riding = null; if (q > 0.8) g.reward(1); }
  pullBoard() { const r = this.g.r; if (r.state !== 'dive' || r.rise > 0) return; r.rise = 1.4; this.g.audio.whoosh(); }
  // черепаха подплывает и выносит к доске
  rescue(why) { const g = this.g, r = g.r, tu = this.scn.nature.turtle; tu.p.set(wx(r.x, r.z) + 6, r.y - 1, wz(r.x, r.z) + 3); tu.call = V3(wx(r.x, r.z), r.y, wz(r.x, r.z)); g.ui.toast(why + '. Черепаха выносит наверх'); this.saved = 1.7; g.audio.wipe(); }

  // ---------- зов волны ----------
  lane(X, Z, th, max = 700) { let d = 0, low = 99; for (d = 40; d <= max; d += 20) { const h = -this.T.at(X + Math.cos(th) * d, Z + Math.sin(th) * d); if (h < 2.6) break; if (d < 380) low = Math.min(low, h); } return { d: d - 20, low }; }
  pick() { const r = this.g.r, X = wx(r.x, r.z), Z = wz(r.x, r.z), L = []; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, q = this.lane(X, Z, a); L.push([a, q.d * (0.8 + 0.4 * Math.random()), q.d]); } const need = this.arm === 'race' ? 580 : this.arm === 'rings' ? 480 : 240, ok = L.filter((q) => q[2] >= need), S = ok.length ? ok : L; S.sort((a, b) => b[1] - a[1]); this.vein = S[Math.floor(Math.random() * Math.min(4, S.length))][0]; this.px = X; this.pz = Z; }
  sense(dt, inp) {
    const g = this.g, r = g.r, U = this.scn.U, X = wx(r.x, r.z), Z = wz(r.x, r.z), dep = -this.T.at(X, Z), course = r.a + fr.a, idle = sea.waves.length === 0; let al = 0.5 + 0.5 * Math.cos(course - this.vein); { const q = this.road.look(X, Z, course); if (q !== null) { this.vein = q; al = 0.5 + 0.5 * Math.cos(course - q); } else if (Math.hypot(X - this.px, Z - this.pz) > 220) this.pick(); } this.vein += Math.sin(g.t * 0.13) * 0.02 * dt; this.align = al;
    const da = Math.abs(ang(r.a - (this.la ?? r.a))) / Math.max(dt, 1e-3); this.la = r.a; this.steady = damp(this.steady || 0, r.sp > 1.6 && da < 0.5 ? 1 : 0, 2.5, dt);
    if (idle) { const deep = clamp((dep - 2.5) / 3, 0, 1), L = r.listen || 0, lk = 0.5 + 0.5 * Math.cos(g.cy + fr.a - this.vein); if (L > 0.5) this.align = al = lk; this.res = clamp(this.res + dt * (L > 0.5 ? (0.02 + 0.26 * lk * lk * lk) * deep : this.steady > 0.3 ? (0.045 + 0.115 * al * al * al) * this.steady * deep : -0.02), 0, 1); } else this.res = damp(this.res, 0, 3, dt);
    const was = Math.floor(this.ph); this.ph += dt * (0.45 + 2.0 * this.res); const beat = idle && dep > 2.5; if (beat && Math.floor(this.ph) !== was) { const k = 0.25 + 0.75 * this.res; g.audio.tone(46 + 44 * this.res * al, 0.55, 0.10 + 0.34 * k * al, 'sine', 0, 40); g.rumble(0.15 + 0.6 * this.res * al); g.shake = Math.max(g.shake, this.res * al * 0.28); this.scn.ripple.splat(X, Z, 1.2, -0.10 - 0.16 * this.res, 0.5 * this.res); }
    U.uCall.value.set(X, Z, this.ph, damp(U.uCall.value.w, beat ? 0.30 + 0.70 * this.res : 0, 2.5, dt)); U.uCallD.value.set(Math.cos(this.vein), Math.sin(this.vein));
    if (inp.jump && !r.jh && idle) { r.jh = true; if (this.res < 0.25) { g.ui.toast(dep < 3 ? 'Здесь мелко. Волне нужна глубина' : r.sp > 1.5 ? 'Рано. Держи курс и слушай' : 'Плыви: море слышит того, кто движется'); g.audio.tone(70, 0.3, 0.2, 'sine', 0, 45); } else this.call(); } else if (this.res >= 1 && !this.dlg) this.call();
  }
  // море ответило: на острове волн больше нет, зов уводит к большим валам. Правила, вода и рост там те же, что в гонках
  call() {
    if (this.road.go()) return; if (this.gone) return; this.gone = true; this.res = 0; this.arcs = 0; const g = this.g; g.audio.horn(); g.audio.thunder(); g.rumble(1); g.shake = 0.7; g.ui.announce('МОРЕ ОТВЕТИЛО', 'flow'); g.ui.sea();
  }
  // мир поворачивается вокруг серфера так, чтобы его курс совпал с ходом волны. На экране не меняется ничего
  rebase(a, x1, z1) {
    const g = this.g, r = g.r, X = wx(r.x, r.z), Z = wz(r.x, r.z), x0 = r.x, z0 = r.z, d = fr.a - a, c = Math.cos(a), s = Math.sin(a), rot = (v) => { const x = v.x - x0, z = v.z - z0, C = Math.cos(d), S = Math.sin(d); v.x = C * x - S * z + x1; v.z = S * x + C * z + z1; }, dir = (v) => { const x = v.x, z = v.z, C = Math.cos(d), S = Math.sin(d); v.x = C * x - S * z; v.z = S * x + C * z; };
    this.scn.setFrame(a, X - (c * x1 - s * z1), Z - (s * x1 + c * z1)); this.scn.turn(d, x0, z0, x1, z1); r.x = x1; r.z = z1; rot(r.pos); dir(r.off); dir(r.vel); r.a = ang(r.a + d); r.q.premultiply(Q.setFromAxisAngle(UP, -d)); g.cy = ang(g.cy + d); if (isFinite(g.lyw)) g.lyw += d; rot(g.cam.position); dir(g.camUp); this.la = r.a;
  }

  // ---------- разговоры и дела ----------
  talk(who, lines, done) { if (this.g.soul) lines = this.g.soul.greet(who, lines); this.dlg = { who, lines, i: 0, done, hold: true }; this.g.ui.talk(who, lines[0], lines.length > 1); this.voice(who, lines[0]); }
  voice(who, t) { this.g.audio.babble({ Ома: 'oma', Тик: 'tik', Рэй: 'ray' }[who] || 'oma', t); }
  choose(who, text, opts) { this.dlg = { who, opts, hold: true }; this.g.ui.talk(who, text, false, opts.map((o) => o[0])); }
  pre(dt, inp) { return this.hydro.pre(this.pre0(dt, inp)); }
  pre0(dt, inp) {
    if (this.saved > 0) { this.saved -= dt; const g = this.g, r = g.r, top = seaY(r.x, r.z); r.y = Math.min(top, damp(r.y, top + 0.3, 1.6, dt)); r.pos.set(r.x, r.y, r.z); this.scn.nature.turtle.call.set(wx(r.x, r.z), r.y - 0.7, wz(r.x, r.z)); if (this.saved <= 0) { this.scn.nature.turtle.call = null; this.breath = 1; r.bx = r.x; r.bz = r.z; this.up(); } return { steer: 0 }; }
    this.rawE = inp.exit; if (this.g.modal) { this.eh = true; this.g.r.jh = true; return { steer: 0 }; } if (this.road.ec) return this.road.pre(inp); const d = this.dlg; if (!d) return this.eh && inp.exit ? { ...inp, exit: false, e: false } : inp; /* E, которой закрыли разговор, не становится приёмом */ const e = inp.exit || inp.jump || inp.a1, q = inp.look || inp.a2; if (d.hold) { if (!e && !q) d.hold = false; return { steer: 0 }; }
    if (d.opts) { const i = e ? 0 : q ? 1 : -1; if (i >= 0) { this.dlg = null; this.g.ui.talk(null); d.opts[i][1](); this.eh = true; } } else if (e) { d.i++; d.hold = true; if (d.i >= d.lines.length) { this.dlg = null; this.g.ui.talk(null); this.eh = true; if (d.done) d.done(); } else { this.g.ui.talk(d.who, d.lines[d.i], d.i < d.lines.length - 1); this.voice(d.who, d.lines[d.i]); } } this.g.r.jh = true; return { steer: 0 };
  }
  near() { // что можно сделать рядом
    if (this.road.ec) return null; if (this.g.r.state === 'dive') { const q = this.diver.hint(); if (q) return q; } { const r = this.g.r, q = this.road.hint(wx(r.x, r.z), wz(r.x, r.z)); if (q) return q; }
    const g = this.g, r = g.r, X = wx(r.x, r.z), Z = wz(r.x, r.z), s = this.st, id = g.riderDef.id; if (r.state === 'dive') { const wk = g.life.wreck; if (wk && !s.wreck && Math.hypot(wk.x - X, wk.z - Z) < 2.6 && Math.abs(wk.y - r.y) < 2.8) return ['Открыть сундук', () => { s.wreck = true; g.keep(); g.life.openWreck(); g.reward(50); g.audio.flow(); g.ui.announce('СУНДУК СЕВЕРНОГО ШТОРМА', 'flow'); g.ui.toast('На крышке вырезано: «Вал пришёл оттуда, где нет ветра»'); for (let i = 0; i < 90; i++) { const a = Math.random() * TAU, q = 0.5 + Math.random() * 2.5; this.scn.spray(lx(wk.x, wk.z), wk.y, lz(wk.x, wk.z), Math.cos(a) * q, 1 + Math.random() * 3, Math.sin(a) * q, 0.05, 2.2, V3(1.8, 1.25, 0.4), 1, 0, 0.3); } }];  return null; }
    if (g.ride || r.state === 'under') return null; const st = s.step, want = STEPS[st].to, dst = (k) => { const n = this.npc[k]; return n.off ? 99 : Math.hypot(n.X - X, n.Z - Z) - (k === want ? 2 : 0); }, who = ['oma', 'tik', 'ray'].sort((a, b) => dst(a) - dst(b))[0], at = (k, R) => { const n = this.npc[k]; return k === who && !n.off && Math.hypot(n.X - X, n.Z - Z) < R; };
    const say = (n, k, f) => this.talk(n, TALK[k], f), night = this.scn.env.night > 0.4;
    if (at('oma', 3.4)) return ['Поговорить с Омой', () => { if (st === 0) say('Ома', 'start', () => this.advance(1)); else if (st === 1) say('Ома', 'wood'); else if (st === 4) say('Ома', 'omaWax', () => this.work('wax', () => { this.advance(5); say('Ома', 'omaGo'); })); else if (st === 5) say('Ома', 'wait'); else if (st === 6) say('Ома', 'gift', () => { this.advance(7); g.ui.announce('ДАР ВОДЫ', 'flow'); }); else if (st === 7) say('Ома', 'try'); else if (st === 11) say('Ома', 'night', () => this.sleep(21.6)); else if (st === 12) say('Ома', 'nine'); else if (st === 13) say('Ома', s.way === 'fast' ? 'endFast' : 'endSlow', () => { this.advance(14); g.reward(150); g.ui.announce('ДЕВЯТЫЙ ПРОВОЖЕН. ОСТАЛОСЬ ВОСЕМЬ', 'flow'); }); else this.choose('Ома', TALK.oma7[0] + ' Подождать у огня до другого времени?', [[night ? 'До рассвета' : 'До ночи', () => this.sleep(night ? 6.4 : 21.6)], ['Нет', () => {}]]); }];
    if (at('tik', r.state === 'sea' ? 7 : 3.4)) return ['Поговорить с Тиком', () => { if (st === 2) say('Тик', 'tikWood', () => this.work('shape', () => { this.advance(3); say('Тик', 'tikShape'); })); else if (st < 8) say('Тик', 'tikIdle'); else say('Тик', st > 8 ? 'tikIdle' : s.l0 != null ? 'tik1' : 'tik0', () => { if (st === 8 && s.l0 == null) { s.l0 = this.sea9.n.line || 0; g.keep(); this.goal(); } }); }];
    if (at('ray', 5) && this.hydro.on && r.state === 'foot') return ['Бой водой с Рэем', () => this.hydro.sp.spar.start()];
    if (at('ray', 3.4)) return [st === 9 || st > 10 ? 'Вызвать Рэя на гонку' : 'Поговорить с Рэем', () => { if (st === 3) say('Рэй', 'rayEdge', () => this.work('edge', () => { this.advance(4); say('Рэй', 'rayDone'); })); else if (st === 10) this.choose('Рэй', TALK.rayAsk, [['Гнать. Научи рывку', () => this.way('fast')], ['Слушать. Пойду к Оме', () => this.way('slow')]]); else if (st < 9) say('Рэй', 'rayIdle'); else say('Рэй', s.duel ? 'ray1' : 'ray0', () => g.ui.duel()); }];
    if (st === 1) for (const q of this.yard.logs) if (Math.hypot(q.x - X, q.z - Z) < 2.4) return [`Осмотреть: ${LOGS[q.id][0].toLowerCase()}`, () => { this.saw.add(q.id); this.choose(LOGS[q.id][0], LOGS[q.id][1], [['Взять это дерево', () => { s.log = q.id; g.audio.ring(); g.ui.toast(`${LOGS[q.id][0]} твой. Неси в мастерскую`); this.advance(2); }], ['Посмотрю другие', () => {}]]); }];
    const pt = (k, R = 2.3) => { const p = this.yard.spots[k]; return r.state === 'foot' && Math.hypot(p[0] - X, p[1] - Z) < R; }; if (!this.arm) { if (pt('gate', 2.8)) return ['Гонки: выбрать заезд', () => g.ui.hub('race')]; if (pt('news')) return ['Почитать газету', () => g.ui.hub('news')]; if (pt('path')) return ['Мой путь и поручения', () => g.ui.hub('way')];
      if (st > 4) { if (pt('bench')) { const n = g.ui.flaws ? g.ui.flaws() : 0; return [n ? `Верстак: на доске изъянов ${n}` : 'Верстак: своя доска', () => g.ui.passport()]; } if (pt('stone')) return ['Подточить кромку', () => this.work('edge')]; if (pt('wax')) return ['Воск и новый знак', () => this.work('wax')]; } }
    if (!this.arm && r.state === 'foot' && Math.hypot(X - 0.4, Z + 240) < 16) return ['Выйти в море', () => this.choose('Доска', 'Море открыто: длинные валы, жемчужные линии, морские друзья. Раз в несколько минут идёт Девятый вал.', [['В море', () => g.ui.sea()], ['Сначала урок в заводи', () => g.ui.hub('lesson')]])]; return null;
  }
  sleep(h) { this.nap = 1.2; this.napTo = h; }
  // работа над доской: окно с рубанком, камнем или воском. Доска хранится в career.bd
  work(k, then) { const g = this.g, s = this.st; g.ui.craft(k, s.log || 'cedar', (q) => { g.trick({ shape: 'Форма снята', edge: 'Кромка звенит', wax: 'Доска блестит', fix: 'Доска починена' }[k], 200 + 600 * q, { quiet: true }); if (then) then(); }); }
  way(k) { const g = this.g, s = this.st, w = this.sea9, id = k === 'fast' ? 'd1' : 'ar1', who = k === 'fast' ? 'ray' : 'oma'; s.way = k; if (!w.got.includes(id)) w.got.push(id); w.rep[who] = (w.rep[who] || 0) + 1; g.keep(); this.talk('Рэй', k === 'fast' ? ['Тогда смотри. Рывок не ногами: воду отпускаешь на выдохе.', 'Ома будет качать головой. Пусть. Ночью вода светится, там и проверим.'] : ['Так и думал. Я тоже хотел. Терпения не хватило.', 'Скажи ей, что... Ничего. Иди ночью, когда вода светится. Тогда слышно лучше всего.'], () => { this.advance(11); g.ui.announce(k === 'fast' ? 'РЭЙ НАУЧИЛ РЫВКУ' : 'ДУГА ТЕПЕРЬ РАЗГОНЯЕТ', 'flow'); }); }
  ended() { this.pick(); }
  gate(it) { const g = this.g, w = it.w; if (it.fin) return this.finish(true); w.got++; g.trick(`Кольцо ${w.got} из 5`, 500 + w.got * 150); g.audio.ring(); }
  finish(me) { const w = this.wv, g = this.g; if (!w || w.over) return; w.over = true; w.won = me; g.ui.announce(me ? 'ТЫ ПЕРВЫЙ' : 'РЭЙ ПЕРВЫЙ', me ? 'flow' : ''); if (me) { this.st.race++; g.reward(80); g.audio.cheer(); g.keep(); } else g.audio.horn(); }

  step(dt, inp) {
    const g = this.g, r = g.r, E = this.scn.env, X = wx(r.x, r.z), Z = wz(r.x, r.z); g.far = false; this.road.step(dt); this.diver.step(dt); this.hydro.step(dt, inp);
    if (this.nap > 0) { this.nap -= dt; g.ui.fade(this.nap > 0.6 ? (1.2 - this.nap) / 0.6 : this.nap / 0.6); if (this.nap < 0.6 && this.napTo != null) { E.setTime(this.napTo); E.set('clear', true); this.napTo = null; } if (this.nap <= 0) g.ui.fade(0); }
    if (this.swing > 0 && r.state === 'sea') { this.swing -= dt; const k = 1 - Math.exp(-3 * dt); g.cy = ang(g.cy + ang(-PI / 2 - 0.25 - g.cy) * k); g.cp += (0.10 - g.cp) * k; }
    if (r.state === 'sea') { this.sense(dt, inp); this.quiet = (this.quiet || 0) - dt; const dep = -this.T.at(X, Z); if (dep < 0.5 && r.offT > r.offD) this.toFoot(); else if (inp.g3 && !r.dh2 && !g.can && !sea.waves.length) { if (dep > 1.6) this.goDive(); else g.ui.toast('Здесь слишком мелко'); } } else { this.res = Math.max(0, this.res - dt); this.scn.U.uCall.value.w = damp(this.scn.U.uCall.value.w, 0, 4, dt); } r.dh2 = !!inp.g3;
    const n = this.dlg ? null : this.near(); this.hint = n ? n[0] : null; if (n && inp.exit && !this.eh) { this.eh = true; n[1](); } if (!this.rawE) this.eh = false;
    // край карты: течение мягко возвращает
    const D = Math.max(Math.abs(X), Math.abs(Z)); if (D > 1430 && r.state !== 'water' && r.state !== 'air') { const k = (D - 1430) * 0.02 * dt, dx = -Math.sign(X) * (Math.abs(X) > 1430 ? 1 : 0), dz = -Math.sign(Z) * (Math.abs(Z) > 1430 ? 1 : 0); r.x += (fr.c * dx + fr.s * dz) * k * 30; r.z += (-fr.s * dx + fr.c * dz) * k * 30; }
    { const q = this.T.isle(X, Z), id = q.d < 120 ? q.I.id : null; if (id && id !== this.lastIsle) { this.lastIsle = id; if (g.t > 4) { g.ui.announce(q.I.name.toUpperCase()); g.ui.toast(q.I.say); } if (!this.st.seen.includes(id)) { this.st.seen.push(id); g.keep(); } } else if (!id && q.d > 260) this.lastIsle = null; }
    for (const [k, p] of Object.entries(this.npc)) {
      if (p.off) continue; const R = this.plan(k, E), need = (STEPS[this.st.step].to === k && !g.soul?.gather && !(k === 'oma' && (E.night > 0.55 || E.cur.rain > 0.25))) || (this.dlg && this.dlg.who === p.d.name), dx = X - p.X, dz = Z - p.Z, d = Math.hypot(dx, dz); p.y = this.floor(p.X, p.Z, 9); p.G.visible = d < 260; const tx = need ? p.d.x : R[0], tz = need ? p.d.z : R[1], mx = tx - p.X, mz = tz - p.Z, md = Math.hypot(mx, mz);
      if (md > 60) { p.X = tx; p.Z = tz; } const talk = this.dlg && this.dlg.who === p.d.name, go = md > 0.35 && !talk && !(d < 2.6); p.sp = damp(p.sp || 0, go ? (k === 'tik' ? 2.6 : k === 'oma' ? 1.0 : 1.5) : 0, 6, dt); if (md > 0.05) { p.X += mx / md * Math.min(md, p.sp * dt); p.Z += mz / md * Math.min(md, p.sp * dt); } p.wk = (p.wk || 0) + p.sp * dt * (k === 'tik' ? 3.6 : 4.3); if (!p.G.visible) continue;
      const see = d < 14 && !go && !(R[4] && d > 6), want = go ? Math.atan2(mz, mx) : see ? Math.atan2(dz, dx) : need ? -PI / 2 : R[2]; p.a += clamp(ang(want - p.a), -2.8 * dt, 2.8 * dt); p.G.position.set(p.X, p.y - 0.03, p.Z); p.G.rotation.set(0, -p.a, 0); const walk = p.sp > 0.3, act = !walk && !see && R[3], hail = !walk && see && d > 5 && Math.sin(g.t * 0.9 + p.d.x) > 0.4; p.rig.update(dt, walk ? 'run' : talk ? ['talk1', 'talk2', 'stand', 'talk1'][(g.t / 1.3 | 0) % 4] : hail ? 'shaka' : act || 'stand', { deck: 0, wind: 0.2 + 0.8 * E.cur.rain, run: walk ? p.wk : null, gait: k === 'tik' ? 0.72 : 0.5, turn: walk ? 0 : Math.sin(g.t * 0.5 + p.d.x) * (see ? 0.05 : R[4] ? 0.12 : 0.4) }); if (talk && Math.random() < dt * 5) p.rig.hit(0.5);
      if (R[4] && !walk && d < 8 && !p.said && !this.dlg) { p.said = true; g.ui.toast(R[4]); } if (!R[4]) p.said = false;
    }
    if (this.glow9 > 0 && (r.state === 'water' || r.state === 'air')) { this.glow9 -= dt; const k = Math.min(1, this.glow9), c = Math.cos(g.r.a || 0); void c; for (let i = 0; i < 24; i++) { const q = i % 2 ? 1 : -1, u = Math.random(), t = g.t * 5 + u * 3; this.scn.spray(r.pos.x + (Math.random() - 0.7) * 3, r.pos.y + 0.3 + 1.7 * u * k, r.pos.z + q * (1.1 + 0.7 * Math.sin(t)), r.vel.x * 0.2 + 4, 1.8 + 2.4 * u, q * Math.cos(t) * 1.6, 0.08 + 0.12 * Math.random(), 0.9, V3(0.55, 1.35, 1.6), 1, -2, 0.4); } }
    this.ray.step(dt); if (inp.skip && !sea.waves.length) { E.tod = (E.tod + dt * 1.6) % 24; }
    if (r.state === 'under' && !g.kit.swim) { const tu = this.scn.nature.turtle; if (!tu.call) { tu.p.set(X + 7, r.pos.y - 1, Z + 4); tu.call = V3(); } tu.call.set(X, r.pos.y - 0.7, Z); } else if (this.saved <= 0 || !this.saved) this.scn.nature.turtle.call = null;
  }
  // карта: острова с настоящей высотой, ты, цель, жемчужины
  // чем заняты люди: [x, z, куда смотрит, поза, мысль вслух]. Зависит от часа и погоды
  plan(k, E) {
    const h = E.tod, storm = E.cur.rain > 0.25, night = E.night > 0.55, t = this.g.t; if (this.g.soul?.gather && !storm && !night) return this.g.soul.spot(k);
    if (k === 'oma') return storm ? [-4, -243, -PI / 2, 'watch', 'Ома смотрит на шторм и шевелит губами, будто считает волны'] : night ? [-1.75, -207, 0, 'perch'] : h > 17.6 ? [9, -241, -PI / 2, 'watch'] : [5, -223.4, -1.7, null];
    if (k === 'tik') { if (storm || night) return storm ? [16, -207, -1.2, 'stand'] : [0.9, -205.5, -2.1, 'perch']; const q = (t / 13 | 0) % 4, L = [[17, -223.3, -PI / 2, null], [24, -256, -PI / 2, 'shaka'], [17, -223.3, -PI / 2, 'dig'], [33, -238, 2.8, 'dig']]; return L[q]; }
    if (storm || night) return storm ? [-20, -207, -0.6, 'stand'] : [0.9, -208.5, 2.1, 'perch']; const q = (t / 19 | 0) % 3; return [[-15.3, -225.4, -PI / 2, 'stand'], [-22, -238, -PI / 2, 'mantis'], [-13, -240, -PI / 2, 'snake']][q];
  }
  // карта: рисованная лоция. Глубины ступенями с тушевой линией, берег заштрихован, путь пунктиром
  // бумага карты рисуется рядами, чтобы её можно было приготовить заранее без рывка
  * mapGen(S) { if (this.mapI) return; const x = document.createElement('canvas').getContext('2d'), n = 1536, H = this.T.H, INK = '#10303f', PAPER = '#fff1d6', k = S / 3072, P = (X, Z) => [X * k + S / 2, Z * k + S / 2]; void PAPER; void P;
      const im = x.createImageData(S, S), lv = new Int8Array(S * S), hs = new Float32Array(S * S), at = (i, j) => { const u = i / S * n, v = j / S * n, a = Math.min(n - 2, u | 0), b = Math.min(n - 2, v | 0), p = u - a, q = v - b, o = b * n + a; return (H[o] * (1 - p) + H[o + 1] * p) * (1 - q) + (H[o + n] * (1 - p) + H[o + n + 1] * p) * q; }, C = [[132, 196, 196], [150, 209, 205], [175, 222, 212], [207, 234, 218], [246, 226, 176], [176, 200, 118], [141, 176, 104], [176, 158, 118], [205, 190, 158]], L = [-24, -14, -7, -0.2, 2.6, 20, 52, 90];
      for (let j = 0; j < S; j += (yield, 1)) for (let i = 0; i < S; i++) { const h = at(i, j); let q = 0; while (q < 8 && h > L[q]) q++; lv[j * S + i] = q; hs[j * S + i] = h; }
      for (let j = 0; j < S; j += (yield, 1)) for (let i = 0; i < S; i++) { const o = j * S + i, q = lv[o]; let c = C[q].slice(), e = 0, coast = 0; for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= S || v >= S) continue; const r = lv[v * S + u]; if (r !== q) { e = 1; if ((r > 3) !== (q > 3)) coast = 1; } } const g = 5 * Math.sin(i * 12.9 + j * 78.2) * Math.sin(i * 3.1 - j * 1.7), sh = q > 3 && i > 1 && j > 1 ? clamp((hs[o] - hs[o - 1 - S]) * 9, -44, 44) : 0; c = c.map((w) => w + g + sh); const m = coast ? 0.86 : e ? (q > 3 ? 0.20 : 0.26) : 0; c = c.map((w, z) => w + ([16, 48, 63][z] - w) * m); im.data.set([...c, 255], o * 4); }
      const t = document.createElement('canvas'); t.width = t.height = S; const y = t.getContext('2d'); y.putImageData(im, 0, 0); y.lineCap = 'round'; y.strokeStyle = '#10303f55'; y.lineWidth = 2;
      let sd = 7; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647; for (let q = 0; q < 170; q++) { const a = R() * S, b = R() * S; if (lv[(b | 0) * S + (a | 0)] > 0 || hs[Math.min(S * S - 1, ((b | 0) + 26) * S + (a | 0))] > -14) continue; y.beginPath(); y.arc(a, b, 6, Math.PI * 1.15, Math.PI * 1.95); y.arc(a + 11, b, 6, Math.PI * 1.15, Math.PI * 1.95); y.stroke(); }
      y.save(); y.translate(S - 92, S - 96); y.fillStyle = INK; y.strokeStyle = INK; y.lineWidth = 2.5; for (let q = 0; q < 8; q++) { const l = q % 2 ? 27 : 52; y.save(); y.rotate(q * Math.PI / 4); y.beginPath(); y.moveTo(0, -l); y.lineTo(8, -8); y.lineTo(0, 0); y.closePath(); y.fill(); y.beginPath(); y.moveTo(0, -l); y.lineTo(-8, -8); y.lineTo(0, 0); y.closePath(); y.fillStyle = PAPER; y.fill(); y.stroke(); y.fillStyle = INK; y.restore(); } y.font = '800 24px Bahnschrift, Arial, sans-serif'; y.textAlign = 'center'; y.fillText('С', 0, -60); y.restore(); this.mapI = t;
  }
  drawMap(cv) {
    const S = cv.width, x = cv.getContext('2d'), n = 1536, H = this.T.H, k = S / 3072, P = (X, Z) => [X * k + S / 2, Z * k + S / 2], seen = this.g.ws.seen || [], INK = '#10303f', PAPER = '#fff1d6';
    if (!this.mapI) for (const q of this.mapGen(S)) void q;
    x.drawImage(this.mapI, 0, 0); x.textAlign = 'center'; x.lineJoin = 'round'; x.lineCap = 'round'; const t = this.target(), r = this.g.r, X = wx(r.x, r.z), Z = wz(r.x, r.z), [a, b] = P(X, Z);
    for (const I of ISLES) { const [u, v] = P(I.x, I.z + I.r + 62), ok = seen.includes(I.id); x.font = `800 ${ok ? 24 : 20}px Bahnschrift, Arial, sans-serif`; x.lineWidth = 6; x.strokeStyle = '#fff1d6e6'; x.fillStyle = ok ? INK : '#10303f88'; const s = ok ? I.name : 'не бывал'; x.strokeText(s, u, v); x.fillText(s, u, v); }
    this.road.draw(x, P); this.diver.draw(x, P);
    for (const pass of [0, 1]) for (const I of this.g.deep?.sites || []) { // мифы: трезубец; найденный золотой и с именем
      const [u, v] = P(I.x, I.z), ok = (this.g.ws.myth || []).includes(I.id); x.save(); x.translate(u, v); x.lineCap = 'round'; if (!pass) for (const [w, c] of [[9, PAPER], [4.5, ok ? '#d98a12' : '#10303f77']]) { x.lineWidth = w; x.strokeStyle = c; x.beginPath(); x.moveTo(0, 20); x.lineTo(0, -20); x.moveTo(-11, -17); x.quadraticCurveTo(-12, 1, 0, 1); x.quadraticCurveTo(12, 1, 11, -17); x.stroke(); } if (pass && ok) { x.font = '800 18px Bahnschrift, Arial, sans-serif'; x.lineWidth = 5; x.strokeStyle = '#fff1d6e6'; x.fillStyle = INK; const [ax, ay, al] = { guard: [-19, 4, 'right'], city: [19, 4, 'left'], temple: [19, 4, 'left'], horse: [0, -30, 'center'], cyclops: [0, -30, 'center'] }[I.id] || [0, 42, 'center']; x.textAlign = al; x.strokeText(I.name, ax, ay); x.fillText(I.name, ax, ay); } x.restore(); }
    if (t) { const [u, v] = P(t.x, t.z), d = Math.hypot(u - a, v - b); if (d > 26) { x.strokeStyle = '#ff5a3c'; x.lineWidth = 4; x.setLineDash([3, 11]); x.beginPath(); x.moveTo(a, b); const m = Math.min(50, d * 0.2); x.quadraticCurveTo((a + u) / 2 - (v - b) / d * m, (b + v) / 2 + (u - a) / d * m, u, v); x.stroke(); x.setLineDash([]); } x.strokeStyle = '#fff1d6'; for (const [w, c] of [[13, '#fff1d6'], [7, '#ff5a3c']]) { x.lineWidth = w; x.strokeStyle = c; x.beginPath(); x.moveTo(u - 10, v - 10); x.lineTo(u + 10, v + 10); x.moveTo(u + 10, v - 10); x.lineTo(u - 10, v + 10); x.stroke(); } }
    x.save(); x.translate(a, b); x.rotate(this.g.lookYaw() + fr.a); x.beginPath(); x.moveTo(24, 0); x.quadraticCurveTo(4, 11, -20, 6); x.quadraticCurveTo(-16, 0, -20, -6); x.quadraticCurveTo(4, -11, 24, 0); x.closePath(); x.lineWidth = 7; x.strokeStyle = PAPER; x.stroke(); x.fillStyle = '#ff5a3c'; x.fill(); x.lineWidth = 2.5; x.strokeStyle = INK; x.stroke(); x.beginPath(); x.moveTo(-14, 0); x.lineTo(15, 0); x.stroke(); x.restore();
  }
}

// ---------- Рэй: та же физика езды, свои решения и свой дар ----------
class Racer {
  constructor(g, npc, board) { this.g = g; this.npc = npc; this.tag = 'гроза'; this.act = 0; this.on = false; this.B = { ...BOARDS.find((b) => b.id === 'bolt') }; this.F = newFrame(); this.G = new THREE.Group(); this.board = board; this.G.add(board); this.G.visible = false; g.scene.add(this.G); this.r = { x: 0, v: 0.4, th: 0, thv: 0, V: 0, edge: 0 }; this.q = new THREE.Quaternion(); }
  start(w) { this.on = true; this.w = w; this.t = 0; this.cd = 5; this.act = 0; this.falls = 0; this.dir = 1; this.wait = true; this.npc.off = true; this.npc.G.visible = false; this.G.add(this.npc.rig.group); this.G.visible = true; this.r = { x: 16, z: 22, v: vOf(0.4), th: -0.2, thv: 0, V: w.speed, edge: 0, a: -PI / 2 }; }
  stop(stay) { if (!this.on) { return; } this.on = false; this.act = 0; this.G.visible = false; this.npc.G.add(this.npc.rig.group); this.npc.off = false; void stay; }
  step(dt) {
    if (!this.on) return; const g = this.g, w = this.w, r = this.r, me = g.r; this.t += dt; if (w.amp <= 0.05) { this.stop(); return; }
    if (this.wait) { // ждёт рядом на доске и встаёт вместе с тобой
      const y = seaY(r.x, r.z); this.G.position.set(r.x, y + 0.05, r.z); this.G.rotation.set(0, PI / 2, 0); this.npc.rig.update(dt, 'sit', { deck: 0.035, turn: 0.3 }); if (g.w === w) { this.wait = false; r.x = Math.max(me.x + 5, w.curl + 24); r.V = w.speed; } else if (w.Z > 60) this.stop(); return; }
    const F = frame(w, r.x, r.v, this.F), f = fOf(r.v), gap = me.x - r.x; if (f > 0.74) this.dir = -1; else if (f < 0.24) this.dir = 1; const steer = clamp((this.dir * (this.dir > 0 ? 0.85 : 0.95) - r.th) * 3, -1, 1); this.cd -= dt; this.act -= dt; if (this.cd < 0) { this.cd = 7.5; this.act = 1.3; r.V += w.speed * 0.28; if (Math.abs(gap) < 70) { g.audio.noise(900, 90, 0.7, 0.35, 'lowpass'); g.ui.toast('Рэй: громовой рывок'); } }
    rideCore(r, w, F, steer, dt, { B: this.B, base: w.speed, up: true, tube: F.c.h > 0.5, m: { v: 0.95 + clamp(gap * 0.0012, -0.05, 0.07) + (this.act > 0 ? 0.22 : 0), t: 1, up: 0.85 } });
    if (r.x - w.curl < -w.tl * 0.55) { this.falls++; r.x = w.curl + 16; r.v = vOf(0.35); r.V *= 0.75; }
    basisQ(F, r.th, Q); this.q.slerp(Q, 1 - Math.exp(-14 * dt)); this.G.position.copy(F.P).addScaledVector(F.N, 0.09); this.G.quaternion.copy(this.q); T1.copy(UP).applyQuaternion(Q.copy(this.q).invert()); this.npc.rig.update(dt, this.act > 0 ? 'tuck' : Math.abs(r.edge) > 0.5 ? 'crouch' : 'ride', { deck: 0.035, lean: -r.edge, tiltZ: T1.z, tiltX: T1.x, wind: 0.7 });
    if (Math.random() < dt * 70) { const p = this.G.position; g.scn.spray(p.x - 0.8, p.y, p.z, w.speed * 0.3, 2 + Math.random() * 3, w.c + Math.random() * 3, 0.12 + Math.random() * 0.25, 0.7); if (this.act > 0) for (let i = 0; i < 4; i++) g.scn.spray(p.x + Math.random() * 1.4 - 0.7, p.y + Math.random() * 1.5, p.z + Math.random() - 0.5, r.V * 0.8, Math.random() * 6 - 2, w.c + Math.random() * 6 - 3, 0.05, 0.35, ZAP, 1, 0, 0); }
    if (w.fin && r.x > w.fin) g.world.finish(false);
  }
}
const UP = V3(0, 1, 0), T1 = V3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), bx = V3(), by = V3(), bz = V3(), BUB = V3(0.75, 0.95, 1), ZAP = V3(0.6, 1.1, 1.9);
function basisQ(F, th, out) { bx.copy(F.X).multiplyScalar(Math.cos(th)).addScaledVector(F.V, Math.sin(th)).normalize(); by.copy(F.N); bz.crossVectors(bx, by).normalize(); by.crossVectors(bz, bx).normalize(); M.makeBasis(bx, by, bz); return out.setFromRotationMatrix(M); }
void bend;
