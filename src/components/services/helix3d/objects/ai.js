import { createBeveledBox } from '../../../../engine3d/beveledBox.js'
import { createBox, createCylinder, createTube, mergeGeometries } from '../../../../engine3d/primitives.js'
import { composeQuat, groupNode, line, matrix, meshNode, quatY, solid, uprightTilt } from '../../../scene3d/sceneKit.js'

/**
 * 6 · Automatización con IA: el flujo isométrico de la escena 03 del hero (`AiAutomationScene`), en volumen.
 * Tres entradas (correo, documento, programación) llegan a un núcleo de bloques de la marca, que reparte tres
 * acciones (registro, validación, envío). Un impulso recorre cada carril y el nodo de destino se ilumina.
 *
 * Todo lo que no se mueve va fusionado en una malla por material; solo se animan el bloque superior, los
 * impulsos y los marcos de los nodos, que comparten geometría. No descarga ningún modelo.
 */
const CELL = 0.33
const FLOOR_Y = -0.27
const TILT = 0.56
const view = (yaw) => composeQuat(uprightTilt(TILT, yaw), quatY(-Math.PI / 4))
const at = ([i, j], y = 0) => [i * CELL, FLOOR_Y + y, j * CELL]

const NODE = { size: 0.27, base: 0.035, body: 0.07 }
const NODE_TOP = NODE.base + NODE.body
const RAIL_Y = 0.016
const CORE = { base: 0.6, size: 0.45, block: 0.235, gap: 0.052 }

// Ciclo (s): entran los datos → decide el núcleo → salen las acciones
const CYCLE = 4.8
const TRAVEL = 1.3
const OUTPUT_START = 1.9
const GLOW_SEC = 0.9
const HIDDEN = 0.0001

const NODES = [
  { icon: 'mail', route: [[-3, 0], [0, 0]], start: 0.2 },
  { icon: 'document', route: [[-2, 2], [0, 2], [0, 0]], start: 0.45 },
  { icon: 'clock', route: [[0, 3], [0, 0]], start: 0.7 },
  { icon: 'database', route: [[0, 0], [0, -3]], start: OUTPUT_START, isOutput: true },
  { icon: 'check', route: [[0, 0], [0, -2], [2, -2]], start: OUTPUT_START + 0.25, isOutput: true },
  { icon: 'send', route: [[0, 0], [3, 0]], start: OUTPUT_START + 0.5, isOutput: true },
].map((node) => ({ ...node, cell: node.isOutput ? node.route.at(-1) : node.route[0] }))
const JUNCTIONS = [[0, 2], [0, -2]]

// Iconos: trazos sobre un plano 100 × 100, los mismos que en el hero
const ellipse = (cx, cy, rx, ry, from = 0, to = Math.PI * 2, samples = 18) =>
  Array.from({ length: samples + 1 }, (_, i) => {
    const angle = from + ((to - from) * i) / samples
    return [cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry]
  })
const ICONS = {
  mail: [[[25, 33], [75, 33], [75, 69], [25, 69], [25, 33]], [[25, 35], [50, 55], [75, 35]]],
  document: [[[33, 24], [57, 24], [69, 36], [69, 76], [33, 76], [33, 24]], [[43, 50], [59, 50]], [[43, 62], [59, 62]]],
  clock: [ellipse(50, 50, 24, 24), [[50, 36], [50, 50], [60, 57]]],
  check: [[[28, 52], [44, 68], [74, 32]]],
  database: [
    ellipse(50, 34, 22, 9),
    [[28, 34], ...ellipse(50, 66, 22, 9, Math.PI, 0, 9), [72, 34]],
    ellipse(50, 50, 22, 9, Math.PI, 0, 9),
  ],
  send: [[[32, 68], [68, 32]], [[42, 32], [68, 32], [68, 58]]],
}

const place = (geometry, translation, rotation) => ({ geometry, matrix: matrix({ translation, rotation }) })
const bevel = (width, height, depth, amount) => createBeveledBox({ width, height, depth, bevel: amount })

/** Trazos del icono en relieve; el giro de 45° los endereza respecto a la pantalla. */
function iconItems({ icon, cell }) {
  const [x, y, z] = at(cell, NODE_TOP + 0.004)
  const scale = (NODE.size * 0.92) / 100
  const cos = Math.SQRT1_2
  return ICONS[icon].map((stroke) => ({
    geometry: createTube({
      path: stroke.map(([u, v]) => {
        const [du, dv] = [(u - 50) * scale, (v - 50) * scale]
        return [x + (du + dv) * cos, y, z + (dv - du) * cos]
      }),
      radius: 0.0068,
      radialSegments: 5,
    }),
    matrix: matrix(),
  }))
}

/** Listón plano entre dos casillas alineadas con un eje de la retícula. */
function strip([i0, j0], [i1, j1], width, height, y) {
  const lengthX = Math.abs(i1 - i0) * CELL + width
  const lengthZ = Math.abs(j1 - j0) * CELL + width
  return place(createBox({ width: lengthX, height, depth: lengthZ }), at([(i0 + i1) / 2, (j0 + j1) / 2], y))
}

function gridItems() {
  const reach = 2.7
  return [-2, -1, 0, 1, 2].flatMap((step) => [
    strip([step, -reach], [step, reach], 0.004, 0.002, 0),
    strip([-reach, step], [reach, step], 0.004, 0.002, 0),
  ])
}

const railSegments = NODES.flatMap(({ route }) => route.slice(1).map((cell, i) => [route[i], cell]))

/** Marco cuadrado fino (contorno del nodo o de la base del núcleo). */
function frameGeometry(size, thickness) {
  const h = size / 2
  return mergeGeometries(
    [-1, 1].flatMap((side) => [
      place(createBox({ width: size + thickness, height: thickness, depth: thickness }), [0, 0, side * h]),
      place(createBox({ width: thickness, height: thickness, depth: size - thickness }), [side * h, 0, 0]),
    ]),
  )
}

/** Cuatro ranuras verticales por cara: despiece de los bloques del núcleo. */
function grooveItems(centerY) {
  const face = CORE.size / 2 + 0.0008
  return [-0.3, -0.1, 0.1, 0.3].flatMap((t) =>
    [-1, 1].flatMap((side) => [
      place(createBox({ width: 0.007, height: CORE.block * 0.46, depth: 0.003 }), [t * CORE.size, centerY, side * face]),
      place(createBox({ width: 0.003, height: CORE.block * 0.46, depth: 0.007 }), [side * face, centerY, t * CORE.size]),
    ]),
  )
}

const BASE_TOP = 0.075
const LOWER_Y = BASE_TOP + CORE.block / 2
const LOWER_TOP = BASE_TOP + CORE.block
const UPPER_Y = LOWER_TOP + CORE.gap + CORE.block / 2

function staticMeshes() {
  const floor = ([x, z], y) => [x, FLOOR_Y + y, z]
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
  const pin = createCylinder({ radiusTop: 0.013, radiusBottom: 0.013, height: 0.01, radialSegments: 10 })
  const groups = {
    grid: gridItems(),
    // Pedestal, zócalos y soportes
    graphite: [
      ...NODES.map(({ cell }) => place(bevel(NODE.size + 0.04, NODE.base, NODE.size + 0.04, 0.01), at(cell, NODE.base / 2))),
      place(bevel(CORE.base + 0.08, 0.035, CORE.base + 0.08, 0.012), at([0, 0], 0.0175)),
      ...railSegments.map(([from, to]) => strip(from, to, 0.042, 0.012, 0.006)),
    ],
    slate: [
      ...NODES.map(({ cell }) => place(bevel(NODE.size, NODE.body, NODE.size, 0.016), at(cell, NODE.base + NODE.body / 2))),
      place(bevel(CORE.base, 0.04, CORE.base, 0.014), at([0, 0], 0.055)),
      ...JUNCTIONS.map((cell) => place(createCylinder({ radiusTop: 0.042, radiusBottom: 0.05, height: 0.028, radialSegments: 20 }), at(cell, 0.014))),
      // Puertos del núcleo donde llegan los carriles
      ...corners.map(([a, b]) => place(bevel(0.1, 0.05, 0.1, 0.012), at(a === b ? [a * 0.92, 0] : [0, a * 0.92], 0.025))),
    ],
    light: [
      ...NODES.flatMap(iconItems),
      ...corners.map(([a, b]) => place(pin, floor([a * CORE.base * 0.43, b * CORE.base * 0.43], BASE_TOP + 0.003))),
      ...JUNCTIONS.map((cell) => place(createCylinder({ radiusTop: 0.024, radiusBottom: 0.024, height: 0.012, radialSegments: 18 }), at(cell, 0.032))),
    ],
    rail: railSegments.map(([from, to]) => strip(from, to, 0.011, 0.006, 0.0125)),
    indigo: [place(bevel(CORE.size, CORE.block, CORE.size, 0.018), at([0, 0], LOWER_Y))],
    groove: grooveItems(FLOOR_Y + LOWER_Y),
    // Lámina entre los dos bloques y remate del canto de la base
    lime: [place(bevel(CORE.size * 0.74, 0.03, CORE.size * 0.74, 0.008), at([0, 0], LOWER_TOP + 0.012))],
  }
  const materials = {
    grid: line('ai-grid', 'steel', 0.09),
    graphite: solid('ai-graphite', 'graphite', { metallic: 0, roughness: 0.72 }),
    slate: solid('ai-slate', '#363C4A', { metallic: 0, roughness: 0.7 }),
    light: solid('ai-light', 'lightGray', { metallic: 0.1, roughness: 0.4, glow: 0.12 }),
    rail: solid('ai-rail', 'indigoSoft', { metallic: 0.3, roughness: 0.4, glow: 0.12 }),
    indigo: solid('ai-indigo', 'indigoSoft', { metallic: 0, roughness: 0.6 }),
    groove: solid('ai-groove', 'graphite', { metallic: 0.2, roughness: 0.7 }),
    lime: solid('ai-lime', 'lime', { metallic: 0.05, roughness: 0.5 }),
  }
  return { materials, nodes: Object.entries(groups).map(([name, items]) => meshNode(`svc5-${name}`, mergeGeometries(items), materials[name])) }
}

/** Punto de una ruta a la fracción `t` (0‥1) de su longitud. */
export function pointOnRoute(route, t) {
  const lengths = route.slice(1).map(([i, j], k) => Math.hypot(i - route[k][0], j - route[k][1]))
  let rest = Math.min(1, Math.max(0, t)) * lengths.reduce((sum, value) => sum + value, 0)
  for (let k = 0; k < lengths.length; k += 1) {
    if (rest <= lengths[k] || k === lengths.length - 1) {
      const f = rest / lengths[k]
      return [0, 1].map((axis) => route[k][axis] + (route[k + 1][axis] - route[k][axis]) * f)
    }
    rest -= lengths[k]
  }
  return route.at(-1)
}

const phase = (time, start) => (((time - start) % CYCLE) + CYCLE) % CYCLE
const easeInOut = (t) => t * t * (3 - 2 * t)

function pulseTransform({ route, start }, time) {
  const elapsed = phase(time, start)
  if (elapsed > TRAVEL) return { scale: HIDDEN }
  const t = elapsed / TRAVEL
  return { translation: at(pointOnRoute(route, easeInOut(t)), RAIL_Y + 0.012), scale: Math.max(HIDDEN, Math.min(1, 6 * t, 6 * (1 - t))) }
}

/** El marco de una entrada se enciende al emitir; el de una acción, al recibir. */
function frameExposure({ start, isOutput }, time) {
  const elapsed = phase(time, start + (isOutput ? TRAVEL - 0.15 : -0.3))
  return elapsed < GLOW_SEC ? 0.12 + 0.88 * Math.sin((elapsed / GLOW_SEC) * Math.PI) : 0.12
}

const floatY = (time) => Math.sin(time * 0.8) * 0.012

export function buildAi() {
  const { materials, nodes: fixed } = staticMeshes()
  const nodeFrame = frameGeometry(NODE.size - 0.03, 0.007)
  const emeraldLine = line('ai-line-in', 'emerald', 0.75)
  const limeLine = line('ai-line-out', 'lime', 0.55)
  const pulse = bevel(0.05, 0.024, 0.05, 0.01)
  const emerald = solid('ai-emerald', 'emerald', { metallic: 0, roughness: 0.6 })
  const satellite = bevel(0.12, 0.12, 0.12, 0.012)

  return {
    children: [
      groupNode('svc5-flow', { rotation: view(0) }, [
        ...fixed,
        meshNode('svc5-core-frame', frameGeometry(CORE.base - 0.05, 0.007), limeLine, { translation: at([0, 0], BASE_TOP + 0.002) }),
        groupNode('svc5-upper', { translation: at([0, 0], UPPER_Y) }, [
          meshNode('svc5-upper-block', bevel(CORE.size, CORE.block, CORE.size, 0.018), emerald),
          meshNode('svc5-upper-groove', mergeGeometries(grooveItems(0)), materials.groove),
          meshNode('svc5-upper-frame', frameGeometry(CORE.size - 0.07, 0.006), limeLine, { translation: [0, CORE.block / 2 + 0.001, 0] }),
          meshNode('svc5-upper-cap', bevel(0.17, 0.034, 0.17, 0.009), materials.lime, { translation: [0, CORE.block / 2 + 0.017, 0] }),
        ]),
        ...NODES.flatMap((node, i) => {
          const tone = node.isOutput ? limeLine : emeraldLine
          return [
            meshNode(`svc5-pulse-${i}`, pulse, tone, { scale: HIDDEN }),
            meshNode(`svc5-frame-${i}`, nodeFrame, tone, { translation: at(node.cell, NODE_TOP + 0.001) }),
          ]
        }),
        meshNode('svc5-cube-back', satellite, materials.indigo, { translation: [0.4, 0.62, -0.62] }),
        meshNode('svc5-cube-front', satellite, emerald, { translation: [-0.6, 0.6, 0.42], scale: 0.84 }),
      ]),
    ],
    animate: ({ time, yaw }) => {
      const lift = floatY(time)
      const [x, y, z] = at([0, 0], UPPER_Y)
      const out = {
        'svc5-flow': { rotation: view(yaw) },
        'svc5-upper': { translation: [x, y + 0.012 + lift, z] },
        'svc5-core-frame': { exposure: 0.25 + 0.75 * Math.max(0, Math.sin((phase(time, 1.4) / GLOW_SEC) * Math.PI)) * (phase(time, 1.4) < GLOW_SEC ? 1 : 0) },
        'svc5-cube-back': { translation: [0.4, 0.62 - lift * 1.6, -0.62] },
        'svc5-cube-front': { translation: [-0.6, 0.6 + lift * 1.8, 0.42] },
      }
      NODES.forEach((node, i) => {
        out[`svc5-pulse-${i}`] = pulseTransform(node, time)
        out[`svc5-frame-${i}`] = { exposure: frameExposure(node, time) }
      })
      return out
    },
  }
}
