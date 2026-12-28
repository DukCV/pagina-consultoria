import { SERVICES_SECTION_ID } from '../../constants/sectionIds'
import { SECTORS_LINK_LABEL } from '../../constants/sectorsContent'
import { SERVICES } from '../../constants/servicesContent'
import { followServiceLink } from '../../utils/serviceFocus'

const SERVICES_HREF = `#${SERVICES_SECTION_ID}`

/**
 * Texto de la diapositiva visible y enlace al servicio que la resuelve. `phase` (`idle` | `leaving` |
 * `entering`) lo gobierna el slider para sincronizarlo con el giro de la plataforma. Solo se animan `opacity`
 * y `transform`; el texto vive en el DOM, no en la escena 3D, para que sea nítido, seleccionable y accesible.
 */
export default function SlideContent({ slide, phase }) {
  const service = SERVICES.find(({ id }) => id === slide.serviceId)
  return (
    <div className="ov-slide" data-phase={phase}>
      <h3 className="ov-slide__title">{slide.title}</h3>
      <p className="ov-slide__desc">{slide.description}</p>
      <a
        href={SERVICES_HREF}
        aria-label={`${SECTORS_LINK_LABEL}: ${service.title}`}
        className="ov-slide__link"
        onClick={(event) => followServiceLink(event, SERVICES_HREF, slide.serviceId)}
      >
        {SECTORS_LINK_LABEL}
        <span aria-hidden="true" className="ov-slide__arrow">
          →
        </span>
      </a>
    </div>
  )
}
