import { projectToScreen } from './helixRig.js'

/**
 * Coloca sobre cada servicio secundario su zona activa (un botón del DOM con el nombre del servicio), con el
 * tamaño que ocupa el objeto en pantalla. Sirve igual para la escena 3D y para los fotogramas 2D.
 */
const OBJECT_RADIUS_WORLD = 0.95
const EDGE_MARGIN_PX = 24
const MAX_ACTIVENESS = 0.35 // a partir de aquí el servicio ya está pasando al frente
const MIN_PRESENCE = 0.6
const MIN_SIZE_PX = 44

export function placeHotspots({ elements, states, camera, width, height }) {
  for (const state of states) {
    const element = elements[state.index]
    if (!element) continue
    const { x, y, depth, focalPx } = projectToScreen(camera, state.objectWorld, width, height)
    const size = Math.max(MIN_SIZE_PX, (2 * OBJECT_RADIUS_WORLD * state.scale * focalPx) / depth)
    const isInside = x > EDGE_MARGIN_PX && x < width - EDGE_MARGIN_PX && y > EDGE_MARGIN_PX && y < height - EDGE_MARGIN_PX
    if (!isInside || state.activeness > MAX_ACTIVENESS || state.presence < MIN_PRESENCE) {
      element.style.visibility = 'hidden'
      continue
    }
    element.style.visibility = 'visible'
    element.style.width = `${size.toFixed(1)}px`
    element.style.height = `${size.toFixed(1)}px`
    element.style.transform = `translate3d(${(x - size / 2).toFixed(1)}px, ${(y - size / 2).toFixed(1)}px, 0)`
  }
}
