import { useLayoutEffect, useRef, useState } from 'react'
import { HERO_ACTIONS } from '../../constants/heroServicesData'
import { followSectionLink } from '../../utils/followSectionLink'
import { PrimaryCta } from '../ui/CtaButtons'
import SwapMask from '../ui/SwapMask'

// Mismos tiempo y curva que el relevo del texto (`--ov-swap-time` en services.css)
const SWAP_TIMING = { duration: 800, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }

/** El botón se desliza a su nueva altura cuando el texto cambia de número de líneas, en lugar de saltar. */
function useSmoothOffset(ref, isAnimated) {
  const previousTopRef = useRef(null)
  useLayoutEffect(() => {
    const element = ref.current
    const top = element.offsetTop
    const delta = previousTopRef.current === null ? 0 : previousTopRef.current - top
    previousTopRef.current = top
    if (delta !== 0 && isAnimated) element.animate([{ transform: `translateY(${delta}px)` }, { transform: 'none' }], SWAP_TIMING)
  })
}

/**
 * Presentación comercial del servicio protagonista: título, descripción y llamada a la acción. El texto vive en
 * el DOM (no en la escena 3D) para que sea nítido, seleccionable y accesible. Título y párrafo se relevan tras
 * una máscara vertical, a la vez que gira la hélice; el enlace no se remonta, así que conserva el foco.
 */
export default function ServiceCard({ service, isAnimated }) {
  const contactHref = HERO_ACTIONS.contact.href
  const ctaRef = useRef(null)
  const [swap, setSwap] = useState({ service, previous: null, id: 0 })
  if (swap.service !== service) setSwap({ service, previous: isAnimated ? swap.service : null, id: swap.id + 1 })
  useSmoothOffset(ctaRef, isAnimated)

  return (
    <div className="ov-svc-card">
      <h3 className="ov-svc-title ov-swap">
        <SwapMask current={service.title} previous={swap.previous?.title} transitionId={swap.id} />
      </h3>
      <p className="ov-svc-desc ov-swap">
        <SwapMask current={service.description} previous={swap.previous?.description} transitionId={swap.id} />
      </p>
      <div ref={ctaRef} className="ov-svc-card__cta">
        <PrimaryCta
          href={contactHref}
          label={service.cta}
          ariaLabel={`${service.cta}: ${service.title}`}
          onClick={(event) => followSectionLink(event, contactHref)}
        />
      </div>
    </div>
  )
}
