import { createCylinder } from '../../../engine3d/primitives.js'
import { buildSceneAsset } from '../../../engine3d/sceneAsset.js'
import { createBrush } from '../../scene3d/brush.js'
import { groupNode, meshNode, screen, solid } from '../../scene3d/sceneKit.js'
import { buildCityGeometry } from './buildCityGeometry.js'
import { SHADOW_BOUNDS } from './cityLight.js'
import { createCityMaterials } from './cityMaterials.js'
import { CITY, polar } from './cityRig.js'
import { buildLogoMonument } from './logoMonument.js'
import { buildPulse } from './pulse.js'
import { createSlabSide, createSlabTop } from './sectorSlab.js'
import { facadeOfficeTexture, groundTexture } from './textures.js'
import { buildVehicleNodes } from './vehicles.js'

/**
 * Ensambla la escena 3D de la ciudad: el suelo con su plano de calles, el anillo exterior, el monumento del
 * logotipo, un grupo por distrito (losa, edificios y mobiliario, fusionados por material), los vehículos y el
 * pulso de luz que conecta el monumento con el distrito activo. Todo procedural: no descarga ningún modelo.
 * Solo para navegador (crea texturas con canvas).
 *
 * @param {{ detail?: 0 | 1 }} options `detail: 0` usa menos segmentos, adornos y vehículos y sombras más ligeras.
 * @returns {Promise<{ asset: object, stageOptions: object }>}
 */

const GROUND_TEXTURE_SIZE = { 1: 2048, 0: 1280 }
const SHADOW_MAP_SIZE = { 1: 2048, 0: 1024 }
// Las calles quedan un bordillo por debajo de las losas de los distritos
const ROAD_Y = -0.012

function buildGround(ground, detail) {
  const { radius, rimRadius, thickness } = CITY
  const radialSegments = detail >= 1 ? 128 : 64
  return [
    meshNode(
      'ground-body',
      createCylinder({ radiusTop: rimRadius, radiusBottom: rimRadius * 0.975, height: thickness, radialSegments }),
      solid('city-ground-body', '#2A2B33', { metallic: 0.35, roughness: 0.45 }),
      { translation: [0, -thickness / 2 - 0.03, 0] },
    ),
    meshNode('ground-top', createCylinder({ radiusTop: radius, radiusBottom: radius, height: 0.02, radialSegments, capBottom: false }), ground, {
      translation: [0, ROAD_Y - 0.01, 0],
    }),
  ]
}

const OUTER_RING = { radius: 13.3, width: 0.12, height: 0.08, segments: 120, gapEvery: 10 }

/** Anillo exterior esmeralda, segmentado como el dial de un instrumento: las muescas hacen visible su giro. */
function buildOuterRing(detail) {
  const { radius, width, height, segments, gapEvery } = OUTER_RING
  const brush = createBrush({ detail })
  const chord = 2 * radius * Math.sin(Math.PI / segments)
  for (let index = 0; index < segments; index += 1) {
    const angle = (index / segments) * Math.PI * 2
    const isMark = index % gapEvery === 0
    const [x, z] = polar(angle, radius)
    brush.frame([x, -0.03, z], angle, () => {
      brush.box(isMark ? 'mark' : 'ring', [0, 0, 0], [chord * (isMark ? 0.5 : 1.02), isMark ? height * 0.6 : height, width])
    })
  }
  const materials = {
    ring: solid('outer-ring', 'emerald', { metallic: 0.3, roughness: 0.42 }),
    mark: solid('outer-ring-mark', 'indigoSoft', { metallic: 0.2, roughness: 0.5 }),
  }
  return groupNode('outer-ring', {}, brush.nodes('outer-ring', materials))
}

export async function loadCityScene({ detail = 1 } = {}) {
  const tier = detail >= 1 ? 1 : 0
  // Suelo mate: la textura aporta el color y solo un mínimo de emisión para que las sombras se lean
  const ground = { ...screen('city-ground', groundTexture(GROUND_TEXTURE_SIZE[tier]), 0.05), metallic: 0, roughness: 0.82 }
  const slabSide = solid('city-slab-side', '#5B5A66', { metallic: 0.2, roughness: 0.5 })
  const materials = createCityMaterials({ facadeOffice: facadeOfficeTexture() })

  const nodes = [
    ...buildGround(ground, detail),
    buildOuterRing(detail),
    ...buildCityGeometry({ detail }).nodes(materials, (district) => [
      meshNode(`slab-top-${district}`, createSlabTop(district), ground),
      meshNode(`slab-side-${district}`, createSlabSide(district), slabSide),
    ]),
    buildLogoMonument({ detail }),
    ...buildVehicleNodes({ detail }),
    buildPulse(),
  ]
  return { asset: buildSceneAsset({ nodes }), stageOptions: { shadow: { ...SHADOW_BOUNDS, mapSize: SHADOW_MAP_SIZE[tier] } } }
}
