import { CITY, DISTRICT_COUNT, DISTRICT_STEP, createLots } from './cityRig.js'

/**
 * Qué distrito hay bajo un punto de la imagen (puro): se lanza el rayo de la cámara y se recorre de arriba
 * abajo hasta tocar un edificio (una caja por lote) o el suelo.
 */

const DEFAULT_LOT_HEIGHT = 1.6
const TALL_LOTS = { 'tower-a': 6.9, 'tower-b': 5.3, 'office-mid': 3.2, 'silo-yard': 3, factory: 2.4, 'ops-center': 2.1 }
const TOP = 7
const STEP = 0.1

const lots = createLots().map((lot) => ({
  district: lot.district,
  x: lot.center[0],
  z: lot.center[2],
  sin: Math.sin(lot.yaw),
  cos: Math.cos(lot.yaw),
  halfWidth: lot.size[0] / 2,
  halfDepth: lot.size[1] / 2,
  height: TALL_LOTS[lot.kind] ?? DEFAULT_LOT_HEIGHT,
}))

function lotAt(x, y, z) {
  return lots.find((lot) => {
    if (y > lot.height) return false
    const dx = x - lot.x
    const dz = z - lot.z
    return Math.abs(dx * lot.cos - dz * lot.sin) <= lot.halfWidth && Math.abs(dx * lot.sin + dz * lot.cos) <= lot.halfDepth
  })
}

/** Dirección del rayo que pasa por el punto (`u`, `v`) de la imagen (0‥1, origen arriba a la izquierda). */
function rayDirection({ eye, target, fovDeg }, u, v, aspect) {
  const forward = target.map((value, axis) => value - eye[axis])
  const length = Math.hypot(...forward)
  const [fx, fy, fz] = forward.map((value) => value / length)
  const flat = Math.hypot(fx, fz)
  const right = [-fz / flat, 0, fx / flat]
  const up = [-right[2] * fy, right[2] * fx - right[0] * fz, right[0] * fy]
  const half = Math.tan((fovDeg * Math.PI) / 360)
  const sx = (u * 2 - 1) * half * aspect
  const sy = (1 - v * 2) * half
  return [fx, fy, fz].map((value, axis) => value + right[axis] * sx + up[axis] * sy)
}

/** Distrito (0‥4) bajo el punto, o `null` si cae en la plaza o fuera de la maqueta. */
export function pickDistrict(camera, u, v, aspect) {
  const [dx, dy, dz] = rayDirection(camera, u, v, aspect)
  if (dy >= -1e-6) return null
  const at = (y) => {
    const t = (y - camera.eye[1]) / dy
    return [camera.eye[0] + dx * t, camera.eye[2] + dz * t]
  }
  for (let y = TOP; y > 0; y -= STEP) {
    const [x, z] = at(y)
    const hit = lotAt(x, y, z)
    if (hit) return hit.district
  }
  const [x, z] = at(0)
  const radius = Math.hypot(x, z)
  if (radius < CITY.sector[0] || radius > CITY.radius) return null
  return (Math.round(Math.atan2(x, z) / DISTRICT_STEP) + DISTRICT_COUNT) % DISTRICT_COUNT
}
