import { SERVICE_COUNT, serviceHeight } from './helixRig.js'

/**
 * Iluminación de la hélice (pura): una sola luz principal fija arriba a la izquierda, con sombras, para los
 * seis servicios. Así los objetos procedurales y el modelo GLB se leen como una única pieza.
 * La usan la escena en vivo y `tools/render-helix-frames.mjs`: el 2D y el 3D coinciden.
 */

export const HELIX_LIGHT = { keyDirection: [-0.58, 0.74, 0.62], rimDirection: [0.72, 0.3, -0.6] }

const lastHeight = serviceHeight(SERVICE_COUNT - 1)
export const HELIX_STAGE_OPTIONS = {
  preset: 'scene',
  poses: ['quest3'],
  lighting: 'architectural',
  // Esfera que abarcan las sombras: del primer al último servicio
  shadow: { mapSize: 2048, center: [0, lastHeight / 2, 0], radius: Math.abs(lastHeight) / 2 + 1.9 },
}

// Niebla hacia el carbón del fondo: los hilos traseros y los vecinos se hunden en la profundidad
export const HELIX_FOG = { color: [14 / 255, 16 / 255, 21 / 255], near: 7.1, far: 14 }

const ACTIVE_EXPOSURE = 1
const REST_EXPOSURE = 0.95
const HIGHLIGHT_EXPOSURE = 1.9
export const STRUCTURE_EXPOSURE = 0.85

/** Brillo de un servicio: pleno en el activo, atenuado en los vecinos y recuperado al señalarlos (`highlight` 0‥1). */
export function serviceExposure(activeness, highlight = 0) {
  const rest = REST_EXPOSURE + (HIGHLIGHT_EXPOSURE - REST_EXPOSURE) * highlight
  return rest + (ACTIVE_EXPOSURE - rest) * activeness
}
