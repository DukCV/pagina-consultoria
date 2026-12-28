import assert from 'node:assert/strict'
import { test } from 'node:test'
import { serviceExposure } from './helixLight.js'
import { pointOnRoute } from './objects/ai.js'
import { ENTRY_SEC, createServiceClocks, staggered } from './serviceMotion.js'

const run = (clocks, seconds, activeness, highlighted = null, from = 0) => {
  for (let t = 0; t <= seconds + 1e-9; t += 0.05) clocks.advance(from + t, activeness, highlighted, true)
  return from + seconds
}

test('La entrada avanza con el tiempo solo en el servicio activo y se rebobina al salir', () => {
  const clocks = createServiceClocks(2)
  const half = run(clocks, ENTRY_SEC / 2, [1, 0])
  assert.ok(Math.abs(clocks.entry(0) - 0.5) < 0.05)
  assert.equal(clocks.entry(1), 0)
  assert.ok(clocks.isAnimating())
  const done = run(clocks, ENTRY_SEC, [1, 0], null, half)
  assert.equal(clocks.entry(0), 1)
  assert.equal(clocks.isAnimating(), false)
  run(clocks, 1, [0, 1], null, done)
  assert.equal(clocks.entry(0), 0)
})

test('Sin fotogramas en reposo la entrada depende solo de la posición: en reposo está completa', () => {
  const clocks = createServiceClocks(2)
  clocks.advance(0, [1, 0], 1, false)
  assert.equal(clocks.entry(0), 1)
  assert.equal(clocks.highlight(1), 1)
  assert.equal(clocks.isAnimating(), false)
})

test('El escalonado es ordenado, empieza en 0 y termina completo', () => {
  for (let i = 0; i < 7; i += 1) {
    assert.equal(staggered(0, i), 0)
    assert.equal(staggered(1, i), 1)
  }
  assert.ok(staggered(0.3, 0) > staggered(0.3, 2))
})

test('El vecino señalado se ilumina y el activo no cambia', () => {
  assert.ok(serviceExposure(0, 1) > serviceExposure(0, 0) * 1.5)
  assert.equal(serviceExposure(1, 1), serviceExposure(1, 0))
})

test('El impulso recorre la ruta a velocidad uniforme y dobla en la bifurcación', () => {
  const route = [[-2, 2], [0, 2], [0, 0]]
  assert.deepEqual(pointOnRoute(route, 0), [-2, 2])
  assert.deepEqual(pointOnRoute(route, 0.25), [-1, 2])
  assert.deepEqual(pointOnRoute(route, 0.5), [0, 2])
  assert.deepEqual(pointOnRoute(route, 0.75), [0, 1])
  assert.deepEqual(pointOnRoute(route, 1), [0, 0])
})
