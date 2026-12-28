# Decisiones, pendientes y registro

Archivo vivo: lo actualiza `/handoff`. Mantenlo breve; si una entrada deja de ser cierta, corrígela o bórrala.

## Decisiones técnicas del proyecto
| Decisión | Motivo / evidencia |
|---|---|
| Motor WebGL2 PBR propio, sin three.js | control y peso: solo se renderizan dos modelos; `src/engine3d` |
| Degradación progresiva 3D → 2D en tres niveles (`full`/`balanced`/`static`) | primero se reduce resolución y efectos; los modelos pasan a 2D solo si no basta (`context/graphicsQuality.js`) |
| El nivel inicial sale de capacidades reales, no del tipo de dispositivo | render por software, límites de textura, memoria/red (`graphicsCapabilities.js`) |
| Renders 2D generados con el propio motor, mismo aspecto que el canvas | el cambio 2D↔3D no produce saltos (`tools/render-posters.mjs`) |
| GLB optimizados sin Draco/Meshopt | el motor solo entiende glTF 2.0 plano (`tools/optimize-models.mjs`) |
| Escenas del hero en chunks diferidos con un reintento | solo `custom-systems` en el bundle principal (`sceneRegistry.js`) |
| `?ov-quality=full|balanced|static|adaptive` | permite pruebas y soporte deterministas |
| Sección de Servicios con 3D real en el stage propio ampliado (no CSS 3D ni tarjetas proyectadas) | `preserve-3d` produce recortes por BSP en Chrome; el motor ya tenía PBR, GLB y niveles. Se amplió con opciones **opcionales** y se verificó con hashes de renders del hero (idénticos) |
| Alternativa 2D = fotogramas pre-renderizados de la misma escena (`tools/render-helix-frames.mjs`) | conserva composición y profundidad; también es la vista previa mientras el 3D compila |
| Sectores = ciudad 3D procedural recorrida por la cámara + slider (no cuadrícula ni tarjetas sobre la maqueta) | el brief pide una experiencia inmersiva con la información arriba y la maqueta como escenario; los entornos se componen con volúmenes fusionados por capa (sin modelos descargados) |
| La plataforma de Sectores gira por el camino más corto con `cubic-bezier(0.22, 1, 0.36, 1)` y retarget | pedido del usuario: maqueta motorizada, sin rebote; pulsar un distrito vecino no da la vuelta larga |
| Texto sincronizado por temporizadores con la misma duración que la cámara (no por callbacks del 3D) | el contenido funciona igual con el 3D sin cargar, en `static` o con movimiento reducido |
| Sectores: luz direccional con sombras en tiempo real (`lighting: 'architectural'`), fondo grafito `#14161D` y tarjeta sólida `#1A1D24` | la luz plana y el fondo gris lavado apagaban los colores; sin resplandores ni cristal borroso |
| Hero sobre carbón profundo `--ov-ink` con header transparente encima; las escenas usan grafitos fríos en lugar del carbón cálido | el gris cálido con veladuras se veía lavado; el color queda para la escena, el nombre del servicio y el progreso |
| Autoplay del hero: barra y cambio salen del mismo tiempo acumulado; puntero y foco de teclado pausan por separado y el reloj frena en ~90 ms | la barra se congela donde está y continúa desde ahí |
| Escena 03 sin personaje: flujo isométrico con núcleo de bloques de la marca | el brief descarta el robot; la escena ya no descarga modelo |
| El 3D solo existe con la sección cerca de pantalla y se libera a los 6 s | libera GPU/contexto y no compite con los modelos del hero (`useNearViewport`) |
| Un único oyente de scroll por sección (`useHelixController`); `--ov-axis-x` en CSS fija el eje 3D | evita dos sistemas de scroll y deja el diseño responsive en el CSS |
| `scroll-behavior: smooth` global (solo sin `prefers-reduced-motion`) + `scroll-padding-top: var(--ov-header-h)` | los anclajes y `goToStep` se desplazan suavemente y quedan bajo el header sticky; afecta a todo el sitio, es intencional |
| Header sticky nativo + `useIsScrolled`; sin Headroom | Headroom oculta el header al bajar y duplicaría el oyente de scroll |
| Servicios sobre `--ov-ink` plano, con la misma luz con sombras que Sectores pero fija arriba a la izquierda; sin halos aditivos | el fondo gris y cuatro luces planas apagaban los modelos; una sola dirección los une |
| Una sombra entre la hélice y el objeto activo deja los eslabones de detrás a ≈25 %; el aro lima pasa a arco abierto de ≈1,5 px | el modelo se desprende sin encerrarlo |
| El scroll elige servicio y el giro tiene tiempo propio (antes seguía al scroll fotograma a fotograma) | da peso al giro y permite sincronizarlo con el relevo del texto |
| Hélice: un cuarto de vuelta por servicio, cámara que baja un paso | el activo queda siempre al frente y los vecinos a ±90°: cada paso es la misma imagen desplazada |

## Decisiones del entorno de IA (2026-10-30)
- `CLAUDE.md` en la raíz como índice (<80 líneas); detalle en reglas con `paths` (cargan solo al tocar esos archivos) y docs leídos bajo demanda (sin `@import`: los imports se cargan siempre).
- `AGENTS.md` no se crea: no hay otra herramienta de agentes; Claude solo lo lee si no hay `CLAUDE.md`.
- `.claudeignore` no tiene efecto en Claude Code → `Read` deny en `.claude/settings.json`.
- 8 agentes en lugar de 9: *Design System* se fusiona con `ui-ux-designer` (mismo contexto y archivos).
- Skills propias del proyecto; no se copia código de terceros. Descartadas con motivo: `Design` (8 conectores MCP), `Axe Accessibility` (suscripción de pago), plugin `playwright` MCP (duplica `@playwright/test`), `code-review`/`feature-dev` (ya existen `/code-review`, `/simplify`, `/security-review`), `ui-ux-pro-max` (698 archivos/20 MB, scripts Python, impone paletas), `threejs-skills` (el proyecto no usa three.js), `vercel-labs/agent-skills` (sin licencia declarada), `web-quality-skills` y `design-critique` (válidas y con licencia libre, pero se prefirió contenido propio y más breve). Headroom (oculta el header al bajar: contradice un header siempre accesible) y OmniRoute (gateway de proveedores de IA; el proyecto no hace llamadas de IA) no aplican.

## Pendientes
- Secciones destino `#nosotros`, `#contactanos` sin construir.
- `public/models/` publica ~17 MB de modelos fuente (`oculus-quest-3/`, `Mannequin Character/`) que el runtime no usa (lo dice su README): moverlos a `models-source/`.
- `README.md` raíz mínimo (solo comandos).
- Sin GPU real en el entorno de pruebas: el rendimiento del 3D se validó solo comparando niveles (SwiftShader) y comprobando la degradación automática `full → balanced → static`. Conviene medir en un equipo real de gama media y baja.
- **Hallazgos de la primera auditoría (`node e2e/audit.mjs`, build, escritorio, calidad `static`, 2026-10-30; sin corregir por estar fuera de alcance):** sin `meta description`, `canonical`, Open Graph/Twitter, JSON-LD, `robots.txt` ni `sitemap.xml`; LCP ≈ 8,9 s con la bienvenida terminando a ≈ 7,8 s; 39 tareas largas (>50 ms) durante carga y animaciones (WebGL por software, solo comparativo); CLS 0,0002; JS 113 kB, CSS 13 kB transferidos.

## Registro de cambios
- 2026-12-28: servicio 06 sin robot: flujo isométrico de la escena 03 del hero en 3D (≈3.750 triángulos, 426 kB menos de descarga). `ai-character-overlayer.glb`, sus renders y el preset `ai-character` del motor quedan sin uso en el sitio.
- 2026-12-28: rediseño de Servicios (carbón profundo, luz única con sombras, arco fino, columna compacta, controles horizontales, vecinos pulsables, animación propia por servicio) y header al 88 %. Fotogramas 2D regenerados. `cityMotion.js` → `scene3d/travelMotion.js`.
- 2026-12-28: rediseño del hero (carbón profundo, header transparente, CTAs sólidos, barra inferior sin cajas, relevo de texto, escena 03 nueva, microanimaciones de datos y pausa inteligente). `e2e/hero.spec.js`.
- 2026-12-28: rediseño visual de Sectores (luz y sombras, losas que se elevan, pulso, giro por el camino corto, clic en edificios, tarjeta sobria con progreso y enlace al servicio, presentación en una frase). Fotogramas 2D regenerados.
- 2026-11-03: sección de Sectores (ciudad 3D con cámara orbital, slider, `scene3d/` compartido, fotogramas 2D `wide`/`square`, `e2e/sectors.spec.js`). La refactorización de `scene3d/` movió `common.js`→`sceneKit.js`, `textures.js`→`panelTextures.js` y extrajo `useSceneRenderer` de `useHelixRenderer`.
- 2026-10-30: sección de Servicios (hélice 3D, header sticky, calidad compartida, `serviceFocus`, motor ampliado, fotogramas 2D, pruebas `e2e/services.spec.js`). Verificado: lint, 77 pruebas unitarias, build, E2E escritorio/móvil, axe 0 violaciones en la sección, hero idéntico.
- 2026-10-30: creada la configuración de IA (`CLAUDE.md`, `.claude/{rules,docs,skills,agents}`, Playwright, `check:ai`). Sin cambios en `src/`.
