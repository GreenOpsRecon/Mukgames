# Void Survivors

Supervivencia en arenas por oleadas. Phaser 3 + TypeScript + Vite.
El juego publicado es la carpeta compilada `juegos/void-survivors/`.

```bash
npm install
npm run dev     # desarrollo
npm run build   # comprueba tipos y compila en ../../juegos/void-survivors
```

Después de cambiar el código hay que compilar y subir también la carpeta compilada.

## Controles
WASD o flechas: moverse · Espacio: habilidad · Esc / P: pausa · Táctil: arrastrar para moverse y botón de habilidad.
Las armas atacan solas.

## Estructura
| Carpeta | Contenido |
|---|---|
| `src/data` | armas, objetos, mejoras, personajes, enemigos, biomas, logros (para equilibrar o añadir contenido) |
| `src/art` | sprites, iconos y escenarios, dibujados por código |
| `src/core` | guardado, audio sintetizado, controles |
| `src/game` | escena de combate, IA y jefes, armas, efectos, reglas de partida |
| `src/ui` | menús, HUD, tienda y pantallas |

Con `?debug` en la URL queda `window.__vs` para pruebas.

## Licencias
- Gráficos, efectos de sonido y música: creados para este juego, sin recursos de terceros.
- Phaser 3: MIT.
- Fuentes Lilita One y Nunito (vía Fontsource): SIL Open Font License 1.1.
