import { clamp01, smoothstep } from './helixRig.js'

/**
 * Relojes de cada servicio (puro): la entrada (0‥1) que lanza las animaciones de aparición —la gráfica que se
 * traza, las barras que suben— y el realce al pasar el cursor. En calidad completa avanzan con el tiempo; en
 * los demás niveles no hay fotogramas en reposo, así que se derivan de la posición y nunca quedan a medias.
 */

export const ENTRY_SEC = 1.5
const EXIT_SEC = 0.5
const HIGHLIGHT_SEC = 0.22
const ENTRY_THRESHOLD = 0.55
const MAX_STEP_SEC = 0.1

const approach = (value, target, amount) => (value < target ? Math.min(target, value + amount) : Math.max(target, value - amount))

export function createServiceClocks(count) {
  const entries = new Array(count).fill(0)
  const highlights = new Array(count).fill(0)
  let lastSec = null
  let isSettled = true

  return {
    /** `activeness[i]` 0‥1, `highlighted` índice señalado o null, `isTimed`: true solo si hay fotogramas en reposo. */
    advance(timeSec, activeness, highlighted, isTimed) {
      const elapsed = lastSec === null ? 0 : Math.min(MAX_STEP_SEC, Math.max(0, timeSec - lastSec))
      lastSec = timeSec
      isSettled = true
      for (let i = 0; i < count; i += 1) {
        const highlightTarget = i === highlighted ? 1 : 0
        if (!isTimed) {
          entries[i] = smoothstep(0.3, 1, activeness[i])
          highlights[i] = highlightTarget
          continue
        }
        const entryTarget = activeness[i] > ENTRY_THRESHOLD ? 1 : 0
        entries[i] = approach(entries[i], entryTarget, elapsed / (entryTarget ? ENTRY_SEC : EXIT_SEC))
        highlights[i] = approach(highlights[i], highlightTarget, elapsed / HIGHLIGHT_SEC)
        if (entries[i] !== entryTarget || highlights[i] !== highlightTarget) isSettled = false
      }
    },
    entry: (index) => entries[index],
    highlight: (index) => highlights[index],
    isAnimating: () => !isSettled,
  }
}

/** Tramo de una animación escalonada: progreso suavizado de la pieza `index` dentro de una entrada 0‥1. */
export function staggered(entry, index, { delay = 0.07, span = 0.5, start = 0 } = {}) {
  const t = clamp01((entry - start - index * delay) / span)
  return 1 - (1 - t) ** 3
}
