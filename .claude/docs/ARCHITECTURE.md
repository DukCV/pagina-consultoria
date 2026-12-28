# Arquitectura

## Capas
`constants/` (datos) → `engine3d/` (lógica pura y WebGL) → `hooks/` (estado y efectos) → `components/` (presentación). Los estilos de marca y de calidad viven en `src/index.css`.

## Arranque (`App.jsx`)
`useWelcomeToHeaderTransition({splashLogoAnchorRef, headerLogoRef, prefersReducedMotion})` devuelve `phase`, `exitState`, `isHeaderLogoVisible`, `isHeaderRevealed`, `isHeaderInteractive`, `handleWelcomeSettled`. `OverlayerSplash` se desmonta cuando `phase === 'complete'`. Tiempos en `TRANSITION_TIMINGS` (`brandTheme.js`). Con movimiento reducido la secuencia se acorta.

## Hero (`components/hero/`)
- `HeroBanner`: crea el contexto de calidad (`useGraphicsGovernor` → `GraphicsQualityContext.Provider`), marca su `<section class="ov-hero">` con `data-ov-quality` y `data-ov-quality-reason`, gestiona el teclado, el selector de especialidades (`role="group"`) y monta los CTAs (`HeroServiceActions`).
- `useHeroSlider`: índice activo, dirección de la transición, autoplay pausable y barra de progreso sin renders por fotograma.
- `useSpatialParallax`: escribe `--ov-rx/--ov-ry/--ov-spot-x/--ov-spot-y` en el contenedor (puntero, swipe, giroscopio opcional).
- `HeroSceneViewport`: `SCENE_REGISTRY[sceneKey]` con `SceneErrorBoundary` + `Suspense`, animaciones de entrada/salida (`ov-scene-enter-*`/`exit-*`) y `SceneActivityContext` (`isActive`) para pausar la escena que sale.
- `sceneRegistry.js`: 6 escenas por `sceneKey`; solo `custom-systems` va en el bundle principal; el resto con `lazy` + un reintento (`RETRY_DELAY_MS`). `models` lista los GLB de cada escena.
- `useScenePreloader`: tras una espera, anticipa en reposo (`requestIdleCallback`) las escenas y modelos siguientes si `settings.models3d` y la red es rápida.
- Escenas (`scenes/*Scene.jsx`): composiciones CSS/SVG por planos (`ov-plane-*`); `ImmersiveXrScene` y `AiAutomationScene` montan `Model3DShowcase`. `scenes/maintenance/` contiene las piezas isométricas de la escena 06 (`IsoCube`, `ExplodedPlatform`, `GlassSlab`…, colores en `sceneColors.js`).

## Motor 3D (`engine3d/` + `useWebglModelStage`)
- `glbLoader`: descarga y decodifica glTF 2.0 plano (sin Draco/Meshopt), caché en memoria, prioridad `high|low`, memoriza fallos 45 s (`hasRecentGlbFailure`), `clearGlbCache`.
- `webglPbrStage.createWebGLPbrStage`: shaders PBR, skinning (hasta 32 articulaciones), render bajo demanda. `math3d`: matrices y cuaterniones.
- `useWebglModelStage`: ciclo de vida del canvas; limita a ≈69 fps, DPR según `settings` del nivel, pausa por `isPaused`, `visibilitychange` y `IntersectionObserver`; ante fallo llama `onFailure` (→ 2D).
- `Model3DShowcase`: estados `data-render-mode` `loading-3d` → `ready-3d` | `fallback-2d`; `ModelPoster` pinta el render 2D (WebP responsive + PNG) con el mismo aspecto, así no hay saltos.

## Gobernador de calidad
1. `detectGraphicsCapabilities()` (una vez): WebGL2 sin «major performance caveat», renderizador por software (`swiftshader|llvmpipe|…`), límites de textura, memoria/núcleos/red → nivel inicial.
2. `createFramePerformanceMonitor`: ventanas de tiempo; varias lentas seguidas bajan un nivel. Un fallo de motor baja directo a `static`. `prefers-reduced-motion` fuerza `static` (`reason: 'reduced-motion'`).
3. La degradación se recuerda en `sessionStorage['ov-graphics-level']`.
4. Override de QA: `?ov-quality=full|balanced|static` (fija nivel) o `adaptive` (arranca en `full` y mantiene la adaptación).
5. `GRAPHICS_LEVELS` define `models3d`, `maxDpr`, `coarseMaxDpr`, `resolutionScale`; el CSS reacciona a `data-ov-quality`.

## Motor 3D ampliado para escenas compuestas
`createWebGLPbrStage(canvas, asset, {preset, poses, ...})` admite además `preset: 'scene'` (sin giro por puntero, cámara explícita) y `poses: ['quest3','ai-character']` para animar nodos por nombre en un asset fusionado. Opciones **opcionales** (el hero no las usa y sus renders no cambian: comprobado con hashes de 4 renders):
- `renderFrame({camera:{eye,target,fovDeg}, fog:{color,near,far}})`, `setNodeTransform(s)`, `project(punto)`, emisivo plano, pasada de mezcla (`alphaMode:'BLEND'`, `extras.additive`) ordenada de atrás hacia delante.
- Mezcla alfa, doble cara y emisivo plano siguen la semántica glTF en todos los presets. Los 7 materiales de los GLB del hero no los usan (comprobado en el navegador) y sus renders son idénticos por hash; un GLB nuevo que sí los use se verá con esa semántica.
- `primitives.js` (caja, esfera, cilindro, toro, tubo, engranaje, plano, `mergeGeometries`) y `sceneAsset.js` (`buildSceneAsset`, `mergeAssets`, `overrideMaterials`) crean y combinan assets sin tocar el GLB cacheado.

## Sección de Servicios (`components/services/`)
Pantalla fijada (sticky) bajo el hero con una doble hélice 3D real que gira con el scroll.
- `ServicesSection` (carcasa + `Suspense` + esqueleto de igual altura; `data-mode`, `data-ov-quality`) → `ServicesHelix` (lazy: texto, navegación, etiquetas).
- `helix3d/helixRig.js` (puro): hilos, un cuarto de vuelta por servicio, cámara, scroll↔progreso, `stepFromRaw` (histéresis), `leanFor` (cesión hacia el vecino). `helix3d/useHelixController.js`: **único** oyente de scroll; el scroll elige el servicio y el giro es un viaje con tiempo propio (`scene3d/travelMotion.js`, 1,1 s). `goToStep` con la pantalla fijada salta el scroll y gira directo al destino; el índice activo cambia al empezar el giro para que el texto se releve a la vez.
- `helix3d/useHelixRenderer.js` (envuelve `scene3d/useSceneRenderer.js`): ciclo de vida del stage (`loading-3d` → `ready-3d` | `fallback-2d`), pausa fuera de vista, DPR por nivel con presupuesto de píxeles, `webglcontextlost` → 2D. El 3D solo existe con la sección cerca (`useNearViewport`): se libera a los 6 s de alejarse.
- `helix3d/buildHelixScene.js` + `objects/*` (estructura, 6 objetos, arco lima y sombra de foco; utilidades y texturas en `scene3d/`) + `sceneRuntime.js` (transformaciones por fotograma, cámara). `animate({ time, entry, activeness, yaw, pointer })` de cada objeto devuelve transformaciones (y `exposure`); `serviceMotion.js` lleva la entrada y el realce. `hotspots.js` coloca los botones sobre los vecinos en 3D y en 2D. `helixLight.js`: luz, niebla y opciones del stage, compartidas con la herramienta de fotogramas. El Quest 3 es el GLB del hero, fusionado; la IA (`objects/ai.js`) es la escena 03 del hero en volumen, procedural y fusionada por material (piezas con `engine3d/beveledBox.js`).
- Alternativa 2D: `HelixFrames` + `frameSequence.js` (fotogramas de la misma escena, `tools/render-helix-frames.mjs`); también sirve de vista previa mientras el 3D carga. La posición del eje 3D la fija el CSS (`--ov-axis-x`).
- Modo manual (`data-mode="manual"`): movimiento reducido o altura < 600 px; sin sticky ni scroll vinculado.
- `lighting: 'architectural'` (Servicios y Sectores; por defecto 'studio', el del hero): luz direccional con mapa de sombras (`shadow: {mapSize, center, radius}`), contraluz frío, `light` por fotograma y `setNodeExposure(nodo, valor)` (o `exposure` en `setNodeTransforms`). Es una variante del shader por `#define`: el hero compila el código de siempre.

## Sección de Sectores (`components/sectors/`)
Slider de cinco diapositivas y, detrás, una maqueta 3D de ciudad que gira para traer al frente el distrito de cada diapositiva (flechas, puntos, deslizar o pulsar los edificios).
- `SectorsSlider` guarda el destino pedido (mueve plataforma e indicadores al instante) y el texto visible, que sale al empezar el giro y entra al 24 % del tiempo (`SWAP_FRACTION`, con el giro ya casi hecho); sus temporizadores usan la misma `durationFor`, así que el texto va sincronizado aunque el 3D no haya cargado. `CityStage` es lazy.
- `city3d/cityCamera.js` + `scene3d/travelMotion.js` (puros): progreso cíclico (cinco pasos de 72° por vuelta, por el camino más corto: `wrapStep`). Curva `cubic-bezier(0.22, 1, 0.36, 1)` mezclada al inicio con la velocidad que ya llevaba (pulsar de nuevo no da saltos). Técnicamente orbita la cámara, pero `cityLight.js` gira las luces con ella y el fondo es fijo: en pantalla gira la maqueta. `useCityController`: único rAF, solo corre mientras hay movimiento.
- `city3d/cityRig.js`: disco de radio 13, plaza con el logotipo, avenida circular, 5 distritos de 72° con 5 lotes (hileras A y B). Cada distrito es un grupo (`district-N`: losa de `sectorSlab.js` + edificios y mobiliario fusionados por capa con `scene3d/brush.js`) que el runtime eleva y expone más cuando está activo. `pulse.js`: pulso de luz por las calles, del monumento al frente del distrito. `cityPicking.js`: qué distrito hay bajo el puntero.
- Calidad por capacidades reales: `full` (vehículos, anillo, pulso, paralaje, reposo a 24 fps; el pulso, a todos los fotogramas), `balanced` (`detail 0`, sombras de 1024, sin movimiento en reposo ni pulso), `static`/fallo/movimiento reducido → fotogramas WebP de las cinco paradas (`tools/render-city-frames.mjs`: regenerarlos si cambia el aspecto de la escena).

## Estado compartido
`GraphicsQualityProvider` (en `App`) da el mismo nivel de calidad al header, al hero y a la sección; el header es `sticky` (translúcido al hacer scroll) y `--ov-header-h` (76/82/86 px) fija la altura que respetan anclas y pantalla fijada. «Saber más» del hero enfoca el servicio vía `utils/serviceFocus.js`.

## Límites conocidos
- Las secciones `#sectores`, `#nosotros` y `#contactanos` aún no existen (`followSectionLink`).
- El render por software (SwiftShader) hace el 3D inviable en pruebas automáticas salvo con `?ov-quality=full` y esperas largas.
