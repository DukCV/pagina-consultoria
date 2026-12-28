import { useCallback, useEffect, useRef } from 'react'
import {
  HERO_PROTAGONIST_STATEMENT,
  HERO_SERVICES,
  HERO_SERVICES_TOTAL_LABEL,
} from '../../constants/heroServicesData'
import { useGraphicsQuality } from '../../context/graphicsQuality'
import { useHeroSlider } from '../../hooks/useHeroSlider'
import { useSpatialParallax } from '../../hooks/useSpatialParallax'
import HeroSceneViewport from './HeroSceneViewport'
import HeroServiceActions from './HeroServiceActions'
import HeroServiceTabs from './HeroServiceTabs'
import HeroServiceTitle from './HeroServiceTitle'

const CONTROL_CLASS =
  'inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-white/65 transition-colors duration-200 hover:bg-white/8 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B5F44A]'

/**
 * Hero Banner inmersivo a pantalla completa de Overlayer.
 * Ocupa la ventana completa (100vw × 100svh) y se extiende por debajo del header transparente.
 * Lienzo de carbón profundo sin veladuras: el color queda para la escena, el nombre de la
 * especialidad y el progreso.
 */
export default function HeroBanner({
  isReady = true,
  prefersReducedMotion = false,
}) {
  const heroStageRef = useRef(null)

  const {
    activeIndex,
    prevIndex,
    direction,
    transitionId,
    isManuallyPaused,
    announcePolite,
    progressBarRef,
    goToSlide,
    goNext,
    goPrev,
    toggleManualPause,
    setIsPointerInside,
    setIsKeyboardInside,
  } = useHeroSlider({
    totalSlides: HERO_SERVICES.length,
    isReady,
    prefersReducedMotion,
  })

  // Nivel de calidad gráfica (full → balanced → static), decidido para toda la página por el proveedor
  const graphics = useGraphicsQuality()
  const { markSceneChange } = graphics

  // Cada cambio de diapositiva monta una escena nueva: ese tirón no debe contar como lentitud
  useEffect(() => {
    markSceneChange()
  }, [transitionId, markSceneChange])

  const {
    motionSensorState,
    requestMotionSensor,
    pointerHandlers,
    touchHandlers,
  } = useSpatialParallax({
    containerRef: heroStageRef,
    disabled: prefersReducedMotion || graphics.level === 'static',
    onSwipeNext: goNext,
    onSwipePrev: goPrev,
  })

  const activeService = HERO_SERVICES[activeIndex]

  const handleSliderKeyDown = useCallback(
    (event) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault()
        goNext()
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        goPrev()
      } else if (event.key === 'Home') {
        event.preventDefault()
        goToSlide(0)
      } else if (event.key === 'End') {
        event.preventDefault()
        goToSlide(HERO_SERVICES.length - 1)
      }
    },
    [goNext, goPrev, goToSlide],
  )

  return (
    <section
      aria-roledescription="carrusel"
      aria-label="Especialidades tecnológicas líderes de Overlayer"
      onKeyDown={handleSliderKeyDown}
      onFocusCapture={(e) => {
        // El foco que deja un clic no cuenta: al retirar el cursor el recorrido debe continuar
        if (e.target.matches(':focus-visible')) setIsKeyboardInside(true)
      }}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setIsKeyboardInside(false)
        }
      }}
      data-ready={isReady ? 'true' : 'false'}
      data-ov-quality={graphics.level}
      data-ov-quality-reason={graphics.reason}
      className="ov-hero relative flex w-full flex-1 flex-col bg-(--ov-ink)"
      style={{
        opacity: isReady ? 1 : 0,
        transition: prefersReducedMotion
          ? 'opacity 280ms ease-out'
          : 'opacity 680ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      {/* Escenario a pantalla completa (100vw × 100svh, incluida la franja bajo el header) */}
      <div
        ref={heroStageRef}
        data-ov-hero-stage=""
        onPointerMove={pointerHandlers.onPointerMove}
        onPointerLeave={pointerHandlers.onPointerLeave}
        className="ov-hero-stage relative isolate flex w-full flex-1 flex-col justify-between overflow-hidden text-[#DADDD8]"
      >
        {/* Región accesible para lectores de pantalla al cambiar manualmente de especialidad */}
        <div className="sr-only" aria-live={announcePolite ? 'polite' : 'off'}>
          {`${HERO_PROTAGONIST_STATEMENT.fullText} ${activeService.title} (${activeService.indexLabel} de ${HERO_SERVICES_TOTAL_LABEL})`}
        </div>

        {/* ===================================================================
            COMPOSICIÓN PRINCIPAL ALINEADA CON LA RETÍCULA DEL HEADER
        =================================================================== */}
        <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-center px-5 py-4 sm:px-8 sm:py-6 lg:px-12 lg:py-4 xl:px-16">
          <div className="grid grid-cols-1 items-center gap-3 sm:gap-5 lg:grid-cols-12 lg:gap-8">
            {/* JERARQUÍA TIPOGRÁFICA PROTAGONISTA */}
            <div className="relative z-10 flex flex-col items-start lg:col-span-5">
              {/* Permanece inmóvil: al cambiar de especialidad solo se relevan su nombre y el contador */}
              <h1 className="select-none text-[2.3rem] leading-[0.95] font-extrabold tracking-[-0.035em] text-white uppercase sm:text-[3.25rem] lg:text-[3.7rem] xl:text-[4.35rem]">
                <span className="block">{HERO_PROTAGONIST_STATEMENT.leadLine}</span>
                <span className="mt-1 block">{HERO_PROTAGONIST_STATEMENT.emphasisLine}</span>
              </h1>

              {/* Especialidad activa del slider (altura estable para evitar desplazamientos) */}
              <div
                onPointerEnter={() => setIsPointerInside(true)}
                onPointerLeave={() => setIsPointerInside(false)}
                className="mt-6 min-h-[88px] w-full sm:mt-9 sm:min-h-[108px] lg:min-h-[132px]"
              >
                <HeroServiceTitle
                  service={activeService}
                  previousService={
                    prefersReducedMotion || prevIndex === null ? null : HERO_SERVICES[prevIndex]
                  }
                  transitionId={transitionId}
                />
              </div>

              {/* Acciones de la especialidad activa: Saber más · Contáctanos */}
              <HeroServiceActions
                service={activeService}
                onInteractionChange={setIsPointerInside}
              />
            </div>

            {/* ESCENARIO TRIDIMENSIONAL INTERACTIVO */}
            <div className="relative z-10 lg:col-span-7">
              <HeroSceneViewport
                services={HERO_SERVICES}
                activeIndex={activeIndex}
                prevIndex={prevIndex}
                direction={direction}
                transitionId={transitionId}
                isReady={isReady}
                prefersReducedMotion={prefersReducedMotion}
                touchHandlers={touchHandlers}
                onInteractionChange={setIsPointerInside}
              />
            </div>
          </div>
        </div>

        {/* Barra inferior: selector de especialidad, progreso y controles, separados del hero por una sola línea */}
        <div
          onPointerEnter={() => setIsPointerInside(true)}
          onPointerLeave={() => setIsPointerInside(false)}
          className="relative z-20 pb-[env(safe-area-inset-bottom)]"
        >
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-(--ov-ink-line)" />
          <div className="relative mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-3 px-5 sm:flex-nowrap sm:px-8 lg:gap-8 lg:px-12 xl:px-16">
            <HeroServiceTabs
              services={HERO_SERVICES}
              activeIndex={activeIndex}
              onSelect={goToSlide}
              progressBarRef={progressBarRef}
              prefersReducedMotion={prefersReducedMotion}
            />

            {/* Controles accesibles: Sensor 3D opcional en móvil, Anterior, Pausa/Reanudar y Siguiente */}
            <div className="-mr-2.5 ml-auto flex shrink-0 items-center gap-0.5">
              {!prefersReducedMotion && motionSensorState === 'prompt' && (
                <button
                  type="button"
                  onClick={requestMotionSensor}
                  aria-label="Activar inclinación 3D con sensores de movimiento"
                  className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-white/20 px-3 text-[12px] font-medium text-white transition-colors duration-200 hover:bg-white/8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B5F44A]"
                >
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-[#B5F44A]"
                  />
                  <span>Sensor 3D</span>
                </button>
              )}

              <button
                type="button"
                onClick={goPrev}
                aria-label="Especialidad anterior"
                className={CONTROL_CLASS}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path
                    d="M12.5 4.5L7 10L12.5 15.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              {!prefersReducedMotion && (
                <button
                  type="button"
                  onClick={toggleManualPause}
                  aria-pressed={isManuallyPaused}
                  aria-label={
                    isManuallyPaused
                      ? 'Reanudar recorrido automático'
                      : 'Pausar recorrido automático'
                  }
                  className={CONTROL_CLASS}
                >
                  {isManuallyPaused ? (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      className="h-3.5 w-3.5 translate-x-[0.5px]"
                      fill="currentColor"
                    >
                      <path d="M6.5 4.8L15 10L6.5 15.2V4.8Z" />
                    </svg>
                  ) : (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      className="h-3.5 w-3.5"
                      fill="currentColor"
                    >
                      <rect x="5.5" y="4.5" width="3" height="11" rx="1" />
                      <rect x="11.5" y="4.5" width="3" height="11" rx="1" />
                    </svg>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={goNext}
                aria-label="Siguiente especialidad"
                className={CONTROL_CLASS}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path
                    d="M7.5 4.5L13 10L7.5 15.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
