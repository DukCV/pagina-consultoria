/**
 * Viaje entre paradas de una escena 3D (puro, sin DOM), compartido por la hélice de Servicios y la ciudad de
 * Sectores: la curva de una maqueta motorizada,
 * cubic-bezier(0.22, 1, 0.36, 1) —arranque decidido, frenada larga, sin rebote—. Durante los primeros
 * instantes la curva se mezcla con la inercia que ya llevaba la plataforma, de modo que ni el arranque desde
 * parado ni pulsar «siguiente» a mitad de camino producen tirones.
 * La duración crece poco con el número de pasos para que un salto largo no maree.
 */

export const STEP_DURATION_MS = 1700
export const EXTRA_STEP_DURATION_MS = 300
export const MAX_DURATION_MS = 2300
// Fracción del viaje a partir de la cual la diapositiva nueva sustituye a la anterior (la frenada es larga)
export const SWAP_FRACTION = 0.24
// Tramo inicial en el que la inercia cede el paso a la curva
const RAMP_FRACTION = 0.2

export const durationFor = (steps) =>
  Math.min(MAX_DURATION_MS, STEP_DURATION_MS + EXTRA_STEP_DURATION_MS * (Math.max(1, Math.abs(steps)) - 1))

const X1 = 0.22
const X2 = 0.36
/** cubic-bezier(0.22, 1, 0.36, 1): progreso (0‥1) para el tiempo `x` (0‥1). */
export function platformEase(x) {
  if (x <= 0) return 0
  if (x >= 1) return 1
  // x(s) es monótona: bisección, sin los casos degenerados de Newton
  let low = 0
  let high = 1
  for (let i = 0; i < 30; i += 1) {
    const s = (low + high) / 2
    const at = 3 * (1 - s) ** 2 * s * X1 + 3 * (1 - s) * s ** 2 * X2 + s ** 3
    if (at < x) low = s
    else high = s
  }
  const s = (low + high) / 2
  return 1 - (1 - s) ** 3
}

const smoothstep = (t) => t * t * (3 - 2 * t)

/**
 * @param {number} initial progreso inicial
 * @param {(steps: number) => number} durationOf duración del viaje en ms según los pasos que recorre
 */
export function createMotion(initial = 0, durationOf = durationFor) {
  let from = initial
  let to = initial
  let startVelocity = 0 // unidades de progreso por ms
  let startedAt = 0
  let duration = 1

  const valueAt = (now) => {
    if (from === to && startVelocity === 0) return to
    const elapsed = Math.max(0, now - startedAt)
    const u = Math.min(1, elapsed / duration)
    const eased = from + (to - from) * platformEase(u)
    const ramp = duration * RAMP_FRACTION
    if (elapsed >= ramp) return eased
    // Inercia que se agota: recorre como mucho lo que falta hasta el destino, así que nunca lo rebasa
    let drift = 0
    if (startVelocity !== 0) {
      const isTowardTarget = startVelocity * (to - from) > 0
      const limit = isTowardTarget ? Math.abs((to - from) / startVelocity) : Infinity
      const decay = Math.min(ramp / 2, limit)
      drift = startVelocity * decay * (1 - Math.exp(-elapsed / decay))
    }
    const blend = smoothstep(elapsed / ramp)
    return (from + drift) * (1 - blend) + eased * blend
  }

  const isDone = (now) => (from === to && startVelocity === 0) || now - startedAt >= duration

  return {
    /** Nuevo destino desde la posición y velocidad actuales. */
    retarget(target, now, { immediate = false } = {}) {
      if (immediate) {
        from = to = target
        startVelocity = 0
        return
      }
      const value = isDone(now) ? to : valueAt(now)
      const velocity = isDone(now) || now - startedAt < 1 ? startVelocityAt(now) : valueAt(now) - valueAt(now - 1)
      from = value
      to = target
      startVelocity = velocity
      startedAt = now
      duration = durationOf(target - from)
    },
    /** Estado en el instante `now`: `{ value, fraction (0‥1 del viaje), isMoving }`. */
    sample(now) {
      if (isDone(now)) return { value: to, fraction: 1, isMoving: false }
      return { value: valueAt(now), fraction: Math.min(1, Math.max(0, (now - startedAt) / duration)), isMoving: true }
    },
    get target() {
      return to
    },
  }

  /** Velocidad en los extremos: nula si ha terminado; la inicial si el viaje acaba de empezar. */
  function startVelocityAt(now) {
    return isDone(now) ? 0 : startVelocity
  }
}
