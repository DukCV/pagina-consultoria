import { createBrush } from '../../scene3d/brush.js'
import { groupNode, quatY, solid } from '../../scene3d/sceneKit.js'
import { DISTRICT_STEP, polar } from './cityRig.js'
import { sectorHalfAngle } from './sectorSlab.js'

/**
 * Pulso de luz que sale del monumento, se reparte por las calles que rodean al distrito activo y se cierra en
 * su frente. Es una fila de trazos finos y opacos (sin resplandor) que el runtime coloca sobre este recorrido.
 * El recorrido es simétrico: se describe la mitad derecha en el sistema del distrito (su eje es +Z) y la
 * izquierda es su reflejo.
 */

const PATH = { hub: 2.8, inner: 4.27, outer: 12.86, roadOffset: 0.36 }
const HALF = DISTRICT_STEP / 2
const innerAngle = sectorHalfAngle(PATH.inner, PATH.roadOffset)
const outerAngle = sectorHalfAngle(PATH.outer, PATH.roadOffset)
const alongRoad = (radius) => Math.sqrt(radius ** 2 - PATH.roadOffset ** 2)

const TRUNK = PATH.inner - PATH.hub
const INNER_ARC = PATH.inner * innerAngle
const ROAD = alongRoad(PATH.outer) - alongRoad(PATH.inner)
const OUTER_ARC = PATH.outer * outerAngle
export const PULSE_LENGTH = TRUNK + INNER_ARC + ROAD + OUTER_ARC

/** Punto a distancia `s` del monumento: `{ x, z, yaw }` (`yaw` lleva +Z a la dirección de avance). `side`: ±1. */
export function pulsePoint(s, side) {
  let rest = s
  if (rest <= TRUNK) return { x: 0, z: PATH.hub + rest, yaw: 0 }
  rest -= TRUNK
  if (rest <= INNER_ARC) {
    const angle = rest / PATH.inner
    const [x, z] = polar(angle, PATH.inner)
    return { x: x * side, z, yaw: (angle + Math.PI / 2) * side }
  }
  rest -= INNER_ARC
  if (rest <= ROAD) {
    const along = alongRoad(PATH.inner) + rest
    const x = Math.sin(HALF) * along - Math.cos(HALF) * PATH.roadOffset
    const z = Math.cos(HALF) * along + Math.sin(HALF) * PATH.roadOffset
    return { x: x * side, z, yaw: HALF * side }
  }
  rest -= ROAD
  const angle = Math.max(0, outerAngle - rest / PATH.outer)
  const [x, z] = polar(angle, PATH.outer)
  return { x: x * side, z, yaw: (angle - Math.PI / 2) * side }
}

// ---- Trazos ----------------------------------------------------------------------------------------------

const DASHES = 16
const DASH_LENGTH = 0.17
const ROAD_Y = 0.004
const HIDDEN = 0.0001
export const PULSE_DURATION_SEC = 2.4
export const PULSE_REST_SEC = 5.5

const dashName = (side, index) => `pulse-${side > 0 ? 'r' : 'l'}-${index}`
const SIDES = [1, -1]

export function buildPulse() {
  const materials = {
    // Tonos bajos de lima y menta: con la luz principal encima llegan a los de la marca sin quemarse
    head: solid('pulse-head', '#8CC72E', { metallic: 0, roughness: 0.9, glow: 0.35 }),
    tail: solid('pulse-tail', '#3FA27C', { metallic: 0, roughness: 0.9, glow: 0.3 }),
  }
  const dashes = SIDES.flatMap((side) =>
    Array.from({ length: DASHES }, (_, index) => {
      const brush = createBrush()
      brush.box(index < 4 ? 'head' : 'tail', [0, 0, 0], [0.075, 0.012, DASH_LENGTH * 1.15])
      return groupNode(dashName(side, index), { scale: HIDDEN }, brush.nodes(dashName(side, index), materials))
    }),
  )
  return groupNode('pulse', {}, dashes)
}

const easeInOut = (t) => t * t * (3 - 2 * t)

/** Transformaciones de los trazos `elapsed` segundos después de lanzar el pulso (ocultos fuera de su duración). */
export function pulseTransforms(elapsed) {
  const transforms = {}
  const isActive = elapsed >= 0 && elapsed <= PULSE_DURATION_SEC
  // La cola también termina el recorrido: la cabeza avanza hasta que el último trazo llega al frente
  const head = isActive ? easeInOut(elapsed / PULSE_DURATION_SEC) * (PULSE_LENGTH + DASHES * DASH_LENGTH) : 0
  for (const side of SIDES) {
    for (let index = 0; index < DASHES; index += 1) {
      const s = head - index * DASH_LENGTH
      if (!isActive || s <= 0 || s >= PULSE_LENGTH) {
        transforms[dashName(side, index)] = { scale: HIDDEN }
        continue
      }
      const { x, z, yaw } = pulsePoint(s, side)
      transforms[dashName(side, index)] = { translation: [x, ROAD_Y, z], rotation: quatY(yaw), scale: [1 - (0.8 * index) / DASHES, 1, 1] }
    }
  }
  return transforms
}
