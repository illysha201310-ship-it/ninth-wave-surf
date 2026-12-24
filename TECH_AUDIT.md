# Технический разбор и выбор движка (24.12.2026)

**Решение: остаёмся на Three.js, модели делаем в Blender.** Условие владельца: игра открывается по ссылке в браузере, Unreal не обязателен.

## Что мешало картинке
Не движок, а то, что всё было слеплено кодом: герои-манекены, гранёные скалы, одинаковые предметы. Поэтому поменяли производство моделей, а не технологию.

## Сравнение
| Вариант | Плюс | Почему нет |
|---|---|---|
| Three.js + Blender | уже есть вода, волна, трюки; открывается по ссылке | выбран |
| Godot | сцена собрана и измерена у нас; в настольном режиме 6,4–12,5 мс на видеокарте | в браузере доступен только простой режим (WebGL 2), картинка вышла хуже; воду и езду писать заново |
| Babylon 8 | похожие возможности | переезд без выигрыша в картинке |
| Unreal | лучшая картинка на компьютере | в браузер не собирается, требует мощной машины и много места |

## Конвейер
`art/*.py` (Blender 5.2 LTS, без интерфейса) → GLB → `art/pack.mjs` (gltfpack) → `dist/a/*.js`. Игра читает их и по ссылке, и двойным кликом с диска.
Основа тел: Human Base Meshes (CC0). Камни и земля: Poly Haven (CC0). Остальное своё.

## Источники
- [Требования Unreal](https://dev.epicgames.com/documentation/en-us/unreal-engine/hardware-and-software-specifications-for-unreal-engine)
- [Godot: режимы рисования](https://docs.godotengine.org/en/stable/tutorials/rendering/renderers.html), [Godot: сборка для браузера](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html)
- [Three.js: WebGPU](https://threejs.org/manual/#en/webgpurenderer)
- [Poly Haven: лицензия](https://polyhaven.com/license)
