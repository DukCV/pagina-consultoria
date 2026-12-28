import { createBox, createPlane } from '../../../../engine3d/primitives.js'
import { BARS_CHART, DASHBOARD_CHART } from '../../../scene3d/panelTextures.js'
import { groupNode, meshNode, quatY, screen, solid } from '../../../scene3d/sceneKit.js'
import { staggered } from '../serviceMotion.js'

/**
 * 1 · Sistemas a la medida: un panel de control con su ventana de datos y módulos de software apilados.
 * Al entrar, la gráfica se traza de izquierda a derecha (una tapa del color de la tarjeta se retira) y las
 * barras suben escalonadas. El objeto cabe en una esfera de ≈0,8 de radio y mira hacia +Z.
 */
const PANEL = { width: 1.66, height: 1.04 }
const WINDOW = { width: 0.9, height: 0.56 }
const MIN_SCALE = 0.0001
const BAR_REST = 0.06 // las barras nunca desaparecen del todo: el panel no parece vacío en los vecinos

/** Píxel de una textura de `size` → coordenadas locales del plano de `plane`. */
const toLocal = (size, plane, x, y) => [(x / size.width - 0.5) * plane.width, (0.5 - y / size.height) * plane.height]

const [chartLeft, chartTop] = toLocal(DASHBOARD_CHART, PANEL, DASHBOARD_CHART.left, DASHBOARD_CHART.top)
const [chartRight, chartBottom] = toLocal(DASHBOARD_CHART, PANEL, DASHBOARD_CHART.right, DASHBOARD_CHART.bottom)
const CHART = { width: chartRight - chartLeft, height: chartTop - chartBottom, centerY: (chartTop + chartBottom) / 2 }

const BARS = BARS_CHART.values.map((value, i) => {
  const [x, base] = toLocal(BARS_CHART, WINDOW, BARS_CHART.left + i * BARS_CHART.step + BARS_CHART.barWidth / 2, BARS_CHART.base)
  return { x, base, height: ((value * BARS_CHART.tall) / BARS_CHART.height) * WINDOW.height, isAccent: i === BARS_CHART.accent }
})
const BAR_WIDTH = (BARS_CHART.barWidth / BARS_CHART.width) * WINDOW.width
const BAR_DEPTH = 0.018

/** Tapa de la gráfica: su borde derecho queda fijo y el izquierdo avanza con el trazo. */
function coverTransform(entry) {
  const hidden = Math.max(MIN_SCALE, 1 - staggered(entry, 0, { start: 0.05, span: 0.85 }))
  return { translation: [chartRight - (CHART.width * hidden) / 2, CHART.centerY, 0.009], scale: [hidden, 1, 1] }
}

function barTransform({ x, base, height }, index, entry) {
  const grown = BAR_REST + (1 - BAR_REST) * staggered(entry, index, { start: 0.12 })
  return { translation: [x, base + (height * grown) / 2, 0.014], scale: [1, height * grown, 1] }
}

export function buildSystems({ textures }) {
  const slab = solid('systems-slab', 'graphite', { metallic: 0.4, roughness: 0.35 })
  const cube = createBox({ width: 0.24, height: 0.24, depth: 0.24 })
  const bar = createBox({ width: BAR_WIDTH, height: 1, depth: BAR_DEPTH })
  const barMaterial = solid('systems-bar', 'indigoSoft', { metallic: 0.1, roughness: 0.5, glow: 0.16 })
  const accentMaterial = solid('systems-bar-accent', 'emerald', { metallic: 0.1, roughness: 0.5, glow: 0.2 })

  return {
    children: [
      groupNode('svc0-panel', { rotation: quatY(-0.2), translation: [0.05, 0.12, 0] }, [
        meshNode('svc0-panel-slab', createBox({ width: 1.74, height: 1.1, depth: 0.05 }), slab, { translation: [0, 0, -0.04] }),
        meshNode('svc0-panel-face', createPlane(PANEL), screen('systems-dashboard', textures.dashboard, 0.6), { translation: [0, 0, 0.005] }),
        meshNode('svc0-chart-cover', createPlane(CHART), screen('systems-cover', textures.panelCard, 0.6), coverTransform(1)),
      ]),
      groupNode('svc0-window', { rotation: quatY(0.32), translation: [0.62, -0.42, 0.42] }, [
        meshNode('svc0-window-slab', createBox({ width: 0.96, height: 0.62, depth: 0.04 }), slab, { translation: [0, 0, -0.03] }),
        meshNode('svc0-window-face', createPlane(WINDOW), screen('systems-bars', textures.barsFrame, 0.6), { translation: [0, 0, 0.005] }),
        ...BARS.map((def, i) => meshNode(`svc0-bar-${i}`, bar, def.isAccent ? accentMaterial : barMaterial, barTransform(def, i, 1))),
      ]),
      groupNode('svc0-modules', { translation: [-0.78, -0.55, 0.3] }, [
        meshNode('svc0-cube-a', cube, solid('systems-cube-a', 'graphiteSoft', { metallic: 0.3, roughness: 0.4 }), { translation: [0, 0, 0], rotation: quatY(0.4) }),
        meshNode('svc0-cube-b', cube, solid('systems-cube-b', 'emerald', { metallic: 0.3, roughness: 0.35 }), { translation: [0.26, 0.02, 0.1], rotation: quatY(-0.3) }),
        meshNode('svc0-cube-c', cube, solid('systems-cube-c', 'indigoSoft', { metallic: 0.3, roughness: 0.4 }), { translation: [0.1, 0.27, 0.04], rotation: quatY(0.8) }),
      ]),
    ],
    animate: ({ entry }) => {
      const out = { 'svc0-chart-cover': coverTransform(entry) }
      BARS.forEach((def, i) => {
        out[`svc0-bar-${i}`] = barTransform(def, i, entry)
      })
      return out
    },
  }
}
