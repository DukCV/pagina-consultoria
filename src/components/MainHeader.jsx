import { forwardRef, useCallback, useEffect, useRef, useState } from 'react'
import {
  NAVIGATION_ITEMS,
  TRANSITION_TIMINGS,
} from '../constants/brandTheme'
import { useGraphicsQuality } from '../context/graphicsQuality'
import { useActiveSection } from '../hooks/useActiveSection'
import { useIsScrolled } from '../hooks/useIsScrolled'
import OverlayerBrandLogo from './OverlayerBrandLogo'

// Las opciones de navegación que son enlaces apuntan a secciones con su mismo id: se resalta la que se está leyendo
const SPY_SECTION_IDS = NAVIGATION_ITEMS.filter((item) => item.variant === 'link').map((item) => item.id)

/**
 * Header principal de Overlayer.
 * Integra el logotipo recibido desde la transición compartida y presenta las cuatro
 * opciones oficiales de navegación con entrada escalonada, microinteracciones discretas,
 * adaptación responsive completa y soporte total de teclado y accesibilidad.
 */
const MainHeader = forwardRef(function MainHeader(
  {
    isLogoVisible = false,
    isRevealed = false,
    isInteractive = false,
    prefersReducedMotion = false,
  },
  logoRef,
) {
  const [activeId, setActiveId] = useState(null)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const headerContainerRef = useRef(null)
  const mobileToggleRef = useRef(null)
  const isScrolled = useIsScrolled()
  const { level } = useGraphicsQuality()
  const visibleSectionId = useActiveSection(SPY_SECTION_IDS)
  const lastVisibleSectionRef = useRef(null)

  // Al entrar o salir de una sección, la navegación resalta (o deja de resaltar) su opción
  useEffect(() => {
    if (lastVisibleSectionRef.current === visibleSectionId) return
    lastVisibleSectionRef.current = visibleSectionId
    setActiveId(visibleSectionId)
  }, [visibleSectionId])

  // Sincroniza estado activo inicial si existiera un hash válido en la URL
  useEffect(() => {
    const syncFromHash = () => {
      const currentHash = window.location.hash
      const matched = NAVIGATION_ITEMS.find((item) => item.href === currentHash)
      if (matched) setActiveId(matched.id)
    }
    syncFromHash()
    window.addEventListener('hashchange', syncFromHash)
    return () => window.removeEventListener('hashchange', syncFromHash)
  }, [])

  // Cierra el menú móvil al ampliar la ventana a tableta/escritorio
  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 768px)')
    const handleViewportChange = (e) => {
      if (e.matches) setIsMobileMenuOpen(false)
    }
    mediaQuery.addEventListener('change', handleViewportChange)
    return () => mediaQuery.removeEventListener('change', handleViewportChange)
  }, [])

  // Cierra el menú móvil con Escape o clic fuera del header
  useEffect(() => {
    if (!isMobileMenuOpen) return undefined

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsMobileMenuOpen(false)
        mobileToggleRef.current?.focus()
      }
    }

    const handlePointerDownOutside = (event) => {
      if (
        headerContainerRef.current &&
        !headerContainerRef.current.contains(event.target)
      ) {
        setIsMobileMenuOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('pointerdown', handlePointerDownOutside)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('pointerdown', handlePointerDownOutside)
    }
  }, [isMobileMenuOpen])

  const handleNavClick = useCallback((event, item) => {
    const targetSection = document.querySelector(item.href)
    setActiveId(item.id)
    setIsMobileMenuOpen(false)

    // Si la sección aún no se ha desarrollado, actualiza el hash limpiamente sin saltos bruscos
    if (!targetSection) {
      event.preventDefault()
      window.history.replaceState(null, '', item.href)
    }
  }, [])

  const handleBrandClick = useCallback((event) => {
    event.preventDefault()
    setActiveId(null)
    setIsMobileMenuOpen(false)
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname)
    }
  }, [])

  const transitionEase = 'cubic-bezier(0.22, 1, 0.36, 1)'

  return (
    <header
      ref={headerContainerRef}
      inert={!isInteractive || undefined}
      aria-hidden={!isInteractive || undefined}
      data-scrolled={isScrolled ? 'true' : 'false'}
      className={`sticky top-0 z-40 w-full shrink-0 border-b pt-[env(safe-area-inset-top)] transition-[background-color,border-color] duration-300 ease-out ${
        // Transparente sobre el hero; al desplazarse, carbón translúcido (casi opaco si el nivel gráfico evita el desenfoque)
        isScrolled || isMobileMenuOpen
          ? level === 'full'
            ? 'border-(--ov-ink-line) bg-(--ov-ink)/88 backdrop-blur-[12px]'
            : 'border-(--ov-ink-line) bg-(--ov-ink)/96'
          : 'border-transparent'
      } ${isInteractive ? 'pointer-events-auto' : 'pointer-events-none select-none'}`}
    >
      <div className="mx-auto flex h-[75px] max-w-[1440px] items-center justify-between px-5 sm:h-[81px] sm:px-8 lg:h-[85px] lg:px-12 xl:px-16">
        {/* Logotipo de Overlayer a la izquierda */}
        <a
          href="#"
          onClick={handleBrandClick}
          aria-label="Overlayer — Ir al inicio"
          className="group/brand inline-flex shrink-0 items-center rounded-sm py-1 focus-visible:outline-2 focus-visible:outline-offset-6 focus-visible:outline-[#B5F44A]"
        >
          <OverlayerBrandLogo
            ref={logoRef}
            isVisible={isLogoVisible}
            className="h-auto w-[112px] sm:w-[126px] lg:w-[142px]"
          />
        </a>

        {/* Navegación horizontal en escritorio y tabletas */}
        <nav aria-label="Navegación principal" className="hidden md:block">
          <ul className="flex items-center gap-6 lg:gap-9">
            {NAVIGATION_ITEMS.map((item, index) => {
              const isActive = activeId === item.id
              const isCta = item.variant === 'cta'
              const staggerDelayMs = prefersReducedMotion
                ? 0
                : index * TRANSITION_TIMINGS.navStaggerMs

              const itemRevealStyle = {
                opacity: isRevealed ? 1 : 0,
                transform:
                  prefersReducedMotion || isRevealed
                    ? 'translate3d(0, 0px, 0)'
                    : 'translate3d(0, -10px, 0)',
                transition: prefersReducedMotion
                  ? 'opacity 260ms ease-out'
                  : `opacity 500ms ${transitionEase} ${staggerDelayMs}ms, transform 540ms ${transitionEase} ${staggerDelayMs}ms`,
              }

              if (isCta) {
                return (
                  <li key={item.id} style={itemRevealStyle} className="ml-1 lg:ml-2">
                    <a
                      href={item.href}
                      onClick={(e) => handleNavClick(e, item)}
                      aria-current={isActive ? 'true' : undefined}
                      className={`inline-flex items-center rounded-lg border px-5 py-2.5 text-[14px] font-medium tracking-[0.01em] text-white transition-colors duration-250 lg:px-6 lg:text-[14.5px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B5F44A] ${
                        isActive
                          ? 'border-white/45 bg-white/10'
                          : 'border-white/24 hover:border-white/45 hover:bg-white/8'
                      }`}
                    >
                      {item.label}
                    </a>
                  </li>
                )
              }

              return (
                <li key={item.id} style={itemRevealStyle}>
                  <a
                    href={item.href}
                    onClick={(e) => handleNavClick(e, item)}
                    aria-current={isActive ? 'true' : undefined}
                    className={`group relative inline-flex items-center gap-1.5 py-2 text-[14.5px] font-medium tracking-[0.015em] transition-colors duration-250 lg:text-[15px] focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-6 focus-visible:outline-[#B5F44A] ${
                      isActive
                        ? 'text-white'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    <span>{item.label}</span>

                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-x-0 bottom-0.5 h-[2px] origin-left transition-transform duration-300 ease-out ${
                        isActive
                          ? 'scale-x-100 bg-[#B5F44A]'
                          : 'scale-x-0 bg-white/45 group-hover:scale-x-100 group-focus-visible:scale-x-100'
                      }`}
                    />
                  </a>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* Botón compacto accesible para dispositivos móviles */}
        <div
          className="md:hidden"
          style={{
            opacity: isRevealed ? 1 : 0,
            transform:
              prefersReducedMotion || isRevealed
                ? 'translate3d(0, 0px, 0)'
                : 'translate3d(0, -8px, 0)',
            transition: prefersReducedMotion
              ? 'opacity 260ms ease-out'
              : `opacity 480ms ${transitionEase} 60ms, transform 520ms ${transitionEase} 60ms`,
          }}
        >
          <button
            ref={mobileToggleRef}
            type="button"
            onClick={() => setIsMobileMenuOpen((open) => !open)}
            aria-expanded={isMobileMenuOpen}
            aria-controls="overlayer-mobile-nav"
            aria-label={
              isMobileMenuOpen
                ? 'Cerrar menú de navegación'
                : 'Abrir menú de navegación'
            }
            className="inline-flex h-11 cursor-pointer items-center gap-2.5 rounded-lg border border-white/24 px-3.5 text-[13px] font-medium text-white transition-colors duration-250 hover:border-white/45 hover:bg-white/8 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B5F44A]"
          >
            <span>Menú</span>
            <span aria-hidden="true" className="relative flex h-3.5 w-4 flex-col justify-center">
              <span
                className={`absolute h-[1.5px] w-4 bg-current transition-transform duration-300 ease-out ${
                  isMobileMenuOpen ? 'translate-y-0 rotate-45' : '-translate-y-[4px]'
                }`}
              />
              <span
                className={`absolute h-[1.5px] bg-current transition-all duration-300 ease-out ${
                  isMobileMenuOpen
                    ? 'w-4 translate-y-0 -rotate-45'
                    : 'right-0 w-2.5 translate-y-[4px]'
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      {/* Panel desplegable móvil */}
      <div
        id="overlayer-mobile-nav"
        aria-hidden={!isMobileMenuOpen}
        inert={!isMobileMenuOpen || undefined}
        className={`absolute inset-x-0 top-full overflow-hidden md:hidden transition-all duration-300 ease-out ${
          isMobileMenuOpen
            ? 'pointer-events-auto visible translate-y-0 opacity-100'
            : 'pointer-events-none invisible -translate-y-2 opacity-0'
        }`}
      >
        <nav
          aria-label="Navegación móvil"
          className="border-b border-(--ov-ink-line) bg-(--ov-ink) px-5 py-5 sm:px-8"
        >
          <ul className="flex flex-col divide-y divide-white/8">
            {NAVIGATION_ITEMS.map((item) => {
              const isActive = activeId === item.id
              const isCta = item.variant === 'cta'

              if (isCta) {
                return (
                  <li key={item.id} className="pt-4">
                    <a
                      href={item.href}
                      onClick={(e) => handleNavClick(e, item)}
                      aria-current={isActive ? 'true' : undefined}
                      className="group flex w-full items-center justify-between rounded-lg bg-[#B5F44A] px-4 py-3.5 text-[15px] font-semibold text-(--ov-ink) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      <span>{item.label}</span>
                      <span
                        aria-hidden="true"
                        className="transition-transform duration-250 group-hover:translate-x-1"
                      >
                        →
                      </span>
                    </a>
                  </li>
                )
              }

              return (
                <li key={item.id}>
                  <a
                    href={item.href}
                    onClick={(e) => handleNavClick(e, item)}
                    aria-current={isActive ? 'true' : undefined}
                    className={`group flex items-center justify-between py-3.5 text-[15.5px] font-medium tracking-[0.015em] transition-colors duration-200 focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B5F44A] ${
                      isActive
                        ? 'text-white'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 rounded-full transition-all duration-250 ${
                        isActive
                          ? 'scale-100 bg-[#B5F44A]'
                          : 'scale-75 bg-white/0 group-hover:scale-100 group-hover:bg-white/45'
                      }`}
                    />
                  </a>
                </li>
              )
            })}
          </ul>
        </nav>
      </div>
    </header>
  )
})

export default MainHeader
