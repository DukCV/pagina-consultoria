import { SECTORS_SECTION_ID } from '../../constants/sectionIds'
import { SECTORS_INTRO } from '../../constants/sectorsContent'

export const SECTORS_TITLE_ID = `${SECTORS_SECTION_ID}-titulo`

/** Frase de presentación: junto al título o, en móvil, bajo la pantalla (arriba no cabe con la tarjeta). */
export function SectorsLead() {
  return <p className="ov-sec-text">{SECTORS_INTRO.intro}</p>
}

/** Encabezado de la sección: se pinta de inmediato, sin esperar a la escena 3D. */
export default function SectorsIntro({ showLead }) {
  return (
    <div className="ov-sec-intro">
      <h2 id={SECTORS_TITLE_ID} className="ov-sec-heading">
        {SECTORS_INTRO.title}
      </h2>
      <p className="ov-sec-lede">{SECTORS_INTRO.subtitle}</p>
      {showLead && <SectorsLead />}
    </div>
  )
}
