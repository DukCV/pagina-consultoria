import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createBeveledBox } from './beveledBox.js'
import { assertValidGeometry } from './primitives.js'

test('La caja biselada es válida, cerrada, respeta sus medidas y mira hacia fuera', () => {
  const size = { width: 2, height: 1, depth: 3 }
  const geometry = createBeveledBox({ ...size, bevel: 0.1 })
  assertValidGeometry(geometry)
  const { positions, normals, indices } = geometry
  assert.equal(indices.length / 3, 44)
  const at = (array, i) => [array[i * 3], array[i * 3 + 1], array[i * 3 + 2]]
  Object.values(size).forEach((length, axis) => {
    const values = Array.from({ length: positions.length / 3 }, (_, i) => at(positions, i)[axis])
    assert.ok(Math.abs(Math.max(...values) - length / 2) < 1e-6 && Math.abs(Math.min(...values) + length / 2) < 1e-6)
  })
  let volume = 0
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => at(positions, indices[t + k]))
    const cross = [b[1] * c[2] - b[2] * c[1], b[2] * c[0] - b[0] * c[2], b[0] * c[1] - b[1] * c[0]]
    volume += (a[0] * cross[0] + a[1] * cross[1] + a[2] * cross[2]) / 6
    const n = at(normals, indices[t])
    assert.ok(n[0] * a[0] + n[1] * a[1] + n[2] * a[2] > 0)
  }
  // Volumen firmado positivo y algo menor que la caja completa: malla cerrada con el giro correcto
  assert.ok(volume > 5.7 && volume < 6, `volumen ${volume}`)
})
