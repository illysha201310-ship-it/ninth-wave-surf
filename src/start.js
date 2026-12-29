// Запуск: сначала герой и главный экран, модели мира подгружаются следом, пока игрок уже смотрит меню.
import { model } from './assets.js';
let id = 'lio'; try { id = JSON.parse(localStorage.getItem('devyaty-val-2') || '{}').rider || id; } catch { /* первый запуск */ }
for (const k of ['rock_moss_set_01', 'palm']) model(k).catch(() => {}); void id;
import('./main.js').then((m) => m.main()).catch((e) => { console.error(e); const box = document.querySelector('#load'); box.hidden = false; box.textContent = 'Не загрузились модели. Папка «a» должна лежать рядом с игрой. Обнови страницу.'; });
