# Registro de dependencias y recursos

Licencias comprobadas en el origen el 30/12/2026 (metadatos de paquete, archivos LICENSE y datos de procedencia).

## Datos cartográficos (`public/assets/map/catarroja.json`)

Overture Maps, versión `2026-12-16.0`, recorte 39,3940–39,4110 N / 0,4160–0,3920 O.

| Capa | Procedencia | Licencia |
|---|---|---|
| Calles, usos del suelo, agua, árboles, muros, mobiliario | OpenStreetMap (4 tramos de TomTom) | ODbL 1.0 |
| Edificios | OpenStreetMap (5.436) e Instituto Geográfico Nacional (1.175) | ODbL 1.0 / CC BY 4.0 |
| Puntos de interés (solo categoría y posición) | Meta, Microsoft, BrightQuery, Uberall, Overture / Foursquare | CDLA Permissive 2.0 / Apache 2.0 |

Obligaciones: mantener la atribución visible (está en la pantalla de título). El JSON derivado es una base de datos
bajo ODbL: si se distribuye el juego, ese archivo debe seguir disponible con la misma licencia.

## Personajes y animaciones (todo CC0 1.0)

| Recurso | Uso | Origen (commit fijado) |
|---|---|---|
| Universal Animation Library (versión gratuita), Quaternius | Esqueleto y animaciones | https://github.com/J-Ponzo/gltf-universal-animation-library @ e24c23c (copia de la distribución de itch.io) |
| Malla base, morfologías, rig y pesos de MakeHuman | Cuerpos | https://github.com/makehumancommunity/mpfb2 @ 894957c (`LICENSE.ASSETS.md`: CC0; su código GPL no se usa) |

La ropa, las variantes de infectado y las animaciones `Zombie_*` las genera `tools/build-characters.mjs`.

## Poly Haven (CC0 1.0)

| Nombre | Tipo | Autores | Identificador |
|---|---|---|---|
| Asphalt 02 | textura | Rob Tuytel | [asphalt_02](https://polyhaven.com/a/asphalt_02) |
| Concrete Pavement | textura | Charlotte Baglioni | [concrete_pavement](https://polyhaven.com/a/concrete_pavement) |
| Brown Mud Leaves 01 | textura | Rob Tuytel | [brown_mud_leaves_01](https://polyhaven.com/a/brown_mud_leaves_01) |
| Sparse Grass | textura | Amal Kumar | [sparse_grass](https://polyhaven.com/a/sparse_grass) |
| Painted Plaster Wall | textura | Amal Kumar | [painted_plaster_wall](https://polyhaven.com/a/painted_plaster_wall) |
| Brick Wall 001 | textura | Rob Tuytel, Dimitrios Savva | [brick_wall_001](https://polyhaven.com/a/brick_wall_001) |
| Cracked Concrete Wall | textura | Dimitrios Savva, Rico Cilliers | [cracked_concrete_wall](https://polyhaven.com/a/cracked_concrete_wall) |
| Clay Roof Tiles 02 | textura | Amal Kumar | [clay_roof_tiles_02](https://polyhaven.com/a/clay_roof_tiles_02) |
| Gravel Concrete 03 | textura | Charlotte Baglioni | [gravel_concrete_03](https://polyhaven.com/a/gravel_concrete_03) |
| Rusty Metal 02 | textura | Rob Tuytel | [rusty_metal_02](https://polyhaven.com/a/rusty_metal_02) |
| Bark Brown 02 | textura | Rob Tuytel | [bark_brown_02](https://polyhaven.com/a/bark_brown_02) |
| Service Pistol | modelo | Mateusz Sadek | [service_pistol](https://polyhaven.com/a/service_pistol) |
| Bolt Action Rifle 7.62 | modelo | Mateusz Sadek | [bolt_action_rifle_7_62](https://polyhaven.com/a/bolt_action_rifle_7_62) |
| Baseball Bat | modelo | Enrique Martín | [baseball_bat](https://polyhaven.com/a/baseball_bat) |
| Machete | modelo | Ulan Cabanilla | [machete](https://polyhaven.com/a/machete) |
| Crowbar 01 | modelo | Alexander Otterbeck | [crowbar_01](https://polyhaven.com/a/crowbar_01) |
| Fish Knife | modelo | Mateusz Sadek | [fish_knife](https://polyhaven.com/a/fish_knife) |
| Hatchet | modelo | James Ray Cock, Ulan Cabanilla | [hatchet](https://polyhaven.com/a/hatchet) |
| Covered Car | modelo | MP | [covered_car](https://polyhaven.com/a/covered_car) |
| Concrete Road Barrier | modelo | Amal Kumar | [concrete_road_barrier](https://polyhaven.com/a/concrete_road_barrier) |
| Barrel_01 | modelo | Jorge Camacho | [Barrel_01](https://polyhaven.com/a/Barrel_01) |
| Barrel 03 | modelo | Serhii Khromov | [barrel_03](https://polyhaven.com/a/barrel_03) |
| Old Tyre | modelo | MP | [old_tyre](https://polyhaven.com/a/old_tyre) |
| Trashbag | modelo | Benny Weimer | [trashbag](https://polyhaven.com/a/trashbag) |
| Cardboard Box 01 | modelo | Rahul Chaudhary | [cardboard_box_01](https://polyhaven.com/a/cardboard_box_01) |
| Wooden Crate 01 | modelo | James Ray Cock | [wooden_crate_01](https://polyhaven.com/a/wooden_crate_01) |
| Old Military Crate | modelo | Jack Mavar | [old_military_crate](https://polyhaven.com/a/old_military_crate) |
| Street Lamp 01 | modelo | Josh Dean | [street_lamp_01](https://polyhaven.com/a/street_lamp_01) |
| Metal Trash Can | modelo | GurJas Studios | [metal_trash_can](https://polyhaven.com/a/metal_trash_can) |
| Painted Wooden Bench | modelo | Kirill Sannikov | [painted_wooden_bench](https://polyhaven.com/a/painted_wooden_bench) |
| Fire Hydrant | modelo | Gonçalo Felício | [fire_hydrant](https://polyhaven.com/a/fire_hydrant) |
| Medical Box | modelo | Ulan Cabanilla | [medical_box](https://polyhaven.com/a/medical_box) |
| Ammo Box | modelo | DanKit | [ammo_box](https://polyhaven.com/a/ammo_box) |
| Propane Tank | modelo | Slinc | [propane_tank](https://polyhaven.com/a/propane_tank) |

Las geometrías se han simplificado y las texturas reducido (`tools/optimize-models.mjs`).

## Creado para este proyecto

Vehículos, edificios, fachadas, vegetación, cráter, escopeta, efectos e interfaz (código). Todo el audio se sintetiza
en tiempo real con WebAudio: no hay archivos de sonido.

## Software

| Paquete | Versión | Licencia | Uso |
|---|---|---|---|
| three | 0.188.0 | MIT | Render (se distribuye con el juego) |
| vite | 8.4.6 | MIT | Compilación |
| typescript | 7.1.2 | Apache 2.0 | Tipos |
| vitest | 5.1.2 | MIT | Pruebas |
| @types/three | 0.188.0 | MIT | Tipos |
| @gltf-transform/* | 4.5.1 | MIT | Proceso de modelos |
| meshoptimizer | 1.3.0 | MIT | Simplificación |
| sharp | 0.35.6 | Apache 2.0 | Texturas |

Tipografías Oswald y Barlow (SIL Open Font License), servidas por Google Fonts.
