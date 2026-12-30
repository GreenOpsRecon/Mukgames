# Emberhold — La última fortaleza de la Brasa

Juego de defensa 2D (arco + magia) hecho con Phaser 3 y Vite.

## Ejecutar

```bash
npm install
npm run dev      # desarrollo
npm run build    # genera dist/index.html (un solo archivo)
```

## Incrustarlo en tu web

Sube `dist/index.html` (por ejemplo como `/juegos/emberhold/index.html`) y añade:

```html
<iframe src="/juegos/emberhold/index.html" title="Emberhold"
        allow="autoplay; fullscreen" allowfullscreen
        style="width:100%;max-width:1280px;aspect-ratio:16/9;border:0"></iframe>
```

- El botón **MORE GAMES** abre `MORE_GAMES_URL` (en `src/config.js`, por defecto `/`)
  y envía `postMessage({type:'emberhold:more-games'})` a la página contenedora.
- El progreso se guarda en `localStorage` del dominio donde se aloje.

## Controles

| Acción | Ordenador | Táctil |
|---|---|---|
| Apuntar y disparar | ratón / mantener clic o Espacio | tocar y arrastrar, o botón de arco |
| Fuego, hielo, rayo | Q W E (o 1 2 3) | botón y luego tocar el objetivo |
| Habilidades equipadas | 4 5 6 | botones |
| Cambiar flecha | R | botón |
| Pausa | P / Esc | botón |

## Publicación en mukgames.com

`npm run build` y copiar `dist/index.html` a `juegos/emberhold/index.html`.

## Gráficos

En móviles los sprites se cargan reducidos y con menos partículas. Para probar un modo a mano,
añade `?calidad=baja` o `?calidad=alta` a la dirección.

Los sprites y escenarios son imágenes prerenderizadas en `src/assets/`. Se generan con:

```bash
node tools/render/render.cjs chars   # personajes y enemigos (walk, atk, die)
node tools/render/render.cjs env     # escenarios, fortaleza, arco y defensas
```

Solo hace falta para cambiarlos (no para compilar el juego). Requiere Playwright con Chromium
(`npm i --no-save playwright` y `npx playwright install chromium`) y estos repositorios de
`github.com/KayKit-Game-Assets`, clonados con el nombre en minúsculas en `../kaykit-game-assets/`
(o en la carpeta que indique `KAYKIT_DIR`):

- `kaykit-character-pack-skeletons-1.0`
- `kaykit-character-pack-adventures-1.0`
- `kaykit-medieval-hexagon-pack-1.0`
- `kaykit-halloween-bits-1.0`

## Estructura

- `src/data/` enemigos, mejoras, fases, logros (ajusta aquí el equilibrio)
- `src/systems/` guardado, estadísticas, audio
- `src/entities/` enemigos, magia, partículas
- `src/scenes/` carga, menú, mejoras, combate, pausa/resultado
- `src/art/` carga de sprites; partículas e iconos dibujados por código
- `src/ui/skin.js` texturas de paneles, botones y marcos
- `tools/render/` generador 3D de sprites y escenarios
- `src/ui/` botones, paneles y HUD

## Licencias

Modelos base 3D: **KayKit** de Kay Lousberg (www.kaylousberg.com), licencia **CC0**.
Los recolores, añadidos, bestias, dragón, fortaleza y escenarios se modelan en `tools/render/`.
La música y los efectos se sintetizan por código.

| Dependencia | Licencia |
|---|---|
| Phaser | MIT |
| Fuentes Cinzel y Cinzel Decorative (@fontsource) | SIL Open Font License 1.1 |
| Vite, vite-plugin-singlefile, three.js (solo desarrollo) | MIT |
