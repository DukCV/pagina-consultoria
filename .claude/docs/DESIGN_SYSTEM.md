# Sistema de diseño

Fuentes de verdad: `src/constants/brandTheme.js` (`OVERLAYER_PALETTE`), variables `--ov-*` en `src/index.css`, `scenes/maintenance/sceneColors.js` (tonos derivados).

## Color
| Token | Hex | Uso |
|---|---|---|
| `--ov-charcoal` | `#484041` | superficies oscuras, texto principal, alto contraste |
| `--ov-emerald` | `#419D78` | acentos elegantes, innovación, interacción, conexiones |
| `--ov-indigo` | `#434371` | profundidad, degradados, variaciones tecnológicas |
| `--ov-lime` | `#B5F44A` | acentos estratégicos e indicadores puntuales (activo, foco, CTA principal) |
| `--ov-light-gray` | `#DADDD8` | texto y trazos sobre carbón; fondo de la bienvenida |
| `--ov-ink` | `#0E1015` | carbón profundo: lienzo de la página, el hero, Servicios y el header |
| `--ov-ink-line` | `rgba(255,255,255,.08)` | filetes de 1 px sobre el carbón |

Derivados ya en uso: grafitos `#2A2E3A/#1D2029/#151821/#050608` (volúmenes y sombras de las escenas), violeta claro `#7478C2` (luz ambiental, rutas y anillo del logotipo claro), caras de cubos `indigoLeft/Right`, `emeraldLeft/Right`, `limeLeft/Right`, `charcoalLeft/Right` (`sceneColors.js`). Los colores se escriben como hex en clases Tailwind (`bg-[#419D78]`) o `var(--ov-*)` en CSS. Selección de texto: fondo lima, texto carbón.

## Tipografía
Outfit 300/400/500/600 (Google Fonts, `display=swap`) en todo el sitio, con fallback `system-ui`. Titulares del hero en mayúsculas, tracking negativo, `leading` ajustado; cuerpo en gris claro sobre carbón. Mantén líneas < 80 caracteres.

## Layout
Contenedor del header `max-w-[1440px]`, paddings `px-5 / sm:px-8 / lg:px-12 / xl:px-16`. Header de 76/82/86 px (`--ov-header-h`, filete inferior de 1 px incluido). El hero ocupa `100svh` y se extiende por debajo del header (`.ov-hero` con margen negativo, `.ov-hero-stage` con relleno superior). Breakpoints Tailwind por defecto (`sm 640`, `md 768`, `lg 1024`, `xl 1280`).

## Componentes de interfaz
- **CTA** (`ov-cta`): esquinas de 8 px. `--primary` lima sólido con texto `--ov-ink`; `--ghost` transparente con borde fino que se rellena apenas al pasar el cursor. La flecha (`ov-cta__arrow`) avanza 4 px. Sin halos, brillos ni rombos.
- **Header**: logotipo + 3 enlaces + CTA «Contáctanos»; transparente sobre el hero y carbón al 88 % con `blur(12px)` (solo en `full`; opaco en el resto) al desplazarse; indicador activo con filete lima; menú móvil con foco gestionado.
- **Selector de especialidades**: franja sin cajas (`HeroServiceTabs`): número y nombre, activo en blanco y línea lima de 2 px que escribe el reloj del autoplay.
- **Relevo de texto** (`ov-swap`, `ov-swap__in/out`): intercambio vertical tras máscara, 450 ms (`--ov-swap-time`; 800 ms en Servicios, a la par del giro de la hélice).
- **Controles de recorrido**: un solo eje. Flechas `< >` cuadradas de 44 px con borde fino, puntos (activo: píldora lima sin brillo) y contador `01 / 06` en cifras tabulares.

## Profundidad y movimiento
Planos del hero (`ov-plane-horizon|back|mid-base|mid|front-mid|front`, z = −85, −34, 10, 28, 54, 78 px) bajo `ov-hero-perspective` (perspective 1320 px) y `ov-scene-gimbal`; paralaje por `--ov-rx/--ov-ry`. Animaciones: `ov-anim-float(-alt)`, `ov-anim-flow(-fast)`, `ov-anim-pulse`, engranajes `ov-anim-gear-*`, impulsos de datos `ov-anim-travel` (con `pathLength="100"`), nodos `ov-anim-node`, LED `ov-anim-led`, entrada única de datos `ov-chart-line/area/dot` y `ov-bar-update`, entrada/salida de escena `ov-scene-enter|exit-next|prev`.

## Niveles de calidad (`data-ov-quality` en `.ov-hero`)
| Nivel | Efectos | 3D |
|---|---|---|
| `full` | todo: `backdrop-blur`, `drop-shadow`, animaciones SVG, capas 3D | WebGL a DPR ≤ 2 (1,5 táctil) |
| `balanced` | sin `backdrop-blur`/`drop-shadow` y sin animaciones SVG continuas (`ov-anim-flow`, `travel`, `node`, `led`, `pulse`, `gear`) | WebGL DPR 1 al 75 % |
| `static` | además sin `preserve-3d`, perspectiva ni transformaciones de planos; fundidos simples entre escenas | renders 2D |
| `data-ov-quality-reason='reduced-motion'` | `animation: none` en todo el hero | — |

## Reglas de uso
Paleta con criterio (no todo en esmeralda/lima); lima solo para lo que está activo o es prioritario; profundidad con sombras y escalas coherentes; todo efecto nuevo declara su variante `balanced`/`static`; contenido nuevo reutiliza `ov-cta` y los tonos derivados antes de inventar otros.
