// Игра вдвоём. Комната по коду: первый ждёт, второй входит, гонка стартует у обоих. Каждый считает свою доску сам
// и шлёт другому только положение и удары. Сообщения идут через открытые серверы MQTT, своего сервера нет.
import { frame } from './wave.js';

const WIN = 5; // бой до стольких сбиваний
const HOSTS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const enc = new TextEncoder(), dec = new TextDecoder(), ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const str = (s) => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
const pack = (type, body) => { let n = body.length; const len = []; do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; len.push(d); } while (n); return new Uint8Array([type, ...len, ...body]); };

// ровно столько MQTT, сколько нужно: войти, подписаться на комнату, отправить и принять
class Mqtt {
  constructor(url, topic, on) {
    this.topic = topic; this.ready = false; const ws = (this.ws = new WebSocket(url, 'mqtt')); ws.binaryType = 'arraybuffer'; let buf = new Uint8Array(0);
    ws.onopen = () => ws.send(pack(0x10, [...str('MQTT'), 4, 2, 0, 40, ...str('w9' + Math.random().toString(36).slice(2, 12))]));
    ws.onmessage = (e) => { const add = new Uint8Array(e.data), b = new Uint8Array(buf.length + add.length); b.set(buf); b.set(add, buf.length); buf = b;
      for (;;) { let i = 1, mul = 1, len = 0, d; do { if (i >= buf.length) return; d = buf[i++]; len += (d & 127) * mul; mul *= 128; } while (d & 128); if (buf.length < i + len) return;
        const type = buf[0] >> 4, body = buf.subarray(i, i + len); buf = buf.slice(i + len);
        if (type === 2) ws.send(pack(0x82, [0, 1, ...str(topic), 0])); else if (type === 9) this.ready = true; else if (type === 3) { const n = (body[0] << 8) | body[1]; try { on(JSON.parse(dec.decode(body.subarray(2 + n))), this); } catch {} } } };
    ws.onclose = () => { this.ready = false; this.dead = true; }; this.ping = setInterval(() => ws.readyState === 1 && ws.send(pack(0xc0, [])), 20000);
  }
  send(o) { if (this.ready && this.ws.readyState === 1) this.ws.send(pack(0x30, [...str(this.topic), ...enc.encode(JSON.stringify(o))])); }
  close() { clearInterval(this.ping); this.ws.onclose = null; this.ws.close(); }
}

export class Net {
  // o: start(seed, друг) начинает гонку; rider() мой герой
  constructor(g, o) { this.g = g; this.o = o; this.id = Math.random().toString(36).slice(2, 10); this.links = []; this.peer = null; this.phase = 'off'; this.n = 0; g.net = this; }
  get on() { return this.phase !== 'off'; }
  open(code) {
    this.close(); this.score = [0, 0]; this.code = (code || Array.from({ length: 4 }, () => ABC[(Math.random() * ABC.length) | 0]).join('')).toUpperCase().slice(0, 6); this.phase = 'wait'; this.peer = null; this.best = null;
    this.links = HOSTS.map((u) => new Mqtt(u, 'ninthwave369/' + this.code, (m, l) => this.take(m, l)));
    this.tick = setInterval(() => this.beat(), 500); this.ui();
  }
  close() { if (this.phase !== 'off' && this.peer) this.send({ t: 'bye' }); clearInterval(this.tick); for (const l of this.links) l.close(); this.links = []; this.peer = null; this.phase = 'off'; if (this.tab) this.tab.style.display = 'none'; if (this.box) this.box.style.display = 'none'; }
  send(m) { m.f = this.id; m.n = ++this.n; if (this.best && !this.best.dead) this.best.send(m); else for (const l of this.links) l.send(m); }
  beat() {
    if (this.phase === 'done') this.fin();
    if (this.phase === 'wait' || this.phase === 'done') this.send({ t: 'hi', r: this.o.rider(), again: this.again ? 1 : 0, p: this.phase });
    if (this.phase === 'starting' && this.host) this.send({ t: 'go', seed: this.seed, r: this.o.rider() });
    if (this.phase === 'race' && this.peer && performance.now() - this.peer.at > 6000 && !this.lost) { this.lost = true; this.g.ui.toast('Друг пропал из сети'); }
    if (this.phase === 'wait') this.ui();
  }
  take(m, link) {
    if (m.f === this.id) return; if (this.peer && m.f !== this.peer.id) return; // третьему в комнате места нет
    if (this.peer && m.n <= this.peer.n && m.t !== 'hi') return; // то же сообщение с другого сервера
    if (!this.peer) { if (m.t !== 'hi' && m.t !== 'go') return; this.peer = { id: m.f, n: 0, at: performance.now(), rider: m.r, state: null }; this.host = this.id < m.f; }
    const P = this.peer; P.n = m.n; P.at = performance.now(); this.best = link; this.lost = false; if (m.r) P.rider = m.r;
    if (m.t === 'hi') { const both = this.phase === 'wait' || (this.phase === 'done' && this.again && m.again); if (both && this.host) { this.seed = 1 + ((Math.random() * 9999) | 0); this.phase = 'starting'; this.send({ t: 'go', seed: this.seed, r: this.o.rider() }); this.ui(); } else if (this.phase === 'wait') { this.send({ t: 'hi', r: this.o.rider(), p: this.phase }); this.ui(); } }
    else if (m.t === 'go' && !this.host && this.phase !== 'race') { this.send({ t: 'ok' }); this.begin(m.seed); }
    else if (m.t === 'go' && !this.host) this.send({ t: 'ok' });
    else if (m.t === 'ok' && this.host && this.phase === 'starting') this.begin(this.seed);
    else if (m.t === 'fin') { if (m.d !== this.seed) return; P.fin = m.time; this.got(m.k); if (this.phase === 'done') this.ui(); }
    else if (m.t === 's') { if (m.d !== this.seed) return; this.got(m.k); m.at = performance.now(); P.state = m; }
    else if (m.t === 'hit') this.hurt(m);
    else if (m.t === 'atk') this.incoming();
    else if (m.t === 'res') { this.g.ui.toast(m.ok ? 'Друг отбил удар стенкой!' : 'ДОСТАЛ ДРУГА!'); }
    else if (m.t === 'ult') this.ult(m.k);
    else if (m.t === 'cast') this.cast(m.l, m.lv);
    else if (m.t === 'bye') { this.g.ui.toast('Друг вышел'); this.peer = null; this.best = null; if (this.phase !== 'race') { this.phase = 'wait'; this.ui(); } }
  }
  begin(seed) { this.phase = 'race'; this.again = false; this.seed = seed; this.score = [0, 0]; this.w9 = null; this.peer.state = null; this.peer.fin = null; this.time = null; if (this.box) this.box.style.display = 'none'; this.o.start(seed, this.peer); this.sendT = 0; this.board(); }
  // каждый кадр гонки: 15 раз в секунду шлём свою доску
  step(dt) {
    const g = this.g, R = g.race; this.warn(dt); if (this.phase !== 'race' || !R.on || (this.sendT -= dt) > 0) return; this.sendT = 1 / 15; const r = g.r, w = g.w; if (!w) return; const air = r.state !== 'water';
    this.send({ t: 's', d: this.seed, k: this.score[1], x: +r.pos.x.toFixed(2), l: w.lane, v: +r.v.toFixed(3), th: +(r.th || 0).toFixed(3), V: +r.V.toFixed(2), e: +(r.edge || 0).toFixed(2), u: r.state === 'under' ? 1 : 0, a: air ? [+r.pos.y.toFixed(2), +(r.pos.z - R.zc).toFixed(2)] : 0 });
  }
  warn(dt) {
    const g = this.g, R = g.race, th = g.bend.th; if (this.w9 && (this.w9.t += dt) > this.w9.T) this.w9 = null; if (this.fl9 && (this.fl9.t += dt) > 0.6) this.fl9 = null;
    const q = th ? { k: th.t / 1.8, text: `СТЕНКУ ${th.dir < 0 ? 'СЛЕВА' : 'СПРАВА'}!`, col: '#ff5a6e' } : this.w9 ? { k: this.w9.t / this.w9.T, text: this.w9.text, col: '#ff4fd8' } : null, f = this.fl9;
    if ((!q && !f) || !R.on || R.over) { if (this.ring) this.ring.style.display = 'none'; return; }
    if (!this.ring) { const d = (this.ring = document.createElement('div')); d.style.cssText = 'position:fixed;pointer-events:none;z-index:6;border-radius:50%;box-sizing:border-box;text-align:center;font:900 20px system-ui;color:#fff;text-shadow:0 2px 6px #000,0 0 3px #000;white-space:nowrap'; d.innerHTML = '<span style="position:absolute;left:50%;top:-30px;transform:translateX(-50%)"></span>'; document.body.appendChild(d); }
    const P = R.me.pos.clone(); P.y += 0.9; P.project(g.cam); const x = (P.x + 1) / 2 * innerWidth, y = (1 - P.y) / 2 * innerHeight, D = f ? 100 + f.t * 320 : 90 + 230 * Math.max(0, 1 - q.k), col = f ? f.col : q.col, s = this.ring.style;
    s.display = ''; s.left = x - D / 2 + 'px'; s.top = y - D / 2 + 'px'; s.width = s.height = D + 'px'; s.border = `6px solid ${col}`; s.boxShadow = `0 0 22px ${col}, inset 0 0 22px ${col}`; s.opacity = f ? String(1 - f.t / 0.6) : '1'; this.ring.firstChild.textContent = f ? f.text : q.text;
  }
  flash(ok) { this.fl9 = { t: 0, col: ok ? '#5dff9a' : '#ff2b3d', text: ok ? 'ОТБИЛ!' : 'ПОПАЛИ!' }; this.w9 = null; }
  // приём друга: та же вода у его доски, только картинка
  cast(list, lv) {
    const g = this.g, B = g.bend, F = this.foe(); if (!F || this.phase !== 'race' || g.race.over) return; const f = list.find((k) => k !== 'side'); if (!f) return; B.init(); B.dress('water');
    const wall = f === 'wall' || f === 'guard', ring = f === 'shield' || f === 'lift' || f === 'rise', A = wall ? [] : [B.take(), ring ? null : null].filter(Boolean); A.forEach((q) => { q.busy = true; q.reset({ x: 0, y: 0, z: 0 }); }); if (ring) { const q = B.take(); if (q) { q.busy = true; q.reset({ x: 0, y: 0, z: 0 }); A.push(q); } }
    const W = wall ? B.walls.find((q) => !q.busy) : null; if (W) W.busy = true; if (wall && !W) return; const T = wall ? 2.4 : f === 'shield' ? 2.2 : f === 'vortex' || f === 'mass' ? 1.8 : 1.3, N = A[0] ? A[0].P.length : 0;
    this.seen9 = (this.seen9 || 0) + 1; B.burst(F.pos.clone(), 40 + lv * 20, 4 + lv);
    B.fx.push({ t: 0, f: 'zone', who: F, step: null, zone: (dt, t) => {
      const u = t / T; if (u >= 1) { A.forEach((q) => { q.busy = false; q.m.visible = false; }); if (W) { W.busy = false; W.m.visible = false; } return true; }
      if (W) { const q = W.m.geometry.attributes.position, up = Math.min(1, t * 5) * Math.min(1, (1 - u) * 5), H = (3.6 + lv * 1.4) * up, P = F.pos;
        for (let j = 0; j <= 10; j++) for (let i = 0; i <= 36; i++) { const s = i / 36, h = j / 10, hh = H * (0.8 + 0.2 * Math.sin(s * 13 + g.t * 7)) * Math.pow(Math.sin(Math.PI * (0.06 + 0.88 * s)), 0.35); q.setXYZ(j * 37 + i, P.x - 6 + 14 * s, P.y - 0.6 + h * hh, P.z + 3 - h * h * 1.6); }
        q.needsUpdate = true; W.m.geometry.computeVertexNormals(); W.m.visible = true; W.u.uA.value = up * 0.85; return false; }
      A.forEach((q, k) => { for (let i = 0; i < N; i++) { const s = i / (N - 1);
          if (ring) { const an = t * 8 + k * Math.PI - s * 4, r = 2.6 + lv * 0.4; q.P[i].set(Math.cos(an) * r, f === 'shield' ? 1.2 + s * 2 : -0.5 + s * (3 + lv) * Math.min(1, u * 3), Math.sin(an) * r); }
          else if (f === 'vortex' || f === 'mass') { const an = s * 14 - t * 12, w = (1 + lv * 0.8) * (1.3 - s); q.P[i].set(14 + Math.cos(an) * w, (1 - s) * (5 + lv * 2) * Math.min(1, u * 3), Math.sin(an) * w); }
          else { const a = Math.max(0, Math.min(1, u * 1.6 - s * 0.5)); q.P[i].set(a * (16 + lv * 5), 1.3 + Math.sin(Math.PI * a) * 3, Math.sin(a * 6) * 0.6); } }
        q.u.uA.value = 1 - Math.max(0, (u - 0.75) / 0.25); B.show(q, F.pos, 0.4 + lv * 0.2, g.t); });
      return false;
    } });
  }
  // доска друга у меня: плавно догоняет то, что он прислал
  drive(F, dt, Q, basis, UP) {
    const R = this.g.race, m = this.peer && this.peer.state, r = F.r; if (!m) { frame(F.w, r.x, r.v, F.F); F.pos.copy(F.F.P); basis(F.F, r.th, Q); F.q.copy(Q); return 'ride'; }
    const age = Math.min(0.35, (performance.now() - m.at) / 1000), want = m.x + m.V * age, k = Math.min(1, dt * 9); r.x = Math.abs(want - r.x) > 30 ? want : r.x + m.V * dt + (want - r.x - m.V * dt) * k; r.V = m.V; r.edge = m.e; r.th += (m.th - r.th) * k;
    const w = R.waves.find((q) => q.lane === m.l) || F.w; if (w !== F.w) { F.w = w; r.v = m.v; } else r.v += (m.v - r.v) * k;
    if (m.a) { F.pos.x = r.x; F.pos.y += (m.a[0] - F.pos.y) * k; F.pos.z += (R.zc + m.a[1] - F.pos.z) * k; Q.setFromAxisAngle(UP, 0); F.q.slerp(Q, k); return m.u ? 'float' : 'g1'; }
    frame(w, r.x, r.v, F.F); F.pos.copy(F.F.P); basis(F.F, r.th, Q); F.q.slerp(Q, 1 - Math.exp(-14 * dt)); return Math.abs(r.edge) > 0.5 ? (r.edge > 0 ? 'handB' : 'handF') : 'ride';
  }
  foe() { return this.g.race.foes.find((f) => f.d.net); }
  // друг попал по мне
  hurt(m) {
    const g = this.g, R = g.race, me = R.me; if (this.phase !== 'race' || !R.on || R.over) return; const G = g.bend.guard; if ((G && G.till > g.t) || g.r.inv > 0 || me.fx.inv > 0) { this.send({ t: 'res', ok: 1 }); this.flash(true); g.ui.toast('Отбил!'); g.audio.ring(); return; }
    this.send({ t: 'res', ok: 0 }); this.flash(false); this.mark(1); g.r.inv = 1.2; me.fx.inv = 1.2; g.r.V *= 1 - Math.min(0.45, 0.2 + (m.k || 0.2)); g.r.wob = 1; g.shake = 0.8; g.bend.burst(me.pos.clone(), 120, 9); g.audio.thud(); g.audio.splash(1); g.ui.toast('Друг сбил тебя!');
    if (g.r.state === 'water' && g.F) g.launch(g.F, true, 0.35 + (m.k || 0.2), 6);
  }
  // друг пустил волну вбок: она летит ко мне, есть время поставить стенку
  incoming() {
    const g = this.g, B = g.bend, F = this.foe(), me = g.race.me; if (!F || B.th || g.race.over) return; B.init(); B.dress('water'); const q = B.take(); if (!q) return; q.busy = true; q.reset({ x: 0, y: 0, z: 0 });
    const dir = B.sideOf(F.pos) || 1; B.th = { f: F, q, dir, t: 0, from: F.pos.clone().sub(me.pos), net: true }; g.ui.toast(`Друг бьёт ${dir < 0 ? 'слева' : 'справа'}: ставь стенку!`); g.audio.noise(500, 2400, 1.5, 0.3, 'bandpass');
  }
  // ульт друга показываем у себя: та же вода, но от его доски. Урон приходит отдельно, когда она дойдёт
  ult(k) {
    const g = this.g, B = g.bend, F = this.foe(), name = { tsunami: 'ЦУНАМИ', dome: 'КУПОЛ', dragon: 'ВОДЯНОЙ ДРАКОН', part: 'МОРЕ РАССТУПАЕТСЯ' }[k]; if (!F || !name || this.phase !== 'race' || g.race.over) return; B.init(); B.dress('water');
    B.fx.push({ t: 0, f: k, lv: 3, pw: 1.35, who: F, dir: 1, tg: {}, from: B.hand.P.map((p) => p.clone()), step: null }); if (k !== 'dome') this.w9 = { t: 0, T: 2.6, text: `${name}! КУПОЛ или СТЕНКУ` }; g.ui.toast(k === 'dome' ? 'Друг закрылся куполом' : `Друг: ${name}! Ставь стенку или купол`); g.impact?.hit('#ff2bd6', 2);
  }
  // счёт поединка: кто сколько раз достал другого
  mark(i) { this.score[i]++; this.board(); this.limit(); }
  board() {
    if (!this.tab) { const d = (this.tab = document.createElement('div')); d.style.cssText = 'position:fixed;left:50%;top:100px;transform:translateX(-50%);z-index:6;pointer-events:none;padding:6px 18px;border-radius:22px;background:rgba(6,30,45,.7);color:#eafaff;font:800 20px system-ui;letter-spacing:.04em'; document.body.appendChild(d); }
    const on = this.phase === 'race' && this.g.race.on; this.tab.style.display = on ? '' : 'none'; if (on) this.tab.textContent = `ТЫ ${this.score[0]} : ${this.score[1]} ДРУГ · до ${WIN}`;
  }
  finished(res) { this.phase = 'done'; this.again = false; this.time = res && res.time; this.board(); this.fin(); this.ui(); }
  fin() { if (this.time) this.send({ t: 'fin', d: this.seed, time: this.time, k: this.score[1] }); }
  got(k) { if (k > this.score[0]) { this.score[0] = k; this.board(); this.limit(); } }
  // набрали нужное число: бой окончен у обоих, ждать финиша не нужно
  limit() { const R = this.g.race; if (this.phase !== 'race' || !R.on || R.over || Math.max(...this.score) < WIN) return; R.me.done ||= R.t - R.t0; R.finish(); }
  // кто выиграл: по сбиваниям, при равенстве по времени
  won() { const [a, b] = this.score; return a !== b ? Math.sign(a - b) : this.peer && this.peer.fin && this.time ? Math.sign(this.peer.fin - this.time) : 0; }
  // место считаем по времени на финише: оно у обоих одно и то же
  place9() { const t = this.peer && this.peer.fin; return !this.time ? 2 : !t || this.time <= t ? 1 : 2; }
  // окно комнаты
  ui() {
    if (!this.box) { const d = (this.box = document.createElement('div')); d.style.cssText = 'position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:rgba(3,14,26,.72);font:600 16px system-ui,sans-serif;color:#eafaff';
      d.innerHTML = '<div style="width:min(420px,92vw);padding:24px;border-radius:20px;background:#0c2638;border:1px solid #2f6a80;text-align:center"><h2 style="margin:0 0 4px">Вдвоём</h2><div data-w style="font:900 40px system-ui;margin:6px 0"></div><p data-s style="margin:6px 0 14px;opacity:.85"></p><div data-c style="font:800 56px ui-monospace,Consolas,monospace;letter-spacing:.14em;color:#7ff0d8"></div><button data-l style="margin:10px 0 18px">Скопировать ссылку для друга</button><div data-j style="display:flex;gap:8px;justify-content:center"><input data-i maxlength="6" placeholder="КОД ДРУГА" style="width:150px;padding:9px;border-radius:10px;border:1px solid #2f6a80;background:#061a28;color:#fff;font:700 18px ui-monospace;text-transform:uppercase;text-align:center"><button data-g>Войти к нему</button></div><button data-a style="margin-top:6px">Ещё раз</button><br><button data-x style="margin-top:16px;opacity:.75">Закрыть</button></div>';
      for (const b of d.querySelectorAll('button')) b.style.cssText += ';padding:10px 16px;border-radius:12px;border:0;background:#19a3b8;color:#fff;font:700 15px system-ui;cursor:pointer';
      const q = (s) => d.querySelector(s); q('[data-l]').onclick = () => navigator.clipboard?.writeText(this.link()).then(() => (q('[data-l]').textContent = 'Скопировано'));
      q('[data-g]').onclick = () => { const v = q('[data-i]').value.trim(); if (v.length >= 4) this.open(v); }; q('[data-x]').onclick = () => this.close(); q('[data-a]').onclick = () => { this.again = true; this.ui(); this.beat(); };
      q('[data-i]').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') q('[data-g]').click(); }); document.body.appendChild(d); }
    const q = (s) => this.box.querySelector(s), done = this.phase === 'done', net = this.links.some((l) => l.ready); this.box.style.display = 'flex'; q('[data-c]').textContent = done ? `${this.score[0]} : ${this.score[1]}` : this.code; const w9 = this.won(), W = q('[data-w]'); W.textContent = !done ? '' : w9 > 0 ? 'ТЫ ПОБЕДИЛ!' : w9 < 0 ? 'ТЫ ПРОИГРАЛ' : 'НИЧЬЯ'; W.style.color = w9 > 0 ? '#ffd23f' : w9 < 0 ? '#ff6b7a' : '#fff';
    q('[data-s]').textContent = done ? `По времени ты ${this.place9() === 1 ? 'первый' : 'второй'}. ${this.again ? 'Ждём, пока друг нажмёт «Ещё раз»' : this.peer ? '' : 'Друг вышел'}` : !net ? 'Подключаюсь…' : this.peer ? 'Друг здесь! Стартуем…' : 'Ждём второго игрока. Дай ему этот код или ссылку';
    q('[data-a]').style.display = done && this.peer ? '' : 'none'; q('[data-j]').style.display = done || this.peer ? 'none' : 'flex'; q('[data-l]').style.display = done || this.peer || !/^http/.test(location.protocol) ? 'none' : '';
  }
  link() { return location.origin + location.pathname + '?room=' + this.code; }
}
