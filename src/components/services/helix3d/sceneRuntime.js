import { HELIX_FOG, HELIX_LIGHT, STRUCTURE_EXPOSURE, serviceExposure } from './helixLight.js'
import { placeHotspots } from './hotspots.js'
import { SERVICE_COUNT, cameraFor, helixRotation, serviceState } from './helixRig.js'
import { createServiceClocks } from './serviceMotion.js'
import { quatY, quatZ } from '../../scene3d/sceneKit.js'

/**
 * Animación por fotograma de la escena: coloca la hélice, los servicios y sus arcos según el
 * progreso, calcula la cámara, dibuja y mueve las zonas activas (DOM) de los servicios secundarios.
 * No conoce React: recibe el stage ya creado y las referencias a esas zonas.
 */

// Eje de la hélice cuando no se indica otro (los fotogramas 2D se generan con la hélice centrada)
const DEFAULT_AXIS_SCREEN_X = 0.5
const HIDDEN_SCALE = 0.0001
const ARC_SWEEP = 0.9 // el arco llega girando (rad) mientras el servicio pasa al frente

const rotateY = (point, angle) => {
  const sin = Math.sin(angle)
  const cos = Math.cos(angle)
  return [point[0] * cos + point[2] * sin, point[1], -point[0] * sin + point[2] * cos]
}

export function createSceneRuntime({ stage, scene, labelRefs, highlightRef }) {
  const clocks = createServiceClocks(SERVICE_COUNT)
  const servicesWithModel = scene.services.filter((service) => service.model)

  /**
   * `axisScreenX` (0‥1) es dónde queda el eje de la hélice en la escena: lo decide el CSS (`--ov-axis-x`),
   * que sabe si el texto está a la izquierda o debajo.
   * @param {{ progress: number, pointer: {x: number, y: number}, timeSec: number, width: number,
   *           height: number, dpr: number, fog: boolean, axisScreenX?: number, level?: string }} frame
   */
  function update({ progress, pointer, timeSec, width, height, dpr, fog, axisScreenX = DEFAULT_AXIS_SCREEN_X, level }) {
    const aspect = width / height
    const camera = cameraFor(progress, {
      aspect,
      axisScreenX,
      pointer,
      distanceScale: Math.max(1, 0.95 / aspect),
    })

    const transforms = { helix: { rotation: quatY(helixRotation(progress)), exposure: STRUCTURE_EXPOSURE } }
    const states = Array.from({ length: SERVICE_COUNT }, (_, index) => serviceState(index, progress))
    clocks.advance(
      timeSec,
      states.map((state) => state.activeness),
      highlightRef?.current ?? null,
      level === 'full',
    )
    const floating = [] // posición de cada servicio con su flotación: los modelos GLB la comparten

    for (let index = 0; index < SERVICE_COUNT; index += 1) {
      const state = states[index]
      const exposure = serviceExposure(state.activeness, clocks.highlight(index))
      const bob = Math.sin(timeSec * 0.9 + index * 1.3) * 0.035 * (0.4 + 0.6 * state.activeness)
      const translation = [state.objectWorld[0], state.objectWorld[1] + bob, state.objectWorld[2]]
      floating[index] = translation
      transforms[`svc-${index}`] = { translation, rotation: quatY(state.yawWorld), scale: state.scale, exposure }
      transforms[`shade-${index}`] = { scale: Math.max(HIDDEN_SCALE, state.focusScale) }
      transforms[`arc-${index}`] = {
        scale: Math.max(HIDDEN_SCALE, state.focusScale),
        rotation: quatZ((state.focusScale - 1) * ARC_SWEEP),
      }

      const { animate } = scene.services[index]
      Object.assign(transforms, animate({ time: timeSec, entry: clocks.entry(index), activeness: state.activeness, yaw: state.yawWorld, pointer }))
    }

    // Los modelos GLB cuelgan de su servicio: se colocan con la misma posición, giro y escala
    for (const { index, model } of servicesWithModel) {
      const state = states[index]
      const local = model.local
      const offset = rotateY(local.translation.map((value) => value * state.scale), state.yawWorld)
      transforms[model.wrapperName] = {
        translation: [floating[index][0] + offset[0], floating[index][1] + offset[1], floating[index][2] + offset[2]],
        rotation: composeYaw(state.yawWorld, local.rotation),
        scale: state.scale * local.scale,
        exposure: serviceExposure(state.activeness, clocks.highlight(index)),
      }
    }

    stage.setNodeTransforms(transforms)
    stage.renderFrame({
      timeSec,
      rx: pointer.x,
      ry: pointer.y,
      dpr,
      cssWidth: width,
      cssHeight: height,
      camera,
      light: HELIX_LIGHT,
      fog: fog ? HELIX_FOG : undefined,
    })

    placeHotspots({ elements: labelRefs.current, states, camera, width, height })
  }

  return { update, isAnimating: clocks.isAnimating }
}

/** yaw · rotación local (ambos cuaterniones [x, y, z, w]). */
function composeYaw(yaw, local) {
  const [x1, y1, z1, w1] = quatY(yaw)
  const [x2, y2, z2, w2] = local
  return [
    w1 * x2 + x1 * w2 + y1 * z2 - z1 * y2,
    w1 * y2 - x1 * z2 + y1 * w2 + z1 * x2,
    w1 * z2 + x1 * y2 - y1 * x2 + z1 * w2,
    w1 * w2 - x1 * x2 - y1 * y2 - z1 * z2,
  ]
}
