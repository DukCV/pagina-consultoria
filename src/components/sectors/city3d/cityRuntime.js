import { quatY } from '../../scene3d/sceneKit.js'
import { districtNodeName } from './buildCityGeometry.js'
import { cameraAngle, cameraFor } from './cityCamera.js'
import { ACTIVE_LIFT, districtFocus, focusExposure, lightFor } from './cityLight.js'
import { DISTRICT_COUNT, VEHICLES, districtAngle, polar, stopIndex } from './cityRig.js'
import { MONUMENT_SCALE, RING_ANCHOR_Y, RING_SCALE } from './logoMonument.js'
import { PULSE_DURATION_SEC, PULSE_REST_SEC, pulseTransforms } from './pulse.js'

/**
 * Animación por fotograma de la ciudad: coloca la cámara y las luces (que giran juntas: en pantalla es la
 * plataforma la que gira), eleva e ilumina el distrito activo, lanza el pulso hacia él, mueve los vehículos y
 * el anillo exterior, y dibuja. No conoce React: recibe el stage ya creado (ver `useSceneRenderer`).
 */

const TWO_PI = Math.PI * 2
const MONUMENT_BOB = 0.05
// Giro del anillo exterior: una vuelta cada siete minutos, casi imperceptible
const OUTER_RING_SPEED = TWO_PI / 420
// Niebla hacia el grafito del fondo de la sección: aleja el plano trasero sin velar los colores
const FOG = { color: [0.078, 0.086, 0.114], near: 27, far: 70 }
const NO_POINTER = { x: 0, y: 0 }
// Los coches se modelan a escala de maqueta; vistos desde la cámara orbital hay que ampliarlos para que se distingan
const CAR_SCALE = 1.9
// A esta distancia de la parada (en pasos) la plataforma ya se percibe quieta y sale el pulso
const ARRIVAL_DISTANCE = 0.04

export function createCityRuntime({ stage }) {
  let pulseStop = null
  let pulseStartedAt = -Infinity
  let isPulsing = false

  /** Segundos desde que salió el pulso; se lanza al llegar a una parada y se repite, espaciado, en reposo. */
  function pulseElapsed(progress, timeSec) {
    const stop = stopIndex(progress)
    const isResting = Math.abs(progress - Math.round(progress)) < ARRIVAL_DISTANCE
    if (!isResting) {
      pulseStop = null
      return -1
    }
    if (stop !== pulseStop || timeSec - pulseStartedAt > PULSE_DURATION_SEC + PULSE_REST_SEC) {
      pulseStop = stop
      pulseStartedAt = timeSec
    }
    return timeSec - pulseStartedAt
  }

  /**
   * `progress` es la posición de la plataforma (cinco pasos por vuelta, con decimales durante el viaje). El
   * paralaje del cursor y el pulso solo se aplican en calidad completa.
   * `axisScreenX` (0‥1) es dónde queda el centro de la ciudad en la escena: lo decide el CSS (`--ov-sec-axis`).
   * @param {{ progress: number, pointer: {x: number, y: number}, timeSec: number, width: number,
   *           height: number, dpr: number, fog: boolean, level: string, axisScreenX?: number }} frame
   */
  function update({ progress, pointer, timeSec, width, height, dpr, fog, level, axisScreenX = 0.5 }) {
    const isFull = level === 'full'
    const camera = cameraFor(progress, { aspect: width / height, pointer: isFull ? pointer : NO_POINTER, axisScreenX })
    const elapsed = isFull ? pulseElapsed(progress, timeSec) : -1
    isPulsing = elapsed >= 0 && elapsed <= PULSE_DURATION_SEC

    const transforms = {
      logo: { rotation: quatY(cameraAngle(progress)), scale: MONUMENT_SCALE },
      'logo-rings': {
        translation: [0, RING_ANCHOR_Y * (1 - RING_SCALE) + Math.sin(timeSec * 0.9) * MONUMENT_BOB, 0],
        rotation: quatY(Math.sin(timeSec * 0.35) * 0.12),
        scale: RING_SCALE,
      },
      'outer-ring': { rotation: quatY(timeSec * OUTER_RING_SPEED) },
      pulse: { rotation: quatY(districtAngle(stopIndex(progress))) },
      ...pulseTransforms(elapsed),
    }

    for (let district = 0; district < DISTRICT_COUNT; district += 1) {
      const focus = districtFocus(district, progress)
      transforms[districtNodeName(district)] = { translation: [0, ACTIVE_LIFT * focus, 0] }
      stage.setNodeExposure(districtNodeName(district), focusExposure(focus))
    }

    VEHICLES.forEach(({ radius, direction, speed, phase }, index) => {
      const theta = (phase + direction * timeSec * speed) * TWO_PI
      const [x, z] = polar(theta, radius)
      transforms[`car-${index}`] = {
        translation: [x, 0, z],
        rotation: quatY(theta + (direction > 0 ? Math.PI / 2 : -Math.PI / 2)),
        scale: CAR_SCALE,
      }
    })

    stage.setNodeTransforms(transforms)
    stage.renderFrame({
      timeSec,
      rx: 0,
      ry: 0,
      dpr,
      cssWidth: width,
      cssHeight: height,
      camera,
      light: lightFor(progress),
      fog: fog ? FOG : undefined,
    })
  }

  return {
    update,
    /** El pulso necesita todos los fotogramas; el resto del movimiento ambiental, no. */
    isAnimating: () => isPulsing,
  }
}
