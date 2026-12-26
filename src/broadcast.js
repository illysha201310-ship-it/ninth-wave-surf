// Прямой эфир: Цыпа кричит и переживает, Колибри разбирает и подкалывает. Говорят только о том, что случилось на самом деле.
// Событие → тема с важностью → отбор (одна реплика в очереди, старое выбрасываем) → голос, субтитр, реакция птиц.
import { MEETS } from './reactions.js';
import { AB } from './abilities.js';
import { hAt } from './arena.js';
import { CLIPS } from './voicelist.js';
// метка записи: та же, что в tools/voice.py
export const clip = (s) => { let x = 2166136261; for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619) >>> 0; return x.toString(16).padStart(8, '0'); };
const T = 'tsypa', K = 'kolibri', R0 = Math.random, big = (s) => (s || '').toUpperCase();
// {я} герой, {он} соперник, {сила} способность, {трюк} трюк, {n} число. Вариант: одна реплика или разговор двоих
const SAY = {
  begin: [[[T, 'Доброе утро, океан! С вами Цыпа!'], [K, 'И Колибри. Кто-то должен следить за фактами.']], [[K, 'Выходим в эфир. Цыпа, дыши.'], [T, 'Я ДЫШУ! Я ОЧЕНЬ ДЫШУ!']], [[T, '{я} на старте! У меня перья дыбом!'], [K, 'Это пух. Он у тебя всегда дыбом.']], [[K, 'Вода тёплая, ветер ровный. Цыпа уже охрип.'], [T, 'Я РАЗМИНАЛСЯ!']]],
  go: [[[T, 'ПОЕХАЛИ! Вода кипит, и я тоже!']], [[T, 'СТАРТ! Держите меня, я на птице!']], [[T, 'ПОШЛИ-ПОШЛИ-ПОШЛИ!']], [[K, 'Старт. Дальше только вода и решения.']]],
  dash: [[[K, 'Чистая реакция на старте. Остальные ещё думают.']], [[T, 'Как из пушки! Только мокрой!']]],
  lead: [[[T, 'МЫ ПЕРВЫЕ! Мы первые, я не верю!'], [K, 'Поверь. И держи темп.']], [[T, '{я} ВПЕРЕДИ ВСЕХ! Мама, включай телевизор!']], [[K, 'Лидер сменился. Теперь самое трудное: ехать без чужой спины.']], [[T, 'ПЕРВОЕ МЕСТО! Я не кричу, это голос такой!'], [K, 'Кричишь.']]],
  pass: [[[T, 'ОБОШЁЛ! Обошёл! Как стоячего!']], [[T, 'Мимо {он} со свистом!']], [[K, '{он} теперь смотрит в спину. Вид, говорят, хороший.']], [[T, 'ОБГОН! {он}, не грусти, сзади тоже красиво!']], [[K, 'Ещё одно место отыграно. Тихо и по делу.']]],
  lost: [[[T, 'Эй! Нас обогнали! Жми!']], [[K, '{он} проходит вперёд. Вежливо и обидно.']], [[T, 'Нет-нет-нет! {он} впереди! Верните как было!']], [[K, 'Место ушло к {он}. Гонка длинная, вернём.'], [T, 'ВЕРНЁМ!']]],
  rock: [[[K, 'Это камень. Он лежит здесь с начала гонки.']], [[T, 'АЙ! Я закрыл глаза! Что там?'], [K, 'Камень. Победил камень.']], [[T, 'БУМ! Доска цела? Коленки целы?']]],
  rocks: [[[K, 'Камень номер {n}. Напомню: камни не уступают дорогу.']], [[T, 'Опять камень! Они что, ходят за нами?'], [K, 'Нет. В этом весь смысл камней.']]],
  ice: [[[K, 'Вошли в лёд на полном ходу. Лёд против.']], [[T, 'Льдина! В мелкую крошку! Красиво и больно!']]],
  fall: [[[T, 'НЕЕЕТ! Всё, я не смотрю!'], [K, 'Смотри. Уже встаёт.']], [[K, 'Формально это падение. По сути тоже.']], [[T, 'Океан сказал «ням»!']], [[K, 'Вода приняла тепло. Как родная.']], [[T, 'Буль! Это был очень громкий буль!']]],
  falls: [[[K, 'Падение номер {n}. Совет: выше по стене, раньше разворот.']], [[T, 'Ещё разок искупались! {n}!'], [K, 'Цыпа, не считай вслух.'], [T, 'ПРО СЕБЯ НЕ УМЕЮ!']]],
  hurt: [[[T, 'АЙ-АЙ-АЙ! Прилетело! Держись!']], [[T, '{он} попадает! Это вообще законно?'], [K, 'Правило одно: увернись.']], [[K, 'Прилетело от {он}. Щит для этого и придуман.']], [[T, 'ОЙ! До нас долетели брызги! И чувства!']]],
  strike: [[[T, 'СБИЛ! Прямо с доски! Вы это видели?!']], [[T, 'БА-БАХ! Волной по боку! Красота!'], [K, 'Чисто сработано. Соперник плывёт за доской.']], [[K, 'Точное попадание. Минус скорость, плюс обида.']], [[T, 'ТОЧНО В {он}! До нас долетели брызги!']], [[K, 'Попадание. {он} пересматривает планы на день.']], [[T, 'ЕСТЬ! {он} крутится как чаинка!']]],
  ult: [[[T, 'ВОТ ОНО! {сила}! ДЕРЖИСЬ ЗА ПЕЛИКАНА!']], [[K, '{сила}. Советую всем отлететь. Мы уже отлетели.']], [[T, '{сила}! Я ЭТО ЧУВСТВУЮ КЛЮВОМ!'], [K, 'Это ветер.']]],
  ultFoe: [[[T, '{он} включает «{сила}»! Прячьте перья!']], [[K, '{он} отвечает по-крупному: «{сила}».']]],
  meet: [[[T, 'Стихии сцепились! {сила}! ПРЕКРАСНО!']], [[K, 'Это называется «{сила}». Красиво и немного опасно.']], [[T, '{сила}! Я такое только в яйце представлял!'], [K, 'В яйце темно.'], [T, 'ВОТ ПОЭТОМУ!']]],
  guard: [[[K, 'Щит вовремя. Вот что значит читать воду.']], [[T, 'ОТБИТО! Ты видел? ОТБИТО!']], [[K, 'Удар в щит. Ни капли лишней.']]],
  counter: [[[T, 'И ОТВЕТ! Прямо обратно! Почта вернулась отправителю!']], [[K, 'Контратака. Урок на тему «не бей первым».']]],
  broke: [[[K, 'Заряд сорван. Терпение было, времени не было.']], [[T, 'СОРВАЛИ! Прямо на самом интересном!']]],
  bait: [[[K, 'Приманка сработала. Печально и поучительно.']], [[T, 'ХА! Поверили! Я бы тоже поверил!'], [K, 'Ты и поверил.']]],
  trick: [[[T, '{трюк}! ЗАПИШИТЕ ЭТО!'], [K, 'Пеликан записывает всё.']], [[T, '{трюк}! У меня ноги подкосились, а они короткие!']], [[K, '{трюк}. Вход ровный, выход ещё ровнее.']], [[T, 'ААА! {трюк}! Ещё! Ещё!']], [[K, '{трюк}. Хорошо, что мы это сняли.']]],
  again: [[[K, 'Снова {трюк}. Красиво, но волна уже в курсе.']], [[K, '{трюк}, повтор. Судьи любят новое.'], [T, 'А Я ЛЮБЛЮ ВСЁ!']]],
  combo: [[[T, 'Комбо на {n}! Калькулятор дымится!'], [K, 'Калькулятор цел. Дымится Цыпа.']], [[K, 'Множитель {n}. Главное сейчас: не жадничать.']]],
  tube: [[[T, 'ВНУТРИ ТРУБЫ! Там зелёный собор из воды!']], [[K, 'Труба. Самое тихое место в шторме.'], [T, 'ТССС! ОЙ. Это я громко?']]],
  hop: [[[T, 'ПРЫЖОК на соседний вал! Там же ничего не было!'], [K, 'Там был вал. Он просто не шумел.']], [[K, 'Меняем волну. Иногда лучший поворот ведёт в воздух.']]],
  glide: [[[T, '{я} летит! Как я, только по-настоящему!'], [K, 'Цыпа, ты летишь на пеликане.']], [[K, 'Парим. Ветер сегодня щедрый.']]],
  giant: [[[T, 'ЭТО ВЕЛИКАН! Он закрывает солнце!'], [K, 'Высота {n} метров. Спуск будет быстрым.']], [[K, 'Вал в {n} метров. Скорость здесь лежит наверху, осталось её взять.']]],
  storm: [[[T, 'ГРОЗА! Мой пух наэлектризован!'], [K, 'Молниям сейчас легко. Остальным мокро.']], [[K, 'Пришла гроза. Заряды сегодня пойдут дальше.']]],
  fog: [[[K, 'Туман. Дальше едем по слуху.']], [[T, 'Ничего не вижу! Но комментирую!']]],
  gust: [[[K, 'Порыв ветра. С гребня сейчас бросит выше.']], [[T, 'ДЕРЖИСЬ! Меня чуть не сдуло в другую передачу!']]],
  whaleNear: [[[T, 'ТАМ ЧТО-ТО БОЛЬШОЕ! И ОНО ПОЁТ!'], [K, 'Горбатый кит. Тридцать тонн спокойствия.']], [[K, 'Впереди всплывает кит. Вода над ним поднимется, можно проехать.'], [T, 'ПО КИТУ?!']]],
  whaleRide: [[[T, 'ПО СПИНЕ КИТА! ОНИ ЕДУТ ПО КИТУ!'], [K, 'Кит не возражает. Кит вообще лучший из нас.']], [[K, 'Живой мост. Скажи ему спасибо.'], [T, 'СПАСИБО, КИТ!']]],
  whaleScared: [[[K, 'Напугали кита. А он пришёл посмотреть.']], [[T, 'Он ушёл! Он обиделся! КИТ, ВЕРНИСЬ!']]],
  breach: [[[T, 'ОН РАЗМЕРОМ С УЛИЦУ, И ОН ПРЫГНУЛ!'], [K, 'Сейчас от него придёт волна. Готовьтесь.']], [[T, 'КИТ ЛЕТИТ! КИТЫ УМЕЮТ ЛЕТАТЬ!'], [K, 'Секунды полторы. Но умеют.']]],
  look: [[[T, '{я} смотрит прямо на нас! ПРИВЕТ!'], [K, 'Взгляд в объектив. Оператор доволен.']], [[T, 'Пеликан машет! Я тоже машу!']], [[K, 'Крупный план. Хорошо получается.']]],
  back: [[[K, 'Едет обратно. Смело. Финиш, правда, с другой стороны.']], [[T, 'Куда?! Может, там забыли кошелёк?']]],
  slow: [[[K, 'Темп прогулочный. Вид и правда хороший.']], [[T, 'Мы никуда не торопимся! Мы торопимся! Я ЗАПУТАЛСЯ!']]],
  last: [[[T, 'Ничего! Я тоже был последним! Из яйца!'], [K, 'И посмотри, куда это тебя привело.']], [[K, 'Последнее место. Зато отсюда видно все чужие ошибки.']]],
  near: [[[T, 'ФИНИШ РЯДОМ! Я СЕЙЧАС ЛОПНУ!'], [K, 'Лопаться после финиша.']], [[K, 'Последние двести метров. Теперь без украшений.']]],
  close: [[[T, 'НОС К НОСУ! Доска к доске! Клюв к клюву!']], [[K, 'Разница меньше корпуса доски. Решит одна ошибка.']]],
  win: [[[T, 'ПОБЕДА! Я ПЛАЧУ, И ЭТО НЕ БРЫЗГИ!'], [K, 'Брызги тоже есть. Поздравляю, {я}.']], [[K, 'Первое место. Чистая работа.'], [T, 'ЧИСТАЯ?! ЭТО БЫЛО ВЕЛИКОЛЕПНО!']]],
  podium: [[[T, 'НА ПЬЕДЕСТАЛЕ! Он мокрый, но это ПЬЕДЕСТАЛ!']], [[K, 'Место {n}. Достойно. Плёнку посмотрим вместе.']]],
  tail: [[[T, 'Главное, что красиво!'], [K, 'Главное, что доехали. И красиво.']], [[K, 'Место {n}. Зато у нас прекрасный материал.']]],
  two: [[[T, 'ДВЕ РУКИ! Вы это видели?! ДВЕ!'], [K, 'Два потока сразу. Это уже школа.']], [[K, 'Левая держит, правая бьёт. Красиво.'], [T, 'Я так умею! Крыльями!']]],
  big: [[[T, 'ВОТ ЭТО УДАР! Весь океан подпрыгнул!']], [[K, 'Полная сила. Вода слушается.'], [T, 'А меня не слушается даже будильник!']], [[T, 'МОЩЬ! Камера, держи кадр!']]],
  duel: [[[T, 'Осторожно, удар сбоку! СТЕНКУ!']], [[K, 'Замах соперника. Ставь воду.']], [[T, '{он} замахивается! СТЕНКУ, СТЕНКУ!']], [[K, '{он} атакует. Есть секунда на защиту.']]],
  calm: [[[K, 'В открытом море волна несёт движение, а вода почти остаётся на месте.'], [T, 'Как я в понедельник!']], [[T, 'А дельфины спят?'], [K, 'Половиной мозга. Вторая следит за дыханием. Учись.']], [[K, 'Горбатые киты поют часами, и песни у них меняются.'], [T, 'Я ТОЖЕ ТАК МОГУ!'], [K, 'Мы знаем.']], [[T, 'В прошлой жизни я был волной!'], [K, 'В прошлой жизни ты был яйцом.']], [[K, 'Доски гавайских вождей бывали длиннее пяти метров.'], [T, 'А ноги?'], [K, 'Обычные.']], [[T, 'Колибри, а ты волнуешься?'], [K, 'У меня пульс тысяча. Это от природы.']]],
};
// важность: 5 перебивает, 1 говорит только в тишине. cd: сколько секунд молчать об этом же
const PR = { two: [4, 9], big: [3, 12], duel: [4, 9], begin: [3, 60], go: [4, 60], dash: [2, 60], lead: [4, 14], pass: [3, 9], lost: [3, 12], rock: [4, 8], rocks: [4, 14], ice: [3, 12], fall: [4, 8], falls: [4, 14], hurt: [3, 11], strike: [3, 11], ult: [4, 14], ultFoe: [3, 16], meet: [3, 15], guard: [3, 12], counter: [4, 12], broke: [3, 14], bait: [3, 14], trick: [3, 9], again: [2, 20], combo: [2, 25], tube: [2, 26], hop: [2, 22], glide: [2, 26], giant: [2, 40], storm: [2, 60], fog: [2, 60], gust: [1, 40], whaleNear: [4, 20], whaleRide: [5, 14], whaleScared: [4, 20], breach: [5, 14], look: [4, 16], back: [2, 24], slow: [1, 40], last: [1, 60], near: [4, 90], close: [3, 24], win: [5, 60], podium: [5, 60], tail: [5, 60], calm: [0, 13] };
const NAME = { [T]: 'Цыпа', [K]: 'Колибри' };

export class Broadcast {
  constructor(g, race) { this.g = g; this.race = race; this.set = 2; this.used = []; this.stat = { said: 0, drop: 0, cut: 0, by: {} }; race.bus.on('*', (e) => this.hear(e)); this.reset(); }
  reset() { this.cur = null; this.next = null; this.t = 0; this.quiet = 0; this.cd = {}; this.place = 0; this.pT = 0; this.slowT = 0; this.backT = 0; this.n = { rock: 0, fall: 0 }; this.lastTrick = ''; this.gap = 0; this.tubeT = 0; this.ui(null); }
  ui(l) { const f = this.g.ui.voice; if (f) f(l && { who: l.who, name: NAME[l.who], text: l.text }); }
  nm(q) { return q && !q.me ? q.name : (this.g.riderDef && this.g.riderDef.name) || 'Герой'; }
  crowd(e) {
    const A = this.g.audio, k = { two: 1.3, big: 1, hit: 0.8, pass: 0.5, lead: 0.7 }[e.type]; if (this.race.kind === 'lesson') return;
    if (e.type === 'go') { A.siren(); A.crowdCheer(1); } else if (e.type === 'finish') { A.siren(true); A.crowdCheer(e.place === 1 ? 1.6 : 0.8); } else if (k) A.crowdCheer(k);
  }
  hear(e) {
    this.crowd(e); const g = this.g, R = this.race, me = (q) => !!(q && q.me), v = {}; if (R.kind === 'lesson' && e.type !== 'finish') return; const go = (k, o) => this.want(k, { ...v, ...o });
    switch (e.type) {
      case 'begin': this.reset(); this.first = true; break; // первая реплика ждёт, пока появится картинка
      case 'go': go('go'); break;
      case 'pass': if (e.place === 1) go('lead'); else go('pass', { он: this.nm(e.by) }); break;
      case 'crash': if (e.o && e.o.ice) go('ice'); else { this.n.rock++; go(this.n.rock > 2 ? 'rocks' : 'rock', { n: this.n.rock }); } break;
      case 'fall': this.n.fall++; go(this.n.fall > 2 ? 'falls' : 'fall', { n: this.n.fall }); break;
      case 'hit': if (me(e.who) && e.by && !me(e.by)) go('hurt', { он: this.nm(e.by) }); else if (me(e.by) && !me(e.who)) go('strike', { он: this.nm(e.who) }); break;
      case 'two': go('two'); break; case 'big': go('big'); break; case 'duel': go('duel', { он: e.name }); break;
      case 'cast': if (e.ult) { const n = AB[e.id] ? AB[e.id].name : ''; if (me(e.who)) go('ult', { сила: big(n) }); else if (Math.abs(e.who.x - R.me.x) < 160) go('ultFoe', { он: this.nm(e.who), сила: n }); } break;
      case 'meet': if (e.P && e.P.distanceTo(g.r.pos) < 90) { const m = Array.isArray(MEETS) ? MEETS.find((q) => q.id === e.id) : MEETS[e.id]; go('meet', { сила: m ? m.name : 'Встреча' }); } break;
      case 'block': if (me(e.who)) go('guard'); break; case 'counter': if (me(e.who)) go('counter'); break;
      case 'break': if (me(e.who) || me(e.by)) go('broke'); break; case 'bait': if (me(e.by)) go('bait'); break;
      case 'trick': { const n = e.name; if (n === 'Рывок со старта') go('dash'); else if (/^(Перелёт|Через гребень)/.test(n)) go('hop'); else if (n === 'Парение') go('glide'); else if (/кита/.test(n)) break; else if (e.rep > 0 && e.val > 300) go('again', { трюк: n }); else if (e.mult >= 6 && R0() < 0.5) go('combo', { n: e.mult }); else if (e.val >= 600) go('trick', { трюк: n }); break; }
      case 'weather': if (e.kind === 'storm') go('storm'); else if (e.kind === 'fog') go('fog'); break; case 'gust': go('gust'); break;
      case 'whale': go({ near: 'whaleNear', ride: 'whaleRide', scared: 'whaleScared', breach: 'breach' }[e.k]); break;
      case 'look': go('look'); break;
      case 'finish': go(e.place === 1 ? 'win' : e.place <= 3 ? 'podium' : 'tail', { n: e.place }); break;
    }
  }
  want(k, v = {}) {
    if (!k || !this.set || !SAY[k]) return; const [p, cd] = PR[k]; if ((this.cd[k] || -99) > this.t) { this.stat.drop++; return; } if (this.set === 1 && p < 3) return;
    const q = { k, p, v, at: this.t }; if (this.cur && p >= 4 && p > this.cur.p && this.t - this.cur.t0 > 0.5) { this.stat.cut++; this.cur = null; this.gap = 0; this.next = q; return; } if (!this.next || p >= this.next.p) { if (this.next) this.stat.drop++; this.next = q; } else this.stat.drop++;
  }
  // вариант, который давно не звучал
  choose(k) { // пока голос включён, берём записанные реплики: они звучат живо
    const A = SAY[k].map((s, i) => [k + i, s]), R9 = A.filter(([, s]) => s.every(([, t]) => CLIPS.has(clip(t)))), all = this.g.audio.voice === 'speech' && R9.length ? R9 : A, L = all.filter(([id]) => !this.used.includes(id)), P = L.length ? L : all, q = P[R0() * P.length | 0]; this.used.push(q[0]); if (this.used.length > 26) this.used.shift(); return q[1]; }
  line(d) { const [who, raw] = d.lines[d.i], text = raw.replace(/\{([^}]+)\}/g, (_, k) => (k === 'я' ? this.nm() : d.v[k] ?? '')), T9 = Math.max(1.5, 0.75 + text.length * 0.052); d.end = this.t + T9; d.t0 = this.t; this.ui({ who, text }); this.stat.said++; this.stat.by[who] = (this.stat.by[who] || 0) + 1; (this.log ||= []).push(`${NAME[who]}: ${text}`); if (this.log.length > 60) this.log.shift(); const len = this.g.audio.speak(who, text, d.p >= 4 ? 1.15 : 1); if (this.g.crew) this.g.crew.say(who, Math.max(T9 * 0.8, len || 0)); }
  step(dt) {
    const g = this.g, R = this.race, r = g.r, me = R.me; this.t += dt; if (this.first && this.t > 0.7) { this.first = false; this.want('begin'); } if (R.go && !R.over && R.kind !== 'lesson') this.watch(dt);
    const d = this.cur; if (d) { if (this.t < d.end) return; if (++d.i < d.lines.length && !(this.next && this.next.p >= 4)) { this.line(d); return; } this.cur = null; this.gap = this.set === 1 ? 3.2 : 1.3; this.ui(null); this.quiet = 0; return; }
    this.gap -= dt; this.quiet += dt; let n = this.next; if (n && this.t - n.at > 2.6) { this.stat.drop++; n = this.next = null; } if (!n || (this.gap > 0 && n.p < 4)) return;
    this.next = null; this.cd[n.k] = this.t + PR[n.k][1]; this.cur = { ...n, lines: this.choose(n.k), i: 0 }; this.line(this.cur); void me; void r;
  }
  // то, что видно без событий: труба, великан, место, темп
  watch(dt) {
    const g = this.g, R = this.race, r = g.r, me = R.me, w = g.w; if (me.place && this.place && me.place > this.place && this.t - this.pT > 2) { this.pT = this.t; this.want('lost', { он: this.nm([...R.all].find((q) => q.place === me.place - 1)) }); } this.place = me.place;
    this.tubeT = g.inTube ? this.tubeT + dt : 0; if (this.tubeT > 0.9) { this.tubeT = -99; this.want('tube'); } if (w && r.state === 'water') { const h = hAt(w, r.pos.x) * w.H1; if (h > 13 && hAt(w, r.pos.x) > 1.3) this.want('giant', { n: Math.round(h) }); }
    this.slowT = r.state === 'water' && r.V < g.base * 0.6 && !(r.bk > 0.4) ? this.slowT + dt : 0; if (this.slowT > 3) { this.slowT = 0; this.want('slow'); } this.backT = r.bk > 0.6 ? this.backT + dt : 0; if (this.backT > 1.1) { this.backT = -20; this.want('back'); }
    const left = R.goal - me.x; if (left < 230 && left > 0) this.want('near'); if (R.foes.length > 1 && me.place === R.all.length && left < R.goal * 0.7) this.want('last'); if (left < R.goal * 0.4) for (const q of R.foes) if (!q.out && Math.abs(q.x - me.x) < 2.2) { this.want('close'); break; }
    if (this.quiet > 6 && !this.next && !this.cur && left > 400) this.want('calm');
  }
}
export { SAY, NAME };
