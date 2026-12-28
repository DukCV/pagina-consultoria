import { createBox, createCylinder, createPlane } from '../../../../engine3d/primitives.js'
import { eulerQuat, groupNode, meshNode, quatY, screen, solid } from '../../../scene3d/sceneKit.js'

/**
 * 3 · Diseño y desarrollo web: un monitor con una página, un teléfono con su versión adaptada y una
 * ventana flotante de datos. Las tres piezas se desplazan con el cursor según su profundidad: las más
 * cercanas, más; la pantalla, en sentido contrario.
 */
const PIECES = {
  'svc2-monitor': { at: [-0.05, 0.12, 0], shift: -0.016 },
  'svc2-phone': { at: [0.78, -0.22, 0.46], shift: 0.05 },
  'svc2-window': { at: [-0.82, 0.62, 0.4], shift: 0.034 },
}

export function buildWeb({ textures }) {
  const slab = solid('web-slab', 'graphite', { metallic: 0.45, roughness: 0.3 })
  const metal = solid('web-metal', 'lightGray', { metallic: 0.7, roughness: 0.3 })

  return {
    children: [
      groupNode('svc2-monitor', { translation: PIECES['svc2-monitor'].at, rotation: quatY(-0.16) }, [
        meshNode('svc2-monitor-frame', createBox({ width: 1.62, height: 1.02, depth: 0.06 }), slab, { translation: [0, 0, -0.04] }),
        meshNode('svc2-monitor-face', createPlane({ width: 1.54, height: 0.96 }), screen('web-browser', textures.browser, 0.6), { translation: [0, 0, 0.005] }),
        meshNode('svc2-monitor-neck', createCylinder({ radiusTop: 0.05, radiusBottom: 0.07, height: 0.36, radialSegments: 16 }), metal, { translation: [0, -0.7, -0.05] }),
        meshNode('svc2-monitor-base', createCylinder({ radiusTop: 0.34, radiusBottom: 0.38, height: 0.04, radialSegments: 32 }), metal, { translation: [0, -0.9, -0.03] }),
      ]),
      groupNode('svc2-phone', { translation: PIECES['svc2-phone'].at, rotation: eulerQuat(0, -0.34, 0.06) }, [
        meshNode('svc2-phone-body', createBox({ width: 0.36, height: 0.72, depth: 0.045 }), slab, { translation: [0, 0, -0.025] }),
        meshNode('svc2-phone-face', createPlane({ width: 0.32, height: 0.66 }), screen('web-phone', textures.phone, 0.6), { translation: [0, 0, 0.003] }),
      ]),
      groupNode('svc2-window', { translation: PIECES['svc2-window'].at, rotation: quatY(0.34) }, [
        meshNode('svc2-window-slab', createBox({ width: 0.74, height: 0.48, depth: 0.03 }), slab, { translation: [0, 0, -0.02] }),
        meshNode('svc2-window-face', createPlane({ width: 0.7, height: 0.44 }), screen('web-bars', textures.bars, 0.6), { translation: [0, 0, 0.003] }),
      ]),
    ],
    animate: ({ pointer, activeness }) =>
      Object.fromEntries(
        Object.entries(PIECES).map(([name, { at, shift }]) => [
          name,
          { translation: [at[0] + pointer.x * shift * activeness, at[1] - pointer.y * shift * 0.7 * activeness, at[2]] },
        ]),
      ),
  }
}
