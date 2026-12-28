/**
 * Caja centrada en el origen con aristas y esquinas biseladas (pura): el bisel recoge la luz y da canto a las
 * piezas por muy poco coste (44 triángulos). Mismo formato que el resto de primitivas; sin UV útiles.
 */
export function createBeveledBox({ width = 1, height = 1, depth = 1, bevel = 0.05 } = {}) {
  const half = [width / 2, height / 2, depth / 2]
  const cut = Math.min(bevel, ...half.map((value) => value * 0.98))
  const positions = []
  const normals = []
  const indices = []

  // Punto de la esquina `signs` que toca la cara del eje `axis`
  const point = (signs, axis) => signs.map((sign, k) => sign * (k === axis ? half[k] : half[k] - cut))

  const polygon = (points, direction) => {
    const length = Math.hypot(...direction)
    const normal = direction.map((value) => value / length)
    const [u, v] = [1, 2].map((i) => points[i].map((value, k) => value - points[0][k]))
    const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    const facesOut = cross.reduce((sum, value, k) => sum + value * normal[k], 0) > 0
    const first = positions.length / 3
    for (const p of facesOut ? points : [...points].reverse()) {
      positions.push(...p)
      normals.push(...normal)
    }
    for (let i = 1; i < points.length - 1; i += 1) indices.push(first, first + i, first + i + 1)
  }

  const signsOf = (values) => [0, 1, 2].map((k) => values[k])
  for (let axis = 0; axis < 3; axis += 1) {
    const [b, c] = [(axis + 1) % 3, (axis + 2) % 3]
    for (const side of [-1, 1]) {
      const loop = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
      const direction = [0, 0, 0]
      direction[axis] = side
      polygon(loop.map(([sb, sc]) => point(signsOf({ [axis]: side, [b]: sb, [c]: sc }), axis)), direction)
      // Arista entre las caras de los ejes `axis` y `b`, a lo largo de `c`
      for (const sb of [-1, 1]) {
        const corner = (sc) => signsOf({ [axis]: side, [b]: sb, [c]: sc })
        const slope = [0, 0, 0]
        slope[axis] = side
        slope[b] = sb
        polygon([point(corner(-1), axis), point(corner(1), axis), point(corner(1), b), point(corner(-1), b)], slope)
      }
    }
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
    const signs = [x, y, z]
    polygon([0, 1, 2].map((axis) => point(signs, axis)), signs)
  }

  return {
    positions: Float32Array.from(positions),
    normals: Float32Array.from(normals),
    uvs: new Float32Array((positions.length / 3) * 2),
    indices: Uint16Array.from(indices),
  }
}
