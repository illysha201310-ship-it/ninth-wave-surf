// Мир: Девять, команды, события, награды. Только данные и правила роста, экранов здесь нет (они в club.js).
import { SPOTS } from './spots.js';
import { TRACKS } from './track.js';

export const TEAMS = {
  pier: { name: 'Причал', col: '#ffc83d', line: 'Ома и Тик. Чинят доски и не верят, что море умерло' },
  still: { name: 'Белый штиль', col: '#7fdcff', line: 'Точность. Ни одного лишнего движения' },
  gale: { name: 'Сквозняк', col: '#9ff5c8', line: 'Трюки важнее места' },
  storm: { name: 'Гроза', col: '#8fa8ff', line: 'Скорость любой ценой' },
  forge: { name: 'Кузня', col: '#ff6a2a', line: 'Выросли у вулкана, огня не боятся' },
  deep: { name: 'Глубина', col: '#c79bff', line: 'О ней говорят шёпотом' },
};
const H = (base, skin, hair, cloth, o = {}) => ({ body: 'human', base, vt: { skin, hair, ...cloth }, ...o });
// look: тело. style: свой закон на воде, его читают elements.js и race.js
export const FOES = {
  tik: { name: 'Тик', team: 'pier', look: { id: 'tik', body: 'human', name: 'Тик', fur: '#c98a5e', belly: '#e0a880', dark: '#1d5f7a', hair: '#ffb12e', suit: '#23a6b8', suit2: '#fff1d6', iris: '#3f8f9a', cut: 'spike' }, board: 'fish', el: null, pace: 0.95, risk: 0.35, wits: 0.3 },
  bruno: { name: 'Бруно', team: 'pier', look: { id: 'capy', name: 'Бруно', fur: '#8a5a3c', belly: '#d9a77a', dark: '#4a2c1a', suit: '#e6452e', suit2: '#ffe9c4' }, board: 'wood', el: null, pace: 0.93, risk: 0.1, wits: 0.2 },
  mila: { name: 'Мила', team: 'gale', look: { id: 'otter', name: 'Мила', fur: '#a8764c', belly: '#f3dcbc', dark: '#54331f', suit: '#19b38a', suit2: '#ffe05c' }, board: 'neon', el: 'wind', pace: 0.96, risk: 0.6, wits: 0.35 },
  gus: { name: 'Гус', team: 'still', look: { id: 'peng', name: 'Гус', fur: '#22384a', belly: '#f4f7f2', dark: '#121f2b', suit: '#e6eef2', suit2: '#ffb12b' }, board: 'foil', el: 'water', pace: 0.97, risk: 0.3, wits: 0.45 },
  ash: { name: 'Уголёк', team: 'forge', look: { id: 'otter', name: 'Уголёк', fur: '#2f2a2e', belly: '#8a7a78', dark: '#141114', suit: '#ff6a2a', suit2: '#ffd27a' }, board: 'lava', el: 'fire', pace: 0.985, risk: 0.65, wits: 0.5 },
  volt: { name: 'Вольт', team: 'storm', look: { id: 'peng', name: 'Вольт', fur: '#3a3f7a', belly: '#e8ecff', dark: '#1d2048', suit: '#ffe05c', suit2: '#8fa8ff' }, board: 'bolt', el: 'bolt', pace: 0.99, risk: 0.55, wits: 0.55 },

  pedro: { name: 'Дон Педро', rank: 9, team: 'pier', title: 'Старый корабль', look: { id: 'capy', name: 'Дон Педро', fur: '#c08a4e', belly: '#e0b57e', dark: '#5f3d1f', suit: '#2f9e44', suit2: '#ffe066', fruit: '#f3d63a' }, board: 'long', el: null, pace: 0.985, risk: 0.2, wits: 0.6, style: 'block', bio: 'Тридцать лет держит девятое место и не хочет восьмого. Говорит, что выше дует.', tell: 'Занимает твой вал и твою высоту. Не толкайся: уйди на соседний.' },
  frida: { name: 'Фрида', rank: 8, team: 'still', title: 'Ровная линия', look: { id: 'peng', name: 'Фрида', fur: '#7a2e3b', belly: '#fff1e4', dark: '#4a1a24', suit: '#22b8cf', suit2: '#ffb12b' }, board: 'ice', el: 'water', pace: 0.995, risk: 0.35, wits: 0.7, style: 'ice', bio: 'Чертит на воде линии по линейке. Проиграла один раз и с тех пор тренируется в шторм.', tell: 'За ней остаётся лёд. Езжай выше или ниже полосы, на льду держит только прыжок.' },
  ray: { name: 'Рэй', rank: 7, team: 'storm', title: 'Семь секунд', look: { id: 'ray', body: 'human', name: 'Рэй', fur: '#e8bd9a', belly: '#f4d0b2', dark: '#1a2036', hair: '#2b3a6b', suit: '#2c3f8f', suit2: '#8fe6ff', iris: '#3f7fd0', cut: 'braid' }, board: 'bolt', el: 'bolt', pace: 1.0, risk: 0.5, wits: 0.75, style: 'strike', bio: 'Гоняет против часов, потому что люди его не догоняют. Считает вслух до семи.', tell: 'Молния каждые семь секунд. Круг на воде светится секунду: прыгни над ним.' },
  aura: { name: 'Аура', rank: 6, team: 'gale', title: 'Двое на ветру', look: H('nita', '#c98f6a', '#f3e7c8', { hue: 2.2, sat: 0.9, val: 1.05 }, { id: 'aura', name: 'Аура', hair: '#f3e7c8', suit: '#9ff5c8', suit2: '#fff6dc', iris: '#58b08a' }), board: 'neon', el: 'wind', pace: 1.0, risk: 0.7, wits: 0.7, style: 'twin', bio: 'Близнецы с крыши маяка. Одна сочиняет линию, второй проверяет её первым.', tell: 'Меняются валами одновременно. Когда один взлетел, его вал свободен.' },
  zef: { name: 'Зефа', rank: 6, team: 'gale', look: H('shen', '#c98f6a', '#f3e7c8', { hue: 1.0, sat: 0.9, val: 1.15 }, { id: 'zef', name: 'Зефа', hair: '#f3e7c8', suit: '#9ff5c8', suit2: '#fff6dc', iris: '#58b08a' }), board: 'fish', el: 'wind', pace: 0.995, risk: 0.7, wits: 0.65, style: 'twin' },
  mako: { name: 'Мако', rank: 5, team: 'forge', title: 'Не сиди сзади', look: { id: 'otter', name: 'Мако', fur: '#4d4a52', belly: '#cfd3d6', dark: '#26252b', suit: '#ff4a2a', suit2: '#ffe05c', shades: 1 }, board: 'shark', el: 'fire', pace: 1.012, risk: 0.7, wits: 0.8, style: 'burn', bio: 'Сжёг семь досок, восьмую сварил сам. Очки не снимает даже ночью.', tell: 'Вода за ним горит. Обходи соседним валом, а не по следу.' },
  kora: { name: 'Кора', rank: 4, team: 'forge', title: 'Хозяйка гейзеров', look: H('nita', '#8a5236', '#ff6a3a', { hue: 0.72, sat: 1.0, val: 0.7 }, { id: 'kora', name: 'Кора', hair: '#ff6a3a', suit: '#5a2a2a', suit2: '#ff9a3c', iris: '#d08030' }), board: 'lava', el: 'fire', pace: 1.015, risk: 0.55, wits: 0.85, style: 'geyser', bio: 'Сестра Мако. Ковала доски всем, кто выше неё, и каждую может узнать по звуку.', tell: 'Ставит гейзеры на развилках. Они бросают вверх любого: пользуйся.' },
  yun: { name: 'Юнь', rank: 3, team: 'still', title: 'Застывшая вода', look: H('shen', '#f0d6c0', '#dfeaf4', { hue: 2.6, sat: 0.55, val: 1.25 }, { id: 'yun', name: 'Юнь', hair: '#dfeaf4', suit: '#bfe4f5', suit2: '#ffffff', iris: '#6fb7e6' }), board: 'ice', el: 'water', pace: 1.022, risk: 0.45, wits: 0.9, style: 'freeze', bio: 'Молчит с того дня, как море перестало отвечать. На вопросы пишет на льду.', tell: 'Морозит весь вал. Будь в этот миг в воздухе или на соседнем.' },
  thea: { name: 'Тея', rank: 2, team: 'deep', title: 'Та, что поёт', look: H('nita', '#e6c0a4', '#5b3fa8', { hue: -1.4, sat: 1.0, val: 0.85 }, { id: 'thea', name: 'Тея', hair: '#6a4ac0', suit: '#8a5ae0', suit2: '#ffd98a', iris: '#a070e0' }), board: 'galaxy', el: 'water', pace: 1.028, risk: 0.55, wits: 0.92, style: 'song', bio: 'Ученица Нерея. Знает, почему Вал не приходит, и никому не говорит.', tell: 'Её песня тянет доску вниз, к скалам. В трубе не слышно.' },
  nereus: { name: 'Нерей', rank: 1, team: 'deep', title: 'Держит море', look: H('oma', '#b98a70', '#e8eef2', { hue: 2.9, sat: 0.7, val: 0.55 }, { id: 'nereus', name: 'Нерей', hair: '#e8eef2', suit: '#1f3f5a', suit2: '#ffd98a', iris: '#4fc0d0' }), board: 'galaxy', el: 'water', pace: 1.035, risk: 0.6, wits: 1.0, style: 'all', bio: 'Девять лет назад вызвал Девятый вал и потерял на нём друга. С тех пор держит море тихим, чтобы никто не поехал.', tell: 'Меняет стихии. Смотри на цвет круга и помни, что чем гасится.' },
};
for (const k in FOES) FOES[k].id = k;
export const NINE = ['pedro', 'frida', 'ray', 'aura', 'mako', 'kora', 'yun', 'thea', 'nereus'];

// kind: speed, trick, boss, survive. give: что открывается. need: репутация
export const EVENTS = [
  { id: 'e1', rank: 0, kind: 'speed', name: 'Местный заезд', track: 'lagoon', foes: ['tik', 'bruno', 'mila'], pace: 0.965, noB: 1, noU: 1, seed: 3, rep: 100, stars: 20, say: ['Тик', 'Четыре доски, один буй. Не догонишь, будешь вечером мыть воск.'] },
  { id: 'e2', rank: 9, kind: 'trick', name: 'Танцы на гребне', track: 'lagoon', foes: ['mila', 'bruno', 'gus'], goal9: 9000, noU: 1, seed: 11, rep: 120, stars: 25, say: ['Мила', 'Скорость скучная. Покажи, что умеешь в воздухе.'] },
  { id: 'b9', rank: 9, kind: 'boss', name: 'Старый корабль', track: 'reef', foes: ['pedro'], pace: 0.95, seed: 5, rep: 260, stars: 60, give: { shape: 'long', mat: 'foam', art: 'sun' }, say: ['Дон Педро', 'Девятое место уютное, сынок воды. Но если хочешь пройти, обойди меня вежливо.'], win: 'Хорошо прошёл. Возьми чертёж моего лонга, он терпеливее людей.', lose: 'Не спеши. Я тоже не спешу.' },
  { id: 'e3', rank: 8, kind: 'speed', name: 'Стеклянный кубок', track: 'reef', foes: ['gus', 'mila', 'volt', 'tik'], seed: 21, rep: 140, stars: 30, say: ['Гус', 'Белый штиль стартует секунда в секунду. Опоздавших не ждём.'] },
  { id: 'b8', rank: 8, kind: 'boss', name: 'Ровная линия', track: 'lagoon', foes: ['frida'], seed: 8, rep: 300, stars: 70, give: { el: 'water', mat: 'carbon', art: 'frost' }, say: ['Фрида', 'Я поеду по одной линии. Тебе хватит всего остального моря.'], win: 'Линия была ровной. Просто ты нашёл вторую. Лёд теперь твой.', lose: 'Ты ехал по моему льду. Не надо так.' },
  { id: 'e4', rank: 7, kind: 'survive', name: 'Ночь без берега', track: 'neon', foes: ['volt', 'ash'], seed: 31, rep: 160, stars: 35, say: ['Вольт', 'Валы гаснут один за другим. Кто дольше простоит, тот и прав.'] },
  { id: 'b7', rank: 7, kind: 'boss', name: 'Семь секунд', track: 'neon', foes: ['ray'], seed: 9, pace: 0.965, rep: 340, stars: 80, give: { el: 'bolt', shape: 'gun', art: 'zap' }, say: ['Рэй', 'Один. Два. Три. На семь смотри под ноги.'], win: 'Семь. Ты прыгал на семь. Никто раньше не слушал.', lose: 'Ты считал или боялся?' },
  { id: 'e5', rank: 6, kind: 'trick', name: 'Крыша маяка', track: 'cliffs', foes: ['mila', 'volt', 'gus'], goal9: 22000, seed: 41, rep: 180, stars: 40, say: ['Мила', 'Клыки созданы для полётов. Земля тут только мешает.'] },
  { id: 'b6', rank: 6, kind: 'boss', name: 'Двое на ветру', track: 'cliffs', foes: ['aura', 'zef'], seed: 12, rep: 380, stars: 90, give: { el: 'earth', shape: 'square', art: 'wing' }, say: ['Аура', 'Нас двое, ты один. Честно: у тебя больше места.'], win: 'Зефа говорит, что мы поддались. Зефа врёт.', lose: 'Ты смотрел на меня. А надо было на вал.' },
  { id: 'e6', rank: 5, kind: 'speed', name: 'Пепельная сотня', track: 'ash', foes: ['ash', 'volt', 'gus', 'mila'], seed: 51, rep: 200, stars: 45, say: ['Уголёк', 'Дыши через воротник и не отставай: сзади горячо.'] },
  { id: 'b5', rank: 5, kind: 'boss', name: 'Не сиди сзади', track: 'forge', foes: ['mako'], seed: 13, rep: 420, stars: 100, give: { el: 'fire', fins: 4, art: 'flame' }, say: ['Мако', 'Всё, что ты увидишь, это мой огонь. Любуйся.'], win: 'Обошёл по чистой воде... Забирай плавники. Себе ещё сварю.', lose: 'Подгорело?' },
  { id: 'e7', rank: 4, kind: 'survive', name: 'Плавильня', track: 'forge', foes: ['ash', 'mako'], seed: 61, rep: 220, stars: 50, say: ['Уголёк', 'Вулкан сегодня злой. Мы тоже.'] },
  { id: 'b4', rank: 4, kind: 'boss', name: 'Хозяйка гейзеров', track: 'grotto', foes: ['kora'], seed: 14, rep: 460, stars: 110, give: { mat: 'glass', art: 'magma' }, say: ['Кора', 'Слышу твою доску. Хвост свистит. Сейчас покажу, где она треснет.'], win: 'Мои гейзеры, твоя голова. Держи вулканическое стекло, оно тебе нужнее.', lose: 'Гейзер не враг. Враг тот, кто его объезжает.' },
  { id: 'e8', rank: 3, kind: 'speed', name: 'Последний допуск', track: 'cliffs', foes: ['frida', 'volt', 'ash', 'gus'], seed: 71, pace: 1.015, rep: 240, stars: 55, say: ['Фрида', 'Дальше третьего места пускают только тех, кто не ошибается.'] },
  { id: 'b3', rank: 3, kind: 'boss', name: 'Застывшая вода', track: 'reef', foes: ['yun'], seed: 15, pace: 0.955, rep: 500, stars: 120, give: { shape: 'needle', art: 'moon' }, say: ['Юнь', '(пишет на льду) Море молчит. Послушаем вместе.'], win: '(впервые вслух) Оно ответило. Тебе.', lose: '(стирает надпись ладонью)' },
  { id: 'e9', rank: 2, kind: 'survive', name: 'Песня у скал', track: 'ash', foes: ['ray', 'mako', 'frida'], seed: 81, rep: 260, stars: 60, say: ['Рэй', 'Она поёт, и люди забывают рулить. Я ставлю таймер.'] },
  { id: 'b2', rank: 2, kind: 'boss', name: 'Та, что поёт', track: 'neon', foes: ['thea'], seed: 16, pace: 0.975, rep: 560, stars: 140, give: { el: 'water', art: 'star' }, say: ['Тея', 'Поверни. Он не злой, он боится. И я боюсь за тебя.'], win: 'Тогда слушай. Вал можно вызвать, но проехать его надо не одному. Возьми мой прилив.', lose: 'Вернись, когда перестанешь слушать только себя.' },
  { id: 'b1', rank: 1, kind: 'boss', name: 'Девятый вал', track: 'ninth', foes: ['nereus'], seed: 17, pace: 0.93, rep: 900, stars: 300, give: { art: 'ninth' }, say: ['Нерей', 'Я держал эту дверь девять лет. Хочешь войти, держись рядом со мной, а не впереди меня.'], win: 'Мой друг смеялся бы сейчас. Море твоё. Проси.', lose: 'Живой. И этого хватит на сегодня.' },
];
export const KINDS = { speed: ['Гонка', 'speed'], trick: ['Трюки', 'trick'], boss: ['Вызов', 'crown'], survive: ['Выживание', 'survive'], lesson: ['Урок', 'help'] };
export const evById = (id) => EVENTS.find((e) => e.id === id);
// где игрок стоит в списке: 10 = ещё без номера
export const rankOf = (c) => { let r = 10; for (const e of EVENTS) if (e.id[0] === 'b' && c.won[e.id]) r = Math.min(r, e.rank); return r; };
export function openEvents(c) { const out = []; let blocked = false; for (const e of EVENTS) { out.push({ e, won: !!c.won[e.id], open: !blocked }); if (!c.won[e.id]) blocked = true; } return out; }
export const nextEvent = (c) => EVENTS.find((e) => !c.won[e.id]) || null;
export const newCareer = () => ({ on: false, el: null, els: [], won: {}, rep: 0, best: {}, tut: 0, parts: { shape: ['short', 'fish'], mat: ['wood'], art: ['clean', 'stripe', 'wave'], fins: [1, 2, 3], tail: ['squash', 'pin', 'swallow', 'square'] }, bd: null, seen: {}, lost: {}, meets: {}, mast: {}, arts: {}, artN: {}, worn: [], rel: {}, task: null });

// карьера из сохранения: недостающие поля берутся из новой
// сохранения версий 5 и 6: лёд и прилив стали водой, ветер стал землёй и оставил артефакт
const MOVED = { ice: 'water', tide: 'water', wind: 'earth' };
export function loadCareer(c) { const n = newCareer(), r = { ...n, ...c, parts: { ...n.parts, ...(c && c.parts) } }; if (r.els.some((e) => MOVED[e]) || MOVED[r.el]) { r.arts = { ...(r.arts || {}) }; if (r.els.includes('wind')) { r.arts.aeol = 1; r.worn = ['aeol']; } r.els = [...new Set(r.els.map((e) => MOVED[e] || e))]; r.el = MOVED[r.el] || r.el; } return r; }
export function raceSpot(ev) { const T = typeof ev.track === 'string' ? TRACKS[ev.track] : ev.track, s = SPOTS.find((q) => q.id === T.theme); return { ...s, id: 'race', name: T.name, trial: 1, race: ev, world: 0, isle: ev.wild === 'sea' ? 1 : 0, legends: null, goal: 0, chop: Math.min(s.chop, 0.5), H: T.H, frame: null }; }
// реплики между событиями: [кто, что]. after: после победы, before: перед первым показом
export const STORY = {
  start: [['Тик', 'О, живой! Ома сказала, ты приехал кататься. А волн нет: море второй срок молчит.'], ['Тик', 'Но у меня есть одна заводь. Бери доску, проверим руки.']],
  water: [['Ома', 'Видел? Вода под тобой светилась. Такого не было девять лет.'], ['Ома', 'Море отвечает каждому по-своему. Послушай, что оно говорит тебе.']],
  e1: [['Ома', 'Есть девять имён. Кто первый в списке, тот может вызвать Девятый вал и попросить у моря одно желание.'], ['Ома', 'Сейчас первый Нерей. Он держит море тихим и на старт не выходит. Почему, никто из них тебе не скажет.'], ['Тик', 'Зато можно спросить у каждого лично. На доске. Начни с Педро, он добрый.']],
  b8: [['Тик', 'Два номера за тобой! Фрида отдала лёд. Она никому ничего не отдаёт.'], ['Ома', 'Не радуйся быстро. С седьмого они начинают считать тебя соперником, а не гостем.']],
  b6: [['Ома', 'Аура с крыши маяка видела волну на горизонте. Первую за много лет.'], ['Ома', 'Море просыпается там, где ты едешь. Нерей это тоже заметил.']],
  b5: [['Ома', 'Пора тебе знать. Девять лет назад первым номером была я.'], ['Ома', 'Мы вышли на Вал втроём: я, Нерей и его друг Орин. Вернулись двое. Я сняла свой номер в тот же вечер.']],
  b3: [['Юнь', 'Он не враг морю. Он его сторож. Он запер его, чтобы никто больше не остался внутри.']],
  b2: [['Тея', 'Орин смеялся, когда падал. Нерей слышит это каждую ночь.'], ['Тея', 'Поедь с ним рядом. Не чтобы победить. Чтобы он доехал.']],
  b1: [['Нерей', 'Проси.'], ['Ты', 'Пусть море снова будет громким.'], ['Ома', 'Слышишь? Это не шторм. Это оно смеётся.']],
};
export const CREATURES = [
  ['whale', 'Кит-остров', 'Спит у поверхности. Моряки не раз причаливали к его спине'], ['hippo', 'Гиппокамп', 'Наполовину конь, наполовину рыба. Нырни рядом, и он повезёт'], ['dolphin', 'Дельфин', 'Едет на той же волне, что и ты, и делает это лучше'], ['octo', 'Осьминог', 'Три сердца, восемь рук и ни одной тайны, которую он выдаст'],
  ['puffer', 'Рыба-шар', 'Обижается шаром. Через минуту прощает'], ['cyclops', 'Циклоп', 'Каменный. Говорят, смотрит на тебя, пока ты не смотришь на него'], ['colossus', 'Посейдон', 'Статуя, которую видно с любого старта'],
];
