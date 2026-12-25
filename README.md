# Девятый вал
3D-серфинг в браузере: гонки по волнам, пять стихий, лестница из девяти соперников и своя доска.

**[Играть в браузере](https://illysha201310-ship-it.github.io/ninth-wave-surf/)** (первая загрузка около 17 МБ, лучше с компьютера)

![Девятый вал](cover.jpg)

Без интернета: двойной клик по `dist/index.html`. Рядом должна лежать папка `dist/a/` с моделями, интернет не нужен.

Сборка после правок: `node build.mjs`

Память проекта: сначала `PROJECT_CONTEXT.md` и `PROJECT_STATE.md`, потом `CODE_MAP.md` (что в каком файле), `ARCHITECTURE_DECISIONS.md`, `TECH_DEBT.md`.

Как устроено: игра начинается на пляже. «Архипелаг» это открытый мир: ходишь, плывёшь, ныряешь, говоришь с людьми и сам зовёшь волну. Остальные места работают как раньше: сеты, контест на 6 минут, «Легенды» (записанные волны настоящей высоты; форма и скорость игровые), испытания в пещере и на лаве. Старые версии лежат только на компьютере автора.

Прокачка: очки дают уровни (трюки и места: `SKILLS` в `game.js`, `lvl` в `spots.js`), звёзды покупают доски и навыки. «Режим разработчика» открывает всё, галочка в панели «Прокачка». Она видна только с файла, localhost или с адресом `?dev`.

Проверка из консоли: `__game.auto = true` включает автопилот. Движок: three.js r188 (MIT, `vendor/LICENSE`). Модели сделаны в Blender скриптами из `art/`; основа тел (Human Base Meshes), камни и земля (Poly Haven) из бесплатных наборов CC0.
Персонажи, доски, музыка и названия свои, из «Лови волну» ничего не взято.

## Откуда факты и высоты (проверено 24.12.2026)
- Рекорды: [Guinness, хронология](https://www.guinnessworldrecords.com/news/2018/5/a-timeline-of-the-biggest-waves-surfed-as-rodrigo-koxa-sets-new-record-523752), [Guinness, Габейра](https://www.guinnessworldrecords.com/news/2020/9/brazilian-surfer-maya-gabeira-breaks-largest-wave-surfed-record-630505), [список рекордов](https://en.wikipedia.org/wiki/List_of_surfing_records), [Парсонс](https://en.wikipedia.org/wiki/Mike_Parsons_(surfer)), [«Волна тысячелетия»](https://www.surfertoday.com/surfing/what-is-the-millennium-wave)
- Драупнер и Литуя: [волны-убийцы](https://en.wikipedia.org/wiki/Rogue_wave), [Live Science](https://www.livescience.com/tallest-wave-recorded-on-earth)
- История: [Бэнкс, 1769](https://surfresearch.com.au/1769_Banks_Surfing_Tahiti.html), [доски оло](https://en.wikipedia.org/wiki/Olo_board), [Том Блейк](https://en.wikipedia.org/wiki/Tom_Blake_(surfer)), [Агата Кристи](https://museumofbritishsurfing.org.uk/timeline/agatha-christie-began-riding-surfboards-standing-up-at-waikiki), [музей Бишопа](https://www.bishopmuseum.org/surf), [Олимпиада](https://en.wikipedia.org/wiki/Surfing_at_the_Olympics)
- Нагрузка: [GPS и пульс, PubMed](https://pubmed.ncbi.nlm.nih.gov/21986691/)
