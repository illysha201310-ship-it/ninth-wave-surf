// Путь героя: что растёт между заплывами. Чистые данные и правила, без экрана и воды: их легко проверить отдельно.
// Приём открывается только практикой: не очками, а тем, что ты это сделал. Каждый открытый приём меняет бой, а не цифру урона.
// Новая стихия позже = свой список веток с тем же видом записи, остальной код о воде ничего не знает.
export const TECH = {
  water: [
    { id: 'hit', name: 'Удар', ic: '→', t: [
      { id: 'h1', name: 'Второй гребень', n: 20, k: 'hit', how: 'Попади водой 20 раз', txt: 'удар перескакивает на второго врага рядом' },
      { id: 'h2', name: 'Третья волна', n: 8, k: 'combo', how: 'Собери 8 связок из трёх разных приёмов', txt: 'третий разный приём подряд бьёт втрое сильнее' }] },
    { id: 'guard', name: 'Защита', ic: '▮', t: [
      { id: 'g1', name: 'Отражение', n: 8, k: 'block', how: 'Прими 8 ударов на стенку или щит', txt: 'отбитый удар возвращается хозяину' },
      { id: 'g2', name: 'Вода помнит', n: 10, k: 'exact', how: 'Поставь стенку в последний миг 10 раз', txt: 'точная стенка возвращает четверть воды' }] },
    { id: 'move', name: 'Движение', ic: '»', t: [
      { id: 'd1', name: 'Водяной след', n: 7, k: 'clean', how: 'Уйди рывком от удара 7 раз', txt: 'чистый уход бьёт всех, кто рядом' },
      { id: 'd2', name: 'Двойной рывок', n: 25, k: 'clean', how: 'Уйди рывком от удара 25 раз', txt: 'два рывка подряд' }] },
    { id: 'hold', name: 'Контроль', ic: '◎', t: [
      { id: 'c1', name: 'Плен', n: 12, k: 'hold', how: 'Накрой врагов вихрем, стеной или глыбой 12 раз', txt: 'пойманный враг дольше не может ответить' },
      { id: 'c2', name: 'Перехват', n: 10, k: 'break', how: 'Собей замах врага 10 раз', txt: 'сбитый замах возвращает воду и открывает врага' }] },
    { id: 'rise', name: 'Подъём', ic: '↑', t: [
      { id: 'l1', name: 'Удар с неба', n: 8, k: 'air', how: 'Попади 8 раз из прыжка', txt: 'приземление после подъёма бьёт кругом' },
      { id: 'l2', name: 'Живая вода', n: 20, k: 'air', how: 'Попади 20 раз из прыжка', txt: 'подъём волной лечит рану, раз в 40 секунд' }] },
  ],
};
export const LV = (xp) => { let l = 1, n = 200, a = 0; while (xp - a >= n) { a += n; l++; n = Math.round(n * 1.28); } return { l, xp: xp - a, need: n }; };

// люди острова: у каждого свои поручения и свои дары за доверие
export const FOLK = {
  oma: { name: 'Ома', care: 'звери и равновесие', gift: ['+1 сердце', 'ещё +1 сердце'] },
  tik: { name: 'Тик', care: 'ловкость и трюки', gift: ['выходишь с полной водой', 'рывок копится быстрее'] },
  ray: { name: 'Рэй', care: 'риск и добыча', gift: ['раковины богаче', 'при падении теряешь четверть, а не половину'] },
};
export const TRUST = [3, 8];
const JOBS = [
  ['oma', 'kill', 4, 'Усмири 4 морских зверей', 25], ['oma', 'octo', 2, 'Прогони 2 осьминогов с волн', 30], ['oma', 'break', 3, 'Собей замах врага 3 раза', 25], ['oma', 'elite', 1, 'Найди и победи вожака', 45], ['oma', 'giant', 1, 'Усмири Хозяина Девятого вала', 90],
  ['tik', 'clean', 4, 'Уйди рывком от 4 ударов', 25], ['tik', 'combo', 2, 'Собери 2 связки из трёх приёмов', 25], ['tik', 'air', 3, 'Попади из прыжка 3 раза', 30], ['tik', 'conch', 1, 'Поймай золотого конька', 45], ['tik', 'untouched', 1, 'Победи стаю без единой раны', 35],
  ['ray', 'shell', 2, 'Вскрой 2 раковины', 25], ['ray', 'dist', 3000, 'Пройди 3 км за один заплыв', 30], ['ray', 'bag', 60, 'Принеси на берег 60 жемчужин за раз', 35], ['ray', 'hit', 12, 'Попади водой 12 раз', 20], ['ray', 'side', 3, 'Победи 3 гиппокампов', 30],
];
export const fresh = () => ({ xp: 0, n: {}, got: [], rep: { oma: 0, tik: 0, ray: 0 }, jobs: [], ji: { oma: 0, tik: 0, ray: 0 }, best: { dist: 0, bag: 0 }, kills: {}, giants: 0, trips: 0 });

export class Path {
  constructor(save, keep) { const f = fresh(), w = save.wild || {}; this.keep = keep; this.w = save.wild = { ...f, ...w, rep: { ...f.rep, ...w.rep }, ji: { ...f.ji, ...w.ji }, best: { ...f.best, ...w.best } }; this.news = []; this.fill(); }
  has(id) { return this.w.got.includes(id); }
  get lv() { return LV(this.w.xp).l; }
  trust(k) { return TRUST.filter((n) => this.w.rep[k] >= n).length; }
  get hearts() { return 4 + this.trust('oma') + (this.lv >= 4 ? 1 : 0) + (this.lv >= 9 ? 1 : 0); }
  fill() { for (const who of Object.keys(FOLK)) if (!this.w.jobs.some((j) => j.who === who)) { const L = JOBS.filter((j) => j[0] === who), q = L[this.w.ji[who]++ % L.length]; this.w.jobs.push({ who, k: q[1], n: q[2], txt: q[3], pay: q[4], c: 0 }); } }
  // событие из моря: копится и в приёмы, и в поручения. Возвращает новости для экрана
  note(k, v = 1, set) {
    const w = this.w, out = []; w.n[k] = set ? Math.max(w.n[k] || 0, v) : (w.n[k] || 0) + v;
    for (const B of TECH.water) for (let i = 0; i < B.t.length; i++) { const t = B.t[i]; if (t.k === k && !this.has(t.id) && w.n[k] >= t.n && (!i || this.has(B.t[i - 1].id))) { w.got.push(t.id); w.xp += 40; out.push({ type: 'tech', t, B }); } }
    for (const j of [...w.jobs]) if (j.k === k) { j.c = Math.min(j.n, set ? Math.max(j.c, v) : j.c + v); if (j.c >= j.n) { const a = this.trust(j.who); w.rep[j.who]++; w.xp += 35; w.jobs.splice(w.jobs.indexOf(j), 1); out.push({ type: 'job', j, gift: this.trust(j.who) > a ? FOLK[j.who].gift[a] : null }); } }
    if (out.length) { this.fill(); this.keep(); } return out;
  }
  gain(xp) { const a = this.lv; this.w.xp += Math.round(xp); return this.lv > a ? this.lv : 0; }
}
