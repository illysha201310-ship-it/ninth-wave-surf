// Характеры соперников. У каждого нрав, злость, расположение к тебе и память о том, что случилось в этой гонке.
// От этого зависит, кого он бьёт, как часто, как рискует и что говорит. Между гонками остаётся только отношение от -3 до 3.
// Это внутриигровая симуляция: соперники не настоящие игроки.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt)), R0 = Math.random, any = (L) => L[R0() * L.length | 0];
export const NATURE = { tik: 'warm', bruno: 'warm', mila: 'sly', gus: 'warm', ash: 'hot', volt: 'proud', pedro: 'warm', frida: 'cool', ray: 'proud', aura: 'sly', zef: 'sly', mako: 'hot', kora: 'hot', yun: 'cool', thea: 'sly', nereus: 'proud' };
// heat: как быстро злится; cool: как быстро остывает; heart: легко ли с ним подружиться
const TEMPER = { warm: { heat: 0.5, cool: 0.10, heart: 1.4 }, hot: { heat: 1.5, cool: 0.035, heart: 0.7 }, cool: { heat: 0.4, cool: 0.12, heart: 0.8 }, sly: { heat: 0.8, cool: 0.07, heart: 1.0 }, proud: { heat: 1.0, cool: 0.045, heart: 0.6 } };
const SAY = {
  warm: { hurt: ['Ай! Мокро и обидно', 'Ну ты даёшь!', 'Эй, полегче!'], strike: ['Извини! Это гонка', 'Поймал волну?'], passed: ['Давай-давай, догоню', 'Хорошо идёшь!'], pass: ['Привет и пока!', 'Не отставай!'], admire: ['Вот это да!', 'Научишь?', 'Красота!'], taunt: ['Ах так?', 'Смешно, смешно'], clap: ['Спасибо!', 'И тебе удачи!'], bow: ['Мир!', 'Уважаю'], laugh: ['Сам смеюсь', 'Зато весело!'], hi: ['Привет!', 'Здорово!'], mate: ['С тобой хорошо ехать'], rage: ['Всё, я серьёзно!'] },
  hot: { hurt: ['Ты труп на доске!', 'Сейчас закипит!', 'Зря ты это'], strike: ['Горячо?', 'Не сиди сзади!'], passed: ['Стоять!', 'Вернись сюда!'], pass: ['С дороги!', 'Моя волна!'], admire: ['Ладно. Это было сильно', 'Ого. Повтори'], taunt: ['Держись!', 'Сам напросился!'], clap: ['Хм. Приятно', 'Не подлизывайся'], bow: ['Ладно, живи', 'Принято'], laugh: ['Смешно тебе?!', 'Сейчас посмеёмся'], hi: ['Чего машешь?', 'Угу'], mate: ['Ты нормальный соперник'], rage: ['ГОРИ ОНО ВСЁ!'] },
  cool: { hurt: ['Неплохо', 'Запомню', 'Холодно и точно'], strike: ['Линия важнее силы', 'Тише едешь'], passed: ['Рано радуешься', 'Вижу твою ошибку'], pass: ['Вода выбрала меня', 'Спокойно'], admire: ['Чисто', 'Хорошая линия'], taunt: ['Пустой звук', 'Береги дыхание'], clap: ['Благодарю', 'Взаимно'], bow: ['С уважением', 'Кланяюсь'], laugh: ['Смех сбивает ритм'], hi: ['Доброй воды'], mate: ['С тобой вода ровнее'], rage: ['Лёд тоже ломается'] },
  sly: { hurt: ['Ой, а я тебя не ждала', 'Хитро. Мой приём', 'Больно и красиво'], strike: ['Сюрприз!', 'Смотри под доску'], passed: ['Иди, иди. Там камни', 'Я именно этого и ждала'], pass: ['Чмок!', 'Не моргай'], admire: ['Украду этот трюк', 'Ммм, красиво'], taunt: ['Мило', 'Попробуй поймай'], clap: ['Ах, поклонники!', 'Мерси'], bow: ['Какие манеры', 'Договорились'], laugh: ['Смейся, пока впереди'], hi: ['Приветик'], mate: ['Не трону. Сегодня'], rage: ['Игры кончились'] },
  proud: { hurt: ['Дерзко', 'Ты ответишь', 'Мало кто попадал'], strike: ['Учись', 'Так это делается'], passed: ['Ненадолго', 'Наслаждайся минутой'], pass: ['Порядок восстановлен', 'Место занято'], admire: ['Достойно', 'Ты растёшь'], taunt: ['Не дорос', 'Запомню твои слова'], clap: ['Заслуженно', 'Знаю'], bow: ['Вот это правильно', 'Уважение принято'], laugh: ['Смеётся последний'], hi: ['Мы знакомы?'], mate: ['Ты заслужил место рядом'], rage: ['Теперь во всю силу'] },
};
export class Minds {
  constructor(race) { this.race = race; this.g = race.g; race.bus.on('*', (e) => this.hear(e)); this.quiet = 0; this.stat = { said: 0, spared: 0, grudge: 0 }; }
  begin(rel = {}) { this.quiet = 2; this.stat = { said: 0, spared: 0, grudge: 0 }; for (const F of this.race.foes) { const k = NATURE[F.d.id] || 'warm', r = clamp(rel[F.d.id] || 0, -3, 3); F.mind = { k, T: TEMPER[k], anger: r < 0 ? 0.12 * -r : 0, like: r / 4, r, sp: 0, hot: false }; F.say = null; F.emo = null; F.grudge = 0; } }
  // реплика над головой: не чаще раза в 2,2 с на всех и раза в 7 с у одного
  say(F, k, p = 0) { const M = F.mind, L = SAY[M.k][k]; if (!L || F.out || this.g.crew && this.race.over || Math.abs(F.x - this.g.r.pos.x) > 110) return; if (!p && (this.quiet > 0 || M.sp > 0)) return; const t = any(L); F.say = { t, T: 1.5 + t.length * 0.05 }; this.quiet = 2.2; M.sp = 7; this.stat.said++; const a = this.g.audio, f = { warm: 330, hot: 210, cool: 300, sly: 420, proud: 170 }[M.k]; a.at(F.pos, () => { const n = Math.min(6, 2 + (t.length / 6 | 0)); for (let i = 0; i < n; i++) { const q = f * (0.9 + 0.35 * R0()); a.tone(q, 0.09, 0.22, 'triangle', i * 0.095, q * (0.85 + 0.3 * R0())); } }); }
  anger(F, d) { const M = F.mind; M.anger = clamp(M.anger + d * (d > 0 ? M.T.heat : 1), 0, 1.2); if (M.anger > 0.85 && !M.hot) { M.hot = true; F.grudge = Math.max(F.grudge, 8); this.stat.grudge++; this.say(F, 'rage', 1); } if (M.anger < 0.4) M.hot = false; }
  like(F, d) { const M = F.mind, was = M.like; M.like = clamp(M.like + d * M.T.heart, -1, 1); if (was < 0.55 && M.like >= 0.55) this.say(F, 'mate', 1); }
  pose(F, id, T = 1.6) { F.emo = { id, t: T }; }
  near(D) { const x = this.g.r.pos.x; return this.race.foes.filter((F) => !F.out && F.mind && Math.abs(F.x - x) < D); }
  hear(e) {
    const R = this.race, me = (q) => !!(q && q.me), F = [e.who, e.by].find((q) => q && q.mind); if (!R.on) return;
    if (e.type === 'hit' && me(e.by) && e.who && e.who.mind) { this.anger(e.who, 0.3); this.like(e.who, -0.08); this.say(e.who, 'hurt'); }
    else if (e.type === 'hit' && me(e.who) && e.by && e.by.mind) { this.anger(e.by, -0.25); e.by.grudge = 0; this.say(e.by, 'strike'); if (R0() < 0.4) this.pose(e.by, 'laugh'); }
    else if (e.type === 'pass' && e.by && e.by.mind) { this.anger(e.by, 0.10); this.say(e.by, 'passed'); }
    else if (e.type === 'lost' && F) { this.anger(F, -0.15); this.say(F, 'pass'); if (F.mind.k !== 'cool' && R0() < 0.35) this.pose(F, 'cheer'); }
    else if (e.type === 'trick' && e.val >= 1500) { for (const q of this.near(60)) { this.like(q, 0.05); if (R0() < 0.35) { this.say(q, 'admire'); if (q.mind.anger < 0.5) this.pose(q, 'clap', 1.8); } } }
    else if ((e.type === 'bait' || e.type === 'counter') && F) this.anger(F, 0.22);
    else if (e.type === 'emote') this.emote(e.id);
  }
  // жест игрока видят те, кто рядом
  emote(id) {
    const L = this.near(80), x = this.g.r.pos.x; if (!L.length) return 0; const N = L.sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
    if (id === 'taunt') { this.anger(N, 0.42); this.like(N, -0.12); N.grudge = 9; N.tk = Math.min(N.tk ?? 1, 0.5); this.say(N, 'taunt', 1); }
    else if (id === 'laugh') { for (const q of L) { const low = q.fx.sT > 0 || (q.hitT || -99) > this.race.t - 6; if (low) { this.anger(q, 0.3); this.say(q, 'laugh', 1); } else this.like(q, 0.03); } }
    else if (id === 'clap') { for (const q of L) { this.like(q, 0.14); this.anger(q, -0.12); } this.say(N, 'clap', 1); }
    else if (id === 'bow') { for (const q of L) { this.anger(q, -0.55); this.like(q, 0.10); q.grudge = 0; } this.say(N, 'bow', 1); if (N.mind.k !== 'hot') this.pose(N, 'bow'); }
    else if (id === 'hi') { this.like(N, 0.08); this.say(N, 'hi', 1); this.pose(N, 'hi'); }
    return L.length;
  }
  step(dt) { this.quiet -= dt; for (const F of this.race.foes) { const M = F.mind; if (!M) continue; M.sp -= dt; F.grudge = Math.max(0, F.grudge - dt); M.anger = Math.max(0, M.anger - dt * M.T.cool); if (F.say && (F.say.T -= dt) < 0) F.say = null; if (F.emo && (F.emo.t -= dt) < 0) F.emo = null; if (F.fx.sT > 0) F.hitT = this.race.t; F.mk = damp(F.mk || 0, 0.022 * M.anger - 0.006 * Math.max(0, M.like), 2, dt); } }
  // кого бить: обидчика, а друга пощадить (боссы на вызове не щадят)
  target(F, tg) { const me = this.race.me, M = F.mind; if (!M) return tg; if (F.grudge > 0 && me.w && !me.done && Math.abs(me.x - F.x) < 85) return me; if (tg && tg.me && !F.d.boss && this.race.kind !== 'boss' && M.like > 0.5 && R0() < 0.75) { this.stat.spared++; return null; } return tg; }
  // что останется после гонки
  result(rel = {}) { const out = []; for (const F of this.race.foes) { const M = F.mind; if (!M) continue; const d = clamp(Math.round((M.like - M.r / 4) * 2.2 - (M.anger > 0.6 ? 1 : 0)), -1, 1); if (d) { rel[F.d.id] = clamp((rel[F.d.id] || 0) + d, -3, 3); out.push([F.d.id, F.name, d, rel[F.d.id]]); } } return out; }
}
export const RELS = { '-3': 'не простит', '-2': 'злится', '-1': 'косится', 0: '', 1: 'здоровается', 2: 'уважает', 3: 'друг' };
