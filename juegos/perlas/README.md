# Un Billón de Perlas (3D, primera persona)

HTML, CSS y JavaScript (módulos) con Three.js incluido en `vendor/`. Sin compilación.

## Subirlo a tu web
Sube la carpeta entera y enlaza `index.html`. Tiene que servirse por http/https:
abrir el archivo con doble clic (file://) no funciona.
Para probarlo en tu ordenador: `python3 -m http.server` dentro de la carpeta.
Si lo metes en un <iframe>, añade `allow="pointer-lock; autoplay; fullscreen"`.

## Ajustes
Precios, herramientas, zonas y meta: `js/logic.js`. La partida se guarda en localStorage (`perlas3d-v1`).

## Créditos
- Motor: Three.js (MIT, `vendor/three/LICENSE`).
- Peces: "Animated Fish Pack" de Quaternius (CC0).
- Manos: WebXR Input Profiles (MIT).
- Cubo, cesta, cofre, rocas, concha y arena: Poly Haven (CC0).
- Iconos: Fluent Emoji de Microsoft (MIT, `assets/icons/`).
- Tipografía Fredoka (OFL). El resto (ostras, corales, máquinas, sonidos) es código propio.
