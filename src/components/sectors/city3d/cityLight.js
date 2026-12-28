import { cameraAngle, smoothstep01 } from './cityCamera.js'
import { wrapStep } from './cityRig.js'

/**
 * Luz de la maqueta (pura). Las luces están fijas en el estudio, no en la ciudad: giran con la cámara, de modo
 * que en pantalla la principal entra siempre por arriba a la derecha y es la plataforma la que pasa por debajo.
 */

// Direcciones hacia cada luz vistas desde la cámara: x = derecha, y = arriba, z = hacia quien mira
const KEY_LIGHT = [0.66, 0.82, 0.3]
const RIM_LIGHT = [-0.62, 0.34, -0.7]
// Esfera que abarcan las sombras: toda la maqueta y las torres
export const SHADOW_BOUNDS = { center: [0, 0.6, 0], radius: 14.2 }

const REST_EXPOSURE = 0.7 // los distritos en segundo plano bajan un poco su brillo
export const ACTIVE_LIFT = 0.2

const turn = ([x, y, z], angle) => {
  const sin = Math.sin(angle)
  const cos = Math.cos(angle)
  return [x * cos + z * sin, y, -x * sin + z * cos]
}

/** Direcciones de luz en el mundo para la posición `p` de la plataforma. */
export function lightFor(p) {
  const angle = cameraAngle(p)
  return { keyDirection: turn(KEY_LIGHT, angle), rimDirection: turn(RIM_LIGHT, angle) }
}

/** Protagonismo (0‥1) de un distrito: 1 en su parada y 0 a partir de un paso de distancia. */
export const districtFocus = (district, p) => smoothstep01(Math.max(0, 1 - Math.abs(wrapStep(p - district))))

export const focusExposure = (focus) => REST_EXPOSURE + (1 - REST_EXPOSURE) * focus
