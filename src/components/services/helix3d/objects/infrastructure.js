import { createBox, createCylinder, createPlane, createSphere, createTube, mergeGeometries } from '../../../../engine3d/primitives.js'
import { RACK_LEDS } from '../../../scene3d/panelTextures.js'
import { curve, groupNode, matrix, meshNode, quatY, screen, solid } from '../../../scene3d/sceneKit.js'

/**
 * 2 · Infraestructura y nube: tres racks de servidores sobre una plataforma, una nube sobre ellos y
 * enlaces de datos que los conectan. Los LED de cada rack parpadean por turnos, muy suave, y la nube
 * flota de forma casi imperceptible.
 */
const RACK_FACE = { width: 0.4, height: 0.9 }
const RACKS = ['svc1-rack-left', 'svc1-rack-center', 'svc1-rack-right']
const LED_GROUPS = 2
const LED_MIN = 0.35
const CLOUD_AT = [0, 0.82, 0.1]

/** LED de un rack: filas alternas, fusionadas en una malla por turno. */
function ledGeometry(group) {
  const items = []
  for (let row = group; row < RACK_LEDS.count; row += LED_GROUPS) {
    const y = RACK_LEDS.top + row * RACK_LEDS.step
    items.push({
      geometry: createSphere({ radius: 0.0125, widthSegments: 8, heightSegments: 6 }),
      matrix: matrix({ translation: [(RACK_LEDS.x / RACK_LEDS.width - 0.5) * RACK_FACE.width, (0.5 - y / RACK_LEDS.height) * RACK_FACE.height, 0] }),
    })
  }
  return mergeGeometries(items)
}

/** Brillo (0‥1) de un turno de LED: cada rack va desfasado y los dos turnos se alternan. */
function ledLevel(time, rack, group) {
  const wave = 0.5 + 0.5 * Math.sin(time * 1.7 + rack * 2.1 + group * Math.PI)
  return LED_MIN + (1 - LED_MIN) * wave * wave
}

function buildCloud() {
  // Una nube de esferas solapadas: las cuatro «cúpulas» y una base alargada
  const puffs = [
    { at: [-0.32, 0, 0], radius: 0.2 },
    { at: [-0.08, 0.11, 0.02], radius: 0.26 },
    { at: [0.2, 0.07, 0], radius: 0.24 },
    { at: [0.44, -0.02, 0.01], radius: 0.18 },
  ]
  const items = puffs.map(({ at, radius }) => ({
    geometry: createSphere({ radius, widthSegments: 20, heightSegments: 12 }),
    matrix: matrix({ translation: at }),
  }))
  items.push({
    geometry: createSphere({ radius: 0.26, widthSegments: 20, heightSegments: 12 }),
    matrix: matrix({ translation: [0.06, -0.08, 0], scale: [1.9, 0.5, 0.9] }),
  })
  return mergeGeometries(items)
}

export function buildInfrastructure({ textures }) {
  const rackBody = createBox({ width: 0.46, height: 1.02, depth: 0.46 })
  const rackFace = createPlane(RACK_FACE)
  const body = solid('infra-body', 'graphite', { metallic: 0.5, roughness: 0.35 })
  const front = screen('infra-front', textures.rack, 0.5)
  const leds = Array.from({ length: LED_GROUPS }, (_, group) => ledGeometry(group))
  const ledMaterials = [solid('infra-led-a', 'emerald', { glow: 1.1 }), solid('infra-led-b', 'lightGray', { glow: 0.7 })]
  const rack = (name, translation, yaw, height = 1) =>
    groupNode(name, { translation, rotation: quatY(yaw), scale: [1, height, 1] }, [
      meshNode(`${name}-body`, rackBody, body),
      meshNode(`${name}-face`, rackFace, front, { translation: [0, 0, 0.235] }),
      ...leds.map((geometry, group) => meshNode(`${name}-led-${group}`, geometry, ledMaterials[group], { translation: [0, 0, 0.238] })),
    ])

  const linkMaterial = solid('infra-link', 'emerald', { glow: 0.35 })
  const link = (name, from, to) =>
    meshNode(
      name,
      createTube({ path: curve([from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + 0.12, (from[2] + to[2]) / 2 + 0.1], to], 8), radius: 0.01, radialSegments: 6 }),
      linkMaterial,
    )

  return {
    children: [
      meshNode('svc1-platform', createCylinder({ radiusTop: 1.05, radiusBottom: 1.12, height: 0.05, radialSegments: 48 }), solid('infra-platform', 'graphiteSoft', { metallic: 0.5, roughness: 0.35 }), {
        translation: [0, -0.62, 0],
      }),
      rack('svc1-rack-left', [-0.6, -0.1, 0.05], 0.4),
      rack('svc1-rack-right', [0.6, -0.1, 0.05], -0.4),
      rack('svc1-rack-center', [0, -0.02, 0.22], 0, 1.12),
      meshNode('svc1-cloud', buildCloud(), solid('infra-cloud', 'lightGray', { metallic: 0, roughness: 0.8 }), {
        translation: CLOUD_AT,
      }),
      link('svc1-link-left', [-0.18, 0.7, 0.1], [-0.6, 0.48, 0.1]),
      link('svc1-link-center', [0, 0.62, 0.1], [0, 0.58, 0.22]),
      link('svc1-link-right', [0.22, 0.7, 0.1], [0.6, 0.48, 0.1]),
    ],
    animate: ({ time }) => {
      const out = { 'svc1-cloud': { translation: [CLOUD_AT[0], CLOUD_AT[1] + Math.sin(time * 0.7) * 0.016, CLOUD_AT[2]] } }
      RACKS.forEach((name, rack) => {
        for (let group = 0; group < LED_GROUPS; group += 1) out[`${name}-led-${group}`] = { exposure: ledLevel(time, rack, group) }
      })
      return out
    },
  }
}
