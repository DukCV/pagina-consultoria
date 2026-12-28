import assert from 'node:assert/strict'
import { test } from 'node:test'
import { assertValidGeometry } from '../../../engine3d/primitives.js'
import { projectToScreen } from '../../services/helix3d/helixRig.js'
import { frameLayerStyle, framesToMount, stageToFrame } from '../frameSequence.js'
import { cameraFor } from './cityCamera.js'
import { districtFocus, focusExposure, lightFor } from './cityLight.js'
import { pickDistrict } from './cityPicking.js'
import { CITY, DISTRICT_COUNT, createLots, districtToWorld, insideDistrictMargin, stopIndex, wrapStep } from './cityRig.js'
import { PULSE_DURATION_SEC, PULSE_LENGTH, pulsePoint, pulseTransforms } from './pulse.js'
import { createSlabSide, createSlabTop } from './sectorSlab.js'

const near = (a, b, tolerance = 1e-6) => Math.abs(a - b) < tolerance
const ASPECT = 1.78
const districts = Array.from({ length: DISTRICT_COUNT }, (_, district) => district)

test('Los pasos toman el camino más corto y el índice de parada es cíclico', () => {
  assert.equal(wrapStep(4), -1)
  assert.equal(wrapStep(-4), 1)
  assert.equal(wrapStep(2), 2)
  assert.equal(stopIndex(-1), 4)
  assert.equal(stopIndex(5.2), 0)
})

test('La luz principal entra siempre por arriba a la derecha de la imagen', () => {
  for (const p of [0, 0.5, 1, 2.3, 4, -1]) {
    const { eye, target } = cameraFor(p)
    const [fx, fz] = [target[0] - eye[0], target[2] - eye[2]]
    const { keyDirection } = lightFor(p)
    assert.ok(keyDirection[1] > 0)
    assert.ok(keyDirection[0] * -fz + keyDirection[2] * fx > 0, `p=${p}: la luz entra por la izquierda`)
  }
})

test('En cada parada solo destaca su distrito', () => {
  for (const stop of districts) {
    assert.deepEqual(districts.map((district) => districtFocus(district, stop)), districts.map((district) => Number(district === stop)))
  }
  assert.equal(districtFocus(0, 5), 1)
  assert.ok(focusExposure(0) < focusExposure(1))
})

test('Las losas son válidas, miran hacia fuera, no invaden las calles y contienen sus lotes', () => {
  for (const district of districts) {
    const top = createSlabTop(district)
    const side = createSlabSide(district)
    for (const geometry of [top, side]) {
      assertValidGeometry(geometry)
      for (let k = 0; k < geometry.indices.length; k += 3) {
        const [a, b, c] = [0, 1, 2].map((offset) => geometry.positions.slice(geometry.indices[k + offset] * 3, geometry.indices[k + offset] * 3 + 3))
        const u = b.map((value, axis) => value - a[axis])
        const v = c.map((value, axis) => value - a[axis])
        const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
        const start = geometry.indices[k] * 3
        assert.ok(cross.reduce((sum, value, axis) => sum + value * geometry.normals[start + axis], 0) > 0)
      }
    }
    // Las normales del canto apuntan fuera: alejarse un poco de cada arista sale del sector
    for (let i = 0; i < side.positions.length; i += 12) {
      const x = (side.positions[i] + side.positions[i + 3]) / 2 + side.normals[i] * 0.05
      const z = (side.positions[i + 2] + side.positions[i + 5]) / 2 + side.normals[i + 2] * 0.05
      const radius = Math.hypot(x, z)
      const isOutside = radius < CITY.sector[0] || radius > CITY.sector[1] - 0.02 || insideDistrictMargin(district, [x, z]) < CITY.radialRoadWidth / 2
      assert.ok(isOutside, `distrito ${district}: canto hacia dentro`)
    }
    for (let i = 0; i < top.positions.length; i += 3) {
      assert.ok(insideDistrictMargin(district, [top.positions[i], top.positions[i + 2]]) >= CITY.radialRoadWidth / 2 - 1e-4)
    }
  }
})

test('El recorrido del pulso es continuo, va del monumento al frente del distrito y no pisa la losa', () => {
  let previous = pulsePoint(0, 1)
  for (let s = 0.02; s <= PULSE_LENGTH; s += 0.02) {
    const point = pulsePoint(s, 1)
    assert.ok(Math.hypot(point.x - previous.x, point.z - previous.z) < 0.03, `salto en s=${s.toFixed(2)}`)
    const radius = Math.hypot(point.x, point.z)
    const onSlab = radius > CITY.sector[0] && radius < CITY.sector[1] && insideDistrictMargin(0, [point.x, point.z]) > CITY.radialRoadWidth / 2
    assert.ok(!onSlab, `pisa la losa en s=${s.toFixed(2)}`)
    previous = point
  }
  const end = pulsePoint(PULSE_LENGTH, 1)
  assert.ok(near(end.x, 0, 1e-6) && end.z > CITY.sector[1])
  const [right, left] = [pulsePoint(9, 1), pulsePoint(9, -1)]
  assert.ok(near(right.x, -left.x) && near(right.z, left.z))
})

test('Fuera de su duración todos los trazos del pulso quedan ocultos', () => {
  for (const elapsed of [-1, PULSE_DURATION_SEC + 0.1]) {
    assert.ok(Object.values(pulseTransforms(elapsed)).every(({ scale }) => scale < 0.001))
  }
  assert.ok(Object.values(pulseTransforms(PULSE_DURATION_SEC / 2)).some(({ translation }) => translation))
})

test('Pulsar sobre un edificio elige su distrito; la plaza y el fondo no eligen nada', () => {
  for (const stop of districts) {
    const camera = cameraFor(stop, { aspect: ASPECT, axisScreenX: 0.66 })
    const at = (point) => {
      const { x, y } = projectToScreen(camera, point, 1780, 1000)
      return pickDistrict(camera, x / 1780, y / 1000, ASPECT)
    }
    for (const lot of createLots().filter((entry) => entry.district === stop && entry.ring === 'B')) {
      assert.equal(at([lot.center[0], 0.8, lot.center[2]]), stop, lot.id)
    }
    // Un punto del suelo, junto al borde, del distrito vecino
    const [x, z] = districtToWorld((stop + 1) % DISTRICT_COUNT, -3, 12)
    assert.equal(at([x, 0, z]), (stop + 1) % DISTRICT_COUNT)
    if (![2, 4].includes(stop)) assert.equal(at([0, 0, 0]), null) // en esas dos paradas las torres y los silos tapan la plaza
    assert.equal(pickDistrict(camera, 0.02, 0.02, ASPECT), null)
  }
})

test('Los fotogramas 2D encadenan la última parada con la primera', () => {
  assert.deepEqual(framesToMount(0), [4, 0, 1])
  assert.equal(frameLayerStyle(0, 5).opacity, 1)
  assert.equal(frameLayerStyle(4, -0.5).opacity, 0.5)
})

test('Un punto del escenario se traduce al fotograma recortado', () => {
  assert.deepEqual(stageToFrame(100, 50, 200, 100, 2), { u: 0.5, v: 0.5 })
  // Escenario más estrecho que la imagen: se recortan los lados
  assert.ok(near(stageToFrame(0, 0, 100, 100, 2).u, 0.25))
})
