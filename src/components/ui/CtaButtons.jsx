/** Flecha de los botones de acción: avanza unos píxeles al pasar el cursor (estilos en index.css). */
export function ArrowIcon({ className = '' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className={`ov-cta__arrow h-[18px] w-[18px] ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 10h11.5M10.5 5l5 5-5 5" />
    </svg>
  )
}

/**
 * Botón secundario transparente con borde fino. Es un enlace si recibe `href` y un botón en caso
 * contrario. Estilos en index.css (`ov-cta`).
 */
export function GhostCta({ href, label, ariaLabel, onClick }) {
  const content = (
    <>
      <span>{label}</span>
      <ArrowIcon />
    </>
  )
  const className = 'ov-cta ov-cta--ghost'

  return href ? (
    <a href={href} onClick={onClick} aria-label={ariaLabel} className={className}>
      {content}
    </a>
  ) : (
    <button type="button" onClick={onClick} aria-label={ariaLabel} className={className}>
      {content}
    </button>
  )
}

/** Botón principal: lima sólido con texto negro. */
export function PrimaryCta({ href, label, ariaLabel, onClick }) {
  return (
    <a href={href} onClick={onClick} aria-label={ariaLabel} className="ov-cta ov-cta--primary">
      <span>{label}</span>
      <ArrowIcon />
    </a>
  )
}
