/**
 * Selector de especialidad: número y nombre sobre una franja limpia, sin cajas. La línea lima de la
 * pestaña activa se apoya en el filete superior y la escribe el reloj del slider (`progressBarRef`),
 * de modo que barra y cambio automático van exactamente a la par.
 */
export default function HeroServiceTabs({
  services,
  activeIndex,
  onSelect,
  progressBarRef,
  prefersReducedMotion,
}) {
  return (
    <div
      role="group"
      aria-label="Seleccionar especialidad tecnológica"
      className="grid min-w-[180px] flex-1 gap-x-1.5 sm:gap-x-2 lg:gap-x-6"
      style={{ gridTemplateColumns: `repeat(${services.length}, minmax(0, 1fr))` }}
    >
      {services.map((service, index) => {
        const isActive = index === activeIndex
        return (
          <button
            key={service.id}
            type="button"
            onClick={() => onSelect(index)}
            aria-current={isActive ? 'true' : undefined}
            className={`relative flex min-h-12 cursor-pointer flex-col justify-center gap-1 text-left transition-colors duration-250 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#B5F44A] lg:min-h-[84px] lg:justify-start lg:pt-5 lg:pb-4 ${
              isActive ? 'text-white' : 'text-white/55 hover:text-white/85'
            }`}
          >
            <span className="text-[13px] font-medium tracking-[0.06em] tabular-nums lg:text-xs">
              {service.indexLabel}
            </span>{' '}
            <span className="sr-only text-[13px] leading-[1.25] font-medium lg:not-sr-only">
              {service.navLabel ?? service.title}
            </span>

            {isActive && (
              <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-white/18">
                <span
                  ref={progressBarRef}
                  data-ov-progress=""
                  className="block h-full w-full origin-left bg-[#B5F44A]"
                  style={{ transform: prefersReducedMotion ? 'scaleX(1)' : 'scaleX(0)' }}
                />
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
