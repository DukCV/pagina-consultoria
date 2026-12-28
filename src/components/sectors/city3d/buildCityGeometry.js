import { createBrush } from '../../scene3d/brush.js'
import { groupNode } from '../../scene3d/sceneKit.js'
import { LOT_PAINTERS } from './district/index.js'
import { DISTRICTS, createLots } from './cityRig.js'
import { paintDistrictProps, paintPlaza } from './props.js'

export const districtNodeName = (district) => `district-${district}`

/**
 * Geometría estática de la ciudad: un pincel por distrito (sus lotes y su mobiliario) y otro para la plaza;
 * cada pincel fusiona por capa (ver `cityMaterials.js`). Los distritos son grupos independientes para que el
 * runtime eleve e ilumine el que está activo. Pura (sin DOM ni WebGL), así que se puede medir en pruebas. El
 * monumento del logotipo y los vehículos son nodos propios porque se animan.
 *
 * @param {{ detail?: 0 | 1 }} options `detail: 0` reduce segmentos y adornos (nivel `balanced`).
 */
export function buildCityGeometry({ detail = 1 } = {}) {
  const plaza = createBrush({ detail })
  paintPlaza(plaza)

  const districts = DISTRICTS.map(() => createBrush({ detail }))
  for (const lot of createLots()) {
    const paint = LOT_PAINTERS[lot.kind]
    if (!paint) throw new Error(`No hay pintor para el lote «${lot.kind}» (${lot.id})`)
    const brush = districts[lot.district]
    brush.frame(lot.center, lot.yaw, () => paint(brush, lot))
  }
  districts.forEach((brush, district) => paintDistrictProps(brush, district))

  return {
    vertexCount: () => [plaza, ...districts].reduce((total, brush) => total + brush.vertexCount(), 0),
    /** Nodos de la plaza y un grupo por distrito; `districtBase(i)` añade nodos propios (la losa) a cada grupo. */
    nodes: (materials, districtBase = () => []) => [
      ...plaza.nodes('plaza', materials),
      ...districts.map((brush, district) => {
        const name = districtNodeName(district)
        return groupNode(name, {}, [...districtBase(district), ...brush.nodes(name, materials)])
      }),
    ],
  }
}
