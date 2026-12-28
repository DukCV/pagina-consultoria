import { CITY, DISTRICT_STEP, districtAngle, polar } from './cityRig.js'

/**
 * Losa de un distrito (pura): sector de corona entre la avenida circular y el borde de la maqueta, recortado
 * a media calle radial por cada lado, con canto vertical. La cara superior usa el mismo mapeo que la tapa del
 * suelo ((x, z) → (½ + x/2R, ½ + z/2R)), así que muestra su trozo del plano de la ciudad; al elevarse, el
 * canto queda a la vista como en una maqueta por piezas.
 */

const ARC_SEGMENTS = 18
export const SLAB_DEPTH = 0.3

/** Semiángulo del sector a distancia `radius` dejando `clearance` hasta la calle radial (medido desde su eje). */
export const sectorHalfAngle = (radius, clearance) => DISTRICT_STEP / 2 - Math.asin(clearance / radius)

/** Arco de puntos [x, z] del sector a `radius`, de izquierda a derecha según el ángulo creciente. */
function arc(district, radius) {
  const half = sectorHalfAngle(radius, CITY.radialRoadWidth / 2)
  return Array.from({ length: ARC_SEGMENTS + 1 }, (_, i) => polar(districtAngle(district) - half + (2 * half * i) / ARC_SEGMENTS, radius))
}

/** Cara superior de la losa, en y = 0. */
export function createSlabTop(district) {
  const [inner, outer] = CITY.sector.map((radius) => arc(district, radius))
  const positions = []
  const normals = []
  const uvs = []
  const indices = []
  for (let i = 0; i <= ARC_SEGMENTS; i += 1) {
    for (const [x, z] of [inner[i], outer[i]]) {
      positions.push(x, 0, z)
      normals.push(0, 1, 0)
      uvs.push(0.5 + x / (2 * CITY.radius), 0.5 + z / (2 * CITY.radius))
    }
    if (i === ARC_SEGMENTS) break
    const k = i * 2
    indices.push(k, k + 1, k + 3, k, k + 3, k + 2)
  }
  return { positions: Float32Array.from(positions), normals: Float32Array.from(normals), uvs: Float32Array.from(uvs), indices: Uint16Array.from(indices) }
}

/** Canto de la losa: un cuadro por arista del contorno, con la normal hacia fuera. */
export function createSlabSide(district) {
  const [inner, outer] = CITY.sector.map((radius) => arc(district, radius))
  const outline = [...outer, ...inner.reverse()] // antihorario visto desde arriba (+Z hacia +X)
  const positions = []
  const normals = []
  const uvs = []
  const indices = []
  outline.forEach(([x0, z0], i) => {
    const [x1, z1] = outline[(i + 1) % outline.length]
    const length = Math.hypot(x1 - x0, z1 - z0)
    const [nx, nz] = [-(z1 - z0) / length, (x1 - x0) / length]
    const first = positions.length / 3
    positions.push(x0, -SLAB_DEPTH, z0, x1, -SLAB_DEPTH, z1, x1, 0, z1, x0, 0, z0)
    for (let corner = 0; corner < 4; corner += 1) normals.push(nx, 0, nz)
    uvs.push(0, 1, 1, 1, 1, 0, 0, 0)
    indices.push(first, first + 1, first + 2, first, first + 2, first + 3)
  })
  return { positions: Float32Array.from(positions), normals: Float32Array.from(normals), uvs: Float32Array.from(uvs), indices: Uint16Array.from(indices) }
}
