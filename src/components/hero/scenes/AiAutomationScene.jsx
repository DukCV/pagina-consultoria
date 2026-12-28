import IsoCube from './maintenance/IsoCube'
import { createSlab, slabSurfaceTransform } from './maintenance/isoGeometry'
import { SCENE_COLORS as C } from './maintenance/sceneColors'

// Retícula isométrica del flujo: las casillas (i, j) avanzan por los dos ejes del suelo desde el núcleo
const CENTER = { x: 340, y: 318 }
const CELL = 62
const toScreen = ([i, j]) => [CENTER.x + (i - j) * CELL, CENTER.y + ((i + j) * CELL) / 2]
const toPath = (cells) => `M ${cells.map((cell) => toScreen(cell).join(' ')).join(' L ')}`

const NODE_HALF = 44
const NODE_THICKNESS = 11

// Desfases (s) dentro del ciclo de 4,8 s: entran los datos → decide el núcleo → salen las acciones
const INPUT_DELAY = 0
const CORE_DELAY = 1.5
const OUTPUT_DELAY = 1.9
const ARRIVAL = 1.4

// Iconos en el plano 100×100 de la cara superior del nodo
const ICONS = {
  mail: 'M 25 33 H 75 V 69 H 25 Z M 25 35 L 50 55 L 75 35',
  document: 'M 33 24 H 57 L 69 36 V 76 H 33 Z M 43 50 H 59 M 43 62 H 59',
  clock: 'M 50 26 A 24 24 0 1 1 49.9 26 M 50 36 V 50 L 60 57',
  check: 'M 28 52 L 44 68 L 74 32',
  database: 'M 28 34 A 22 9 0 1 1 72 34 A 22 9 0 1 1 28 34 V 66 A 22 9 0 0 0 72 66 V 34 M 28 50 A 22 9 0 0 0 72 50',
  send: 'M 32 68 L 68 32 M 42 32 H 68 V 58',
}

const NODES = [
  { icon: 'mail', cell: [-3, 0], delay: INPUT_DELAY, accent: C.emerald },
  { icon: 'document', cell: [-2, 2], delay: INPUT_DELAY + 0.25, accent: C.emerald },
  { icon: 'clock', cell: [0, 3], delay: INPUT_DELAY + 0.5, accent: C.emerald },
  { icon: 'database', cell: [0, -3], delay: OUTPUT_DELAY + ARRIVAL, accent: C.lime },
  { icon: 'check', cell: [2, -2], delay: OUTPUT_DELAY + ARRIVAL + 0.25, accent: C.lime },
  { icon: 'send', cell: [3, 0], delay: OUTPUT_DELAY + ARRIVAL + 0.5, accent: C.lime },
]

const ROUTES = [
  { d: toPath([[-3, 0], [0, 0]]), delay: INPUT_DELAY + 0.2, color: C.emerald },
  { d: toPath([[-2, 2], [0, 2], [0, 0]]), delay: INPUT_DELAY + 0.45, color: C.emerald },
  { d: toPath([[0, 3], [0, 0]]), delay: INPUT_DELAY + 0.7, color: C.emerald },
  { d: toPath([[0, 0], [0, -3]]), delay: OUTPUT_DELAY, color: C.lime },
  { d: toPath([[0, 0], [0, -2], [2, -2]]), delay: OUTPUT_DELAY + 0.25, color: C.lime },
  { d: toPath([[0, 0], [3, 0]]), delay: OUTPUT_DELAY + 0.5, color: C.lime },
]

// Bifurcaciones donde una ruta se une a otra
const JUNCTIONS = [toScreen([0, 2]), toScreen([0, -2])]

const GRID_STEPS = [-3, -2, -1, 0, 1, 2, 3]

function WorkflowNode({ icon, cell, delay, accent }) {
  const [cx, cy] = toScreen(cell)
  const slab = createSlab({ cx, cy: cy - NODE_THICKNESS, half: NODE_HALF, thickness: NODE_THICKNESS })

  return (
    <g strokeLinejoin="round">
      <polygon points={slab.leftFace} fill={C.charcoalRight} />
      <polygon points={slab.rightFace} fill={C.charcoalDeep} />
      <polygon points={slab.top} fill={C.charcoal} stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="1" />
      <polygon
        points={slab.top}
        fill={accent}
        fillOpacity="0.2"
        stroke={accent}
        strokeWidth="1.6"
        className="ov-anim-node"
        style={{ '--ov-travel-delay': `${delay}s` }}
      />
      <path
        d={ICONS[icon]}
        // El giro endereza el icono: su vertical coincide con la de la pantalla
        transform={`${slabSurfaceTransform(slab)} rotate(-45 50 50)`}
        fill="none"
        stroke={C.lightGray}
        strokeWidth="5"
        strokeLinecap="round"
      />
    </g>
  )
}

/** Núcleo: dos bloques de la marca que encajan sobre una lámina lima, como los anillos del logotipo. */
function DecisionCore() {
  const { x, y } = CENTER
  return (
    <g>
      <IsoCube x={x} y={y} half={92} height={12} tone="legacy" />
      {/* La base acusa la llegada de los datos antes de repartir las acciones */}
      <polygon
        points={createSlab({ cx: x, cy: y - 12, half: 92, thickness: 0 }).top}
        fill="none"
        stroke={C.lime}
        strokeWidth="1.8"
        className="ov-anim-node"
        style={{ '--ov-travel-delay': `${CORE_DELAY}s` }}
      />
      <IsoCube x={x} y={y - 12} half={66} height={42} tone="stable" />
      <IsoCube x={x} y={y - 54} half={48} height={12} tone="incoming" />
      <g className="ov-anim-float">
        <IsoCube x={x} y={y - 68} half={66} height={42} tone="upgraded" />
        <IsoCube x={x} y={y - 110} half={28} height={6} tone="incoming" />
      </g>
    </g>
  )
}

/**
 * Diapositiva 03 — Automatizaciones con IA.
 * Flujo de trabajo sobre una retícula isométrica: tres entradas (correo, documento, programación)
 * convergen en un núcleo de decisión que reparte tres acciones (registro, validación, envío).
 * El núcleo y los cubos sueltos usan los mismos volúmenes que las escenas 01 y 06.
 */
export default function AiAutomationScene() {
  return (
    <div
      aria-hidden="true"
      className="ov-preserve-3d relative flex h-full w-full items-center justify-center select-none"
    >
      {/* PLANO HORIZONTE (Z: -85px) — Luz localizada y retícula del suelo */}
      <div className="ov-plane-horizon pointer-events-none absolute inset-0 flex items-center justify-center">
        <svg viewBox="0 0 680 540" className="h-full w-full overflow-visible">
          <defs>
            <radialGradient id="ai3-light" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#7478C2" stopOpacity="0.22" />
              <stop offset="50%" stopColor="#434371" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#434371" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="340" cy="250" rx="250" ry="200" fill="url(#ai3-light)" />
        </svg>
      </div>

      {/* PLANO POSTERIOR (Z: -34px) — Cubo de marca al fondo */}
      <div className="ov-plane-back pointer-events-none absolute inset-0 flex items-center justify-center">
        <svg viewBox="0 0 680 540" className="h-full w-full overflow-visible">
          <g className="ov-anim-float-alt">
            <IsoCube x={530} y={128} half={26} height={26} tone="stable" />
          </g>
        </svg>
      </div>

      {/* PLANO PRINCIPAL (Z: +28px) — Rutas, nodos y núcleo, de atrás hacia delante */}
      <div className="ov-plane-mid pointer-events-none relative flex h-full w-full items-center justify-center">
        <svg viewBox="0 0 680 540" className="h-full w-full overflow-visible">
          <g stroke="#FFFFFF" strokeOpacity="0.055" strokeWidth="1" fill="none">
            {GRID_STEPS.map((step) => (
              <path key={step} d={`${toPath([[step, -3], [step, 3]])} ${toPath([[-3, step], [3, step]])}`} />
            ))}
          </g>

          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {ROUTES.map(({ d }) => (
              <path key={d} d={d} stroke="#7478C2" strokeOpacity="0.5" strokeWidth="1.6" />
            ))}
            {ROUTES.map(({ d, delay, color }) => (
              <path
                key={`pulse-${d}`}
                d={d}
                pathLength="100"
                stroke={color}
                strokeWidth="2.6"
                className="ov-anim-travel"
                style={{ '--ov-travel-delay': `${delay}s` }}
              />
            ))}
          </g>
          {JUNCTIONS.map(([x, y]) => (
            <ellipse key={x} cx={x} cy={y} rx="7" ry="3.5" fill={C.lightGray} />
          ))}

          {NODES.filter(({ cell: [i, j] }) => i + j < 0).map((node) => (
            <WorkflowNode key={node.icon} {...node} />
          ))}
          <DecisionCore />
          {NODES.filter(({ cell: [i, j] }) => i + j >= 0).map((node) => (
            <WorkflowNode key={node.icon} {...node} />
          ))}
        </svg>
      </div>

      {/* PRIMER PLANO (Z: +78px) — Cubo de marca en suspensión */}
      <div className="ov-plane-front pointer-events-none absolute inset-0 flex items-center justify-center">
        <svg viewBox="0 0 680 540" className="h-full w-full overflow-visible">
          <g className="ov-anim-float">
            <IsoCube x={160} y={126} half={22} height={22} tone="upgraded" />
          </g>
        </svg>
      </div>
    </div>
  )
}
