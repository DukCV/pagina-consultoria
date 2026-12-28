import { createBox, createCylinder, createGear, createPlane, createTorus } from '../../../../engine3d/primitives.js'
import { composeQuat, groupNode, line, meshNode, quatX, quatY, screen, solid, uprightTilt } from '../../../scene3d/sceneKit.js'

/**
 * 4 · Mantenimiento y actualización: una plataforma en tres capas separadas (interfaz, módulos y
 * motor) unidas por pilares, con engranajes entre ellas y módulos nuevos alrededor. Las capas se separan
 * y se contraen un poco en vertical, a ritmo lento, y los pilares las acompañan.
 */
const SLAB = { width: 1.3, depth: 1.3, height: 0.06 }
const LAYERS = [0.58, 0.1, -0.38]
const ORBIT_RADIUS = 0.98
const ORBIT_MODULES = 3
const PILLARS = 4
const TILT = 0.42
const GEAR_Y = (LAYERS[1] + LAYERS[2]) / 2 + 0.02
const PILLAR_HEIGHT = LAYERS[0] - LAYERS[2]
const BREATH = { travel: 0.032, speed: 0.75 } // recorrido de cada capa exterior y ritmo (rad/s)

export function buildMaintenance({ textures }) {
  const slabGeometry = createBox({ width: SLAB.width, height: SLAB.height, depth: SLAB.depth })
  const moduleGeometry = createBox({ width: 0.15, height: 0.15, depth: 0.15 })
  const pillar = createCylinder({ radiusTop: 0.015, radiusBottom: 0.015, height: PILLAR_HEIGHT, radialSegments: 8 })
  const corner = (SLAB.width / 2) * 0.84
  const diamond = quatY(Math.PI / 4)
  const pillarMaterial = solid('maint-pillar', 'lightGray', { metallic: 0.7, roughness: 0.3 })

  const modules = Array.from({ length: ORBIT_MODULES }, (_, i) =>
    meshNode(
      `svc3-module-${i}`,
      moduleGeometry,
      solid(`maint-module-${i}`, ['emerald', 'indigoSoft', 'lightGray'][i], { metallic: 0.3, roughness: 0.35 }),
      { translation: [ORBIT_RADIUS, LAYERS[1], 0] },
    ),
  )

  return {
    children: [
      groupNode('svc3-tilt', { rotation: quatX(TILT) }, [
        meshNode('svc3-slab-top', slabGeometry, solid('maint-top', 'indigoSoft', { metallic: 0.4, roughness: 0.3 }), { translation: [0, LAYERS[0], 0], rotation: diamond }),
        meshNode(
          'svc3-top-face',
          createPlane({ width: 1.2, height: 1.2 }),
          screen('maint-modules', textures.modules, 0.45),
          { translation: [0, LAYERS[0] + 0.032, 0], rotation: composeQuat(quatY(Math.PI / 4), quatX(-Math.PI / 2)) },
        ),
        meshNode('svc3-slab-mid', slabGeometry, solid('maint-mid', 'graphiteSoft', { metallic: 0.4, roughness: 0.35 }), { translation: [0, LAYERS[1], 0], rotation: diamond }),
        meshNode('svc3-slab-bottom', slabGeometry, solid('maint-bottom', 'graphite', { metallic: 0.5, roughness: 0.35 }), { translation: [0, LAYERS[2], 0], rotation: diamond }),
        meshNode('svc3-ring', createTorus({ radius: 0.78, tube: 0.005, radialSegments: 6, tubularSegments: 72 }), line('maint-ring', 'emerald', 0.4), { translation: [0, LAYERS[2] + 0.04, 0] }),
        ...[
          [corner, 0],
          [-corner, 0],
          [0, corner],
          [0, -corner],
        ].map(([x, z], i) =>
          meshNode(`svc3-pillar-${i}`, pillar, pillarMaterial, { translation: [x, (LAYERS[0] + LAYERS[2]) / 2, z] }),
        ),
        meshNode('svc3-gear-a', createGear({ teeth: 14, outerRadius: 0.36, thickness: 0.09, boreRadius: 0.07 }), solid('maint-gear-a', 'lightGray', { metallic: 0.75, roughness: 0.3 }), { translation: [-0.1, GEAR_Y, 0] }),
        meshNode('svc3-gear-b', createGear({ teeth: 10, outerRadius: 0.25, thickness: 0.09, boreRadius: 0.05 }), solid('maint-gear-b', 'emerald', { metallic: 0.6, roughness: 0.3 }), { translation: [0.38, GEAR_Y, 0.05] }),
        ...modules,
      ]),
    ],
    animate: ({ time, yaw }) => {
      const spread = Math.sin(time * BREATH.speed) * BREATH.travel
      const stretch = 1 + (2 * spread) / PILLAR_HEIGHT
      const out = {
        'svc3-tilt': { rotation: uprightTilt(TILT, yaw) },
        'svc3-slab-top': { translation: [0, LAYERS[0] + spread, 0] },
        'svc3-top-face': { translation: [0, LAYERS[0] + 0.032 + spread, 0] },
        'svc3-slab-bottom': { translation: [0, LAYERS[2] - spread, 0] },
        'svc3-ring': { translation: [0, LAYERS[2] + 0.04 - spread, 0] },
        // Los engranajes engranan en sentidos opuestos
        'svc3-gear-a': { rotation: quatY(time * 0.25) },
        'svc3-gear-b': { rotation: quatY(-time * 0.35 + 0.2) },
      }
      for (let i = 0; i < PILLARS; i += 1) out[`svc3-pillar-${i}`] = { scale: [1, stretch, 1] }
      for (let i = 0; i < ORBIT_MODULES; i += 1) {
        const angle = time * 0.12 + (i * Math.PI * 2) / ORBIT_MODULES
        out[`svc3-module-${i}`] = {
          translation: [Math.cos(angle) * ORBIT_RADIUS, LAYERS[1], Math.sin(angle) * ORBIT_RADIUS],
          rotation: quatY(angle),
        }
      }
      return out
    },
  }
}
