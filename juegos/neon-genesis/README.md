# NEON GENESIS — Vertical Slice (v0.1)

Juego de acción y exploración 3D de estética anime/ciberpunk, jugable en el navegador.
Dos protagonistas (Kai y Akira) con cambio instantáneo, 6 armas, 5 tipos de enemigo, un jefe de 3 fases,
quest, tienda, árbol de habilidades, mapa, guardado y audio procedural. Los protagonistas usan **modelos anime VRM profesionales** (rig humanoide, MToon cel-shading, spring bones), los robots enemigos un GLB CC0 animado, y el escenario/arma/audio se generan por código (texturas pintadas por canvas, WebAudio). Licencias y créditos en `ASSET_CREDITS.md`.

## Ejecutar

Requiere un navegador con WebGL2 (Chrome/Edge/Firefox). No hay paso de compilación; sirve la carpeta de forma estática:

```bash
cd neon-genesis
python3 -m http.server 8123
```

Abre `http://localhost:8123/` y pulsa **Nueva partida**. (No abrir `index.html` con `file://`: los módulos ES lo bloquean.)

## Decisión de motor

Se pidió Godot/Unity "o equivalente". En este entorno no hay editor de ninguno y no se puede ejecutar ni capturar,
así que no habría sido posible verificar nada. Se eligió **Three.js r0.188 (MIT)**, incluido en `vendor/three`, porque permite ejecutar
y probar el juego de verdad con Chromium/Playwright. Arquitectura modular en ES modules, sin bundler.

## Controles

| Acción | Teclado/ratón | Mando |
|---|---|---|
| Mover / cámara | WASD / ratón (o flechas) | Sticks |
| Saltar (doble salto) | Espacio | A |
| Dash | Shift | B |
| Deslizar | Ctrl / C | — |
| Disparar / bloquear (parry <0.26 s) | Clic izq. / clic der. | RT / LT |
| Melee | V | X |
| Habilidades Q / F / R / G, ultimate | Q F R G, X | Y y botones/gatillos |
| Cambiar personaje | Tab | LB |
| Armas | 1–6 / rueda | RB / cruceta |
| Interactuar | E | — |
| Botiquín / célula de energía | H / N | — |
| Inventario / Mejoras / Misiones / Mapa | I / U / J / M | — |
| Pausa | Esc / P | — |

Los menús se manejan con ratón/teclado (no hay navegación con mando todavía).
Si el navegador deniega el bloqueo de puntero, la cámara funciona en modo libre.

## Estado verificado (Chromium headless, WebGL por software)

Comprobado con los scripts de `tests/` (arrancar con el servidor en el puerto 8123):

- Carga sin errores de consola; pantalla de título, intro, presentación de personaje y HUD.
- Movimiento: andar, salto, doble salto, dash. Cambio Kai↔Akira, selección de las 6 armas, teclas de habilidades.
- Enemigos: los 5 tipos se activan, atacan al jugador y mueren; XP, nivel y misión de patrullas se actualizan.
- Jefe WARDEN KRONOS-7: activación, transiciones a fase 2 y 3, muerte, pantalla de victoria.
- Pantallas de inventario, mejoras, misiones, mapa y pausa abren y cierran; guardado en localStorage.

**No verificado todavía (ver `TODO.md`)**: escalada y plataformas móviles recorridas a mano, hackeo/terminales/puerta,
ultimates de principio a fin con enemigos, carga de partida, rendimiento en GPU real, mando físico, uso real a 60 fps.

## Estructura

```
index.html  style.css  src/main.js
src/core/     Game, Input, Settings, SaveSystem, EventBus
src/render/   Renderer (bloom + post), Toon (cel shading + contornos), Textures (texturas pintadas), Particles, Fx
assets/models/ kai_seedsan.vrm, akira_twist.vrm, RobotExpressive.glb
vendor/       three, three-vrm
src/world/    Physics (AABB), CityKit, NeoTokyo (nivel), LevelManager, Sky
src/player/   VrmCharacter (carga VRM y retargeting), PlayerController, CharacterSwitcher, CameraController, SkillSystem, Party, CharacterData, CharacterModel
src/combat/   CombatSystem, WeaponSystem, WeaponData, WeaponModels, Projectiles
src/enemies/  Enemy, EnemyTypes, EnemyModels, BossController, EnemyManager
src/systems/  Inventory, Quest, Dialogue, Cinematics
src/ui/       UIManager (HUD y pantallas), MapRenderer
src/audio/    AudioManager (música y SFX procedurales, audio espacial)
tests/        Scripts Playwright (smoke, mech, kill)
docs/         DESIGN.md
```

Pruebas: `node tests/smoke.cjs` (requiere `playwright` disponible globalmente y el servidor activo).

## Modelos y mapa profesionales (actualización)
Jefe (RobotExpressive ampliado con armadura/núcleo/cañones procedurales), dron (Kenney) y bestia (zorro Khronos, CC-BY 4.0) usan modelos reales con toon-shading. El suelo usa asfalto PBR de Poly Haven y las calles se decoran con props CC0 (`src/world/Dressing.js`, `src/render/Assets.js`). Ver ASSET_CREDITS.md.

## Modo Historia, mundos y enemigos (actualización)
- **5 capítulos / 5 mundos encadenados por portales**: Neo Tokyo → Distrito Industrial Hephaestus → Jardines Cuánticos → Ciudad Orbital Zenith → Núcleo Kurogane. Cada mundo (salvo Neo Tokyo, hecho a mano) se genera por recetas de celdas (`plaza`, `fight`, `hazard`, `gap`, `tower`, `arena`) con tema propio (cielo, niebla, texturas, decorado, peligros: chorros de fundición/barras láser).
- **Objetivo por mundo**: recuperar 3 relés de energía (torres de plataformas), abrir la compuerta en la terminal y derrotar al jefe; aparece un portal al siguiente mundo.
- **Jefes** (4 nuevos, con fases y patrones propios; ver `BOSS_VARIANTS`): Forjador Omega-3, Arboris-9, Árbitro Orbital Zenith y G.E.N.E.S.I.S. (final).
- **Enemigos (10 tipos)**: Dron, Robot Guardián, Soldado, Asesino, Bestia + **Francotirador láser**, **Dron kamikaze**, **Centinela de escudo** (escudo frontal), **Torreta** y **Tejedor de enjambres** (invoca kamikazes).
- **Arena de Simulación**: supervivencia por oleadas con jefe cada 5 oleadas (mejor marca guardada).
- **Viaje entre mundos** desde el menú de pausa (mundos desbloqueados). El guardado incluye el progreso de cada mundo (`story`).
- Pruebas: `tests/zones.cjs` (recorre mundos), `tests/story.cjs` (cadena completa de jefes/portales, enemigos, arena), `tests/saveload.cjs`.
- Para **añadir un mundo** basta una entrada en `src/world/Zones.js` (tema, receta, pool de enemigos, jefe, guion) y, si es de historia, una misión en `QuestSystem.js`.

- **Historia**: prólogo en tarjetas al iniciar una partida nueva (ESPACIO avanza, ESC salta) y pantalla «Capítulos de la historia» en el título con la sinopsis y el progreso de cada capítulo (`src/systems/StoryText.js`).
- **Dron** rediseñado (procedural): casco aerodinámico, 4 rotores carenados, cañones gemelos y ojo-lente.

## Puntería, poses y cinemáticas (actualización)
- **IK de puntería** (`src/player/VrmCharacter.js`, `applyAimIK`): al disparar, los brazos del VRM se resuelven con IK analítico de dos huesos para que el cañón apunte exactamente al punto del retículo (error medido 0,8–3,9° según arma). El arma se sujeta con ambas manos (punto `grip2` de cada modelo en `WeaponModels.js`). Hay tres posturas: apuntar, *ready* (arma baja al frente) y espada en guardia; los tajos de la katana usan un arco IK propio por golpe del combo.
- **Ataque cuerpo a cuerpo**: el personaje se orienta al instante hacia el objetivo antes del tajo.
- **Cinemáticas nuevas** (`src/systems/Cinematics.js`): vuelo de reconocimiento al entrar por primera vez en cada mundo, presentación del jefe (órbita + rugido), muerte del jefe en cámara lenta con fogonazo, y final con órbita y fuegos de neón + epílogo. Se pueden saltar con E / Espacio / Enter.
- **Diálogo contextual** (`src/systems/Banter.js`, textos en `StoryText.js`): avisos por radio al ver un tipo de enemigo por primera vez, al recoger relés, abrir la compuerta, fases del jefe, vida baja, cambio de personaje, combos y oleadas de la arena, además de charla ambiental por mundo. Las líneas se muestran sin pausar el juego y avanzan solas.
- Tests: `tests/pose.cjs`, `tests/slash.cjs`, `tests/cine.cjs`.
- Pendiente de verificar a mano: la sensación de las poses en movimiento y con mando; las pruebas son capturas con renderizado por software.
