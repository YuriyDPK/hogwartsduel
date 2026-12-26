# Графика

Модели и портреты получены из девяти персонажей Meshy с соответствующими текстурами. Для Снейпа использован вариант remesh quad, а для Сириуса Блэка — отдельная модель `Meshy_AI_A_tall_lean_British_wizard_with_shoulder_20261224_texture_remesh_quad_fbx.zip`. Портреты отрисованы в Three.js из тех же моделей, что и в бою. Для трёх файлов окружения использован встроенный ImageGen. Финальные запросы к нему приведены ниже.

## [Двор на экране выбора](../public/art/court.webp)

Create a very wide, 16:9 cinematic photorealistic environment-only background plate for a premium fantasy game character-selection screen, 2560x1440. No user interface, no lettering or symbols, no people, no creatures, no characters. Looking across an empty, open-air, rain-slick medieval Gothic castle courtyard at magical blue hour, late at night, from human eye level. Haunting, beautiful, rich navy blue and luminous moonlit silver blue palette, thick rolling volumetric wisps of mist lit by moonlight drifting around parapets, many pinpoints of warm orange candlelight. A giant ancient British wizarding academy castle on a crag, vertical clusters of varied, imposing steep conical roofs, Gothic spires, turrets with many tiny amber lit windows towering into moonlit clouds specifically in the RIGHTMOST QUARTER of the composition. At 77 percent across and 22 percent down in the sky a radiant bright ivory full moon with a luminous blue halo and thin clouds. Center is spacious open moody blue cloudy sky above far misty mountain silhouettes. Leftmost 38% of the frame is very dark inky navy negative space in shadow created by the near silhouette of a massive ornate Gothic pointed arch and cloister receding away towards center, faint details. Bottom quarter of the image shows worn large old irregular reflective cobblestone paving, catching warm orange reflections in puddles. A low stone balustrade crosses the image at 71% height. Small blazing iron braziers casting amber sparks and cozy golden glow on worn carved stone posts at far right and at 38% from left. Dramatic depth, atmospheric aerial perspective, tactile and realistic, very polished cinematic, intricate fantasy world-building, physically based AAA environment art. The center must stay empty for me to insert a 3D character later. Full bleed landscape. No text.

## [Каменная кладка](../public/art/stone.webp)

A seamless square tiling PBR game texture (albedo only), orthographic camera perfectly straight down. A repeating 4 meter by 4 meter patch of antique weathered large rectangular medieval castle stone floor flagstones with staggered joints. About 7 or 8 stone blocks per row, subtle bevels, textured in natural stone and pitted, thin dark cracks, worn chipped edges, dark gaps and occasional small tufts of moss. Neutral cool medium gray color variations, damp granite surface. Ultra photorealistic. Perfectly flat, even, diffuse lighting, subtle ambient occlusion in cracks. Seamlessly tileable on all 4 edges, texture fills image. No rug, no text, no decorations, no harsh shadows, no highlights, no border.

## [Панорама арены](../public/art/sky.webp)

A very wide 3:1 rectangular seamless 360-degree equirectangular cylindrical environment panorama texture, 3072 x 1024 px, wrap around horizontally. A magnificent night sky over an ancient British wizarding academy castle high in the Scottish highlands seen from an open-air mountain terrace, with the distant view ONLY. Skybox for immersive 3D game, 360 degree view in a continuous strip, level horizon at y=69% from top across the whole image. Brilliant moonlit inky deep blue sky with stars and torn wisps of cloud, a single white full moon in the top left third. Pewter blue moonlight washes the picturesque distant landscape. An intricately detailed medieval Gothic fantasy castle of many steep conical roofs, soaring spires, towers and warm amber lit windows rises above the rugged misty mountain ridge on the right, and some on the left, broken by a distant mist-filled valley in the center. Expansive and epic, luminous photorealistic AAA rendering. Rolling fog at the bottom quarter seamlessly fading into blue black. Absolutely NO foreground, no people, no flame, no ground, no nearby architecture, no floor, no borders, no interface, no lettering.

## Новая территория и замок

[Обзор замка](screens/quad.jpg) · [С воздуха](screens/flight.jpg) · [Мост](screens/bridge.jpg) · [Большой зал](screens/hall.jpg)

Архитектура собрана для этой игры в [Three.js](../src/castle.js). Расположение зданий восстановлено по ориентирам на присланном перспективном изображении. Конфигурация закрытых участков и высоты приблизительны. [Генплан](../shared/campus.js) задаёт два направления застройки, контуры, размеры и повороты зданий. Те же координаты используют отрисовка и столкновения. На территории 136 деревьев и 82 камня. [Мётлы](../src/broom.js) собраны из изогнутой рукояти, прутьев, колец и подножек, с разной отделкой для каждого героя. Башни, стрельчатые арки, контрфорсы, крыши, галерея, узоры витражей и часов сделаны программно. Центральные ворота ведут в Большой зал. Боковые двери и башни служат декорациями.

Исходные модели и материалы [Poly Haven](https://polyhaven.com/license) распространяются по CC0.

- [Пихты](https://polyhaven.com/a/fir_tree_01), [папоротники](https://polyhaven.com/a/fern_02), [валуны со мхом](https://polyhaven.com/a/rock_moss_set_01) и [лесная почва](https://polyhaven.com/a/forest_floor).
- [Готическая скульптура](https://polyhaven.com/a/gothic_statue), [замковые ворота](https://polyhaven.com/a/large_castle_door), [кирпич](https://polyhaven.com/a/castle_brick_01), [каменные блоки](https://polyhaven.com/a/medieval_blocks_05) и [сланец](https://polyhaven.com/a/roof_slates_02).

В [сцене](../src/grounds.js) используются упрощённые сетки трёх видов пихт. На ближнем плане стволы и ветки объёмные. Хвоя распределена по четырём пересекающимся плоскостям. Геометрия повторно используется через InstancedMesh. Для удалённых деревьев геометрия ствола упрощена ещё сильнее. При загрузке игры скачивается готовый комплект в public/scenery.

Для повторной сборки ресурсов нужны Node.js с установленными dev-зависимостями, Python 3 и curl. Исходная геометрия пихт занимает более 450 МБ. Для обычной игры эти команды не нужны.

```sh
python3 scripts/haven.py /tmp/duel-nature fir_tree_01 castle_brick_01 medieval_blocks_05 roof_slates_02 forest_floor rock_moss_set_01 fern_02 gothic_statue large_castle_door
node scripts/scenery.mjs /tmp/duel-nature
npm run build
```
