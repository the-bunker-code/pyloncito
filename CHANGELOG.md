# Changelog

Todas las fechas usan ISO 8601. El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).

## [No publicado]

### Agregado

- Xilófono en beta (`/juegos/xilofono/`): teclado de 2 octavas con sostenidos solo si la canción los usa, partitura que avanza sola, modos Escuchar y Guía, carga de canciones por URL o JSON, enlaces `#s=` para compartir y 4 canciones de ejemplo en `public/canciones/`.
- Mira y Dime se puede jugar tecleando: cada letra del teclado físico arma la respuesta en los 4 modos, espacio cierra cada palabra en las frases, Enter marca “Lo dijo” y la flecha derecha hace “Seguir” (cada botón dibuja su tecla). Mayúsculas y acentos no cuentan; la `ñ` sí.
- Miradas migrado a Pyloncito en beta: 3 niveles, 1–3 adultos, sesión de 5 minutos y progreso local.
- Componentes compartidos `StarPill`, `SessionClock` y `ConfirmDialog`, con estilos comunes de juego en `game-ui.css`.
- Espera de mirada ajustable (3–30 s) desde ajustes y con `−`/`+` durante la ronda.
- Ilustraciones Fluent Emoji de Microsoft para las tarjetas y los avatares de Miradas.
- Aro circular de espera que se detiene en cero y espera el toque del niño para elegir quién lo miró.

- CSP en dos capas (meta de Astro + `_headers`) y pruebas E2E de violaciones.
- Precarga del dibujo de la ronda siguiente.
- Candado de 50 ms contra ráfagas de toques.
- Nombres accesibles por casilla (“Casilla N, vacía” / “Casilla N, unidad”).
- Cobertura ampliada a `src/games/**` con umbrales.
- Proyecto E2E `celular-horizontal-844x390`.
- Job `check-full` para PR a `main` con Lighthouse móvil.

### Cambiado

- Miradas y Mira y Dime comparten ajustes, iconos y primitivas de juego.
- El conteo de Miradas es regresivo: «tres… dos… uno…» antes de la espera.

- La consigna de palabra ahora dice “Armemos la palabra gato.”.
- La voz prioriza `es-PE` → `es-419` → `es-*`, locales primero.
- “Repetir la consigna” mide 64 px de alto.
- Los ajustes de Mira y Dime se abren con un clic en el engranaje.
- La flecha de la barra de ronda vuelve al inicio del juego.
- `round_said` se eliminó; `said_count` queda agregado en `session_complete`.

### Corregido

- Los nombres de Miradas se limpian por grafemas y se descartan caracteres de control, bidi y
  ancho cero antes de guardarlos o leerlos en voz alta.
- Los textos de Miradas son neutros en género y las emociones ya no imponen concordancia
  masculina.
- Las etiquetas accesibles del final y del reloj incluyen el valor que anuncian.
- El progreso de Miradas formatea segundos y calcula barras en `rules.ts`, con pruebas.
- `/miradas/*` tiene regla de caché en `_headers`.
- `/privacidad/` detalla qué guarda Miradas y cuándo un nombre puede salir por una voz de red.
- Lectura de `localStorage` rechaza `__proto__`, `constructor` y prototipos no planos.
- Los textos de consigna y resultado salieron de `rules.ts`.
- `/cookies/` ya no describe cookies de Hotjar inexistentes.
- `/privacidad/` explica el dato agregado de “Lo dijo” y lo que no se envía.

## [0.1.0] - 2026-10-28

- Base de Pyloncito con Astro 7, Vue 3.5, TypeScript 6 y Tailwind 4.
- Hub, layout, sistema visual, consentimiento y Mira y Dime en beta.
