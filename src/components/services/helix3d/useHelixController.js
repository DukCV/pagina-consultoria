import { useCallback, useEffect, useRef } from 'react'
import { createMotion } from '../../scene3d/travelMotion.js'
import { SERVICE_COUNT, clamp01, leanFor, progressFromScroll, scrollForStep, stepFromRaw, turnDuration } from './helixRig.js'

const LEAN_SMOOTHING_MS = 120
const POINTER_SMOOTHING_MS = 180
const SETTLED_EPSILON = 0.0006
// Un destino pedido manda sobre el scroll hasta llegar a él (o hasta este plazo, si el usuario se desvía)
const REQUEST_TIMEOUT_MS = 1600
const ARRIVAL_TOLERANCE = 0.05

/**
 * Controlador de la sección. Es el **único** oyente de scroll de la hélice:
 *
 *  1. Convierte la posición de la pista fijada (sticky) en el servicio que toca. Cerca de él la hélice solo
 *     cede un poco hacia el vecino (`leanFor`); al rebasar el punto medio gira con peso hasta el siguiente
 *     (`travelMotion`).
 *  2. Un bucle rAF mueve la hélice y corre solo mientras hay algo que mover.
 *  3. En cada fotograma llama a `renderer.update(progress, pointer)` (WebGL o fotogramas 2D). React se entera
 *     del servicio nuevo al empezar el giro: el texto se releva a la vez que la hélice.
 *
 * `mode = 'scroll'`: el progreso sale del scroll. `mode = 'manual'`: sale de `goToStep` (movimiento
 * reducido o ventanas demasiado bajas para fijar la sección).
 *
 * `rendererRef.current` puede ser `null` (aún cargando) o `{ update(progress, pointer), resize?() }`.
 */
export function useHelixController({
  mode,
  hasPointer,
  prefersReducedMotion,
  trackRef,
  pinRef,
  rendererRef,
  onIndexChange,
}) {
  const stateRef = useRef({ motion: null, lean: 0, leanTarget: 0, request: null, pointer: { x: 0, y: 0 }, pointerTarget: { x: 0, y: 0 } })
  const controlsRef = useRef({ goToStep: () => {}, repaint: () => {} })
  const onIndexChangeRef = useRef(onIndexChange)

  useEffect(() => {
    onIndexChangeRef.current = onIndexChange
  }, [onIndexChange])

  useEffect(() => {
    const track = trackRef.current
    const pin = pinRef.current
    if (!track || !pin) return undefined

    const state = stateRef.current
    state.motion ??= createMotion(0, turnDuration)
    const { motion } = state
    const isScrollMode = mode === 'scroll'
    const steps = SERVICE_COUNT

    let geometry = { trackHeight: 0, pinHeight: 0, stickyTop: 0 }
    let isInView = true
    let frameId = 0
    let lastTime = 0
    let lastIndex = -1
    let needsRender = true
    let wasMoving = false // el último fotograma de un viaje también se dibuja

    const measure = () => {
      geometry = {
        trackHeight: track.offsetHeight,
        pinHeight: pin.offsetHeight,
        stickyTop: Number.parseFloat(window.getComputedStyle(pin).top) || 0,
      }
    }
    const trackTop = () => track.getBoundingClientRect().top + window.scrollY
    const rawProgress = () => progressFromScroll({ scrollY: window.scrollY, trackTop: trackTop(), steps, ...geometry })

    const frame = (now) => {
      frameId = 0
      const elapsed = Math.min(64, now - lastTime || 16)
      lastTime = now
      let isMoving = false

      const travel = motion.sample(now)
      if (travel.isMoving) isMoving = true

      const gap = state.leanTarget - state.lean
      if (Math.abs(gap) > SETTLED_EPSILON) {
        state.lean += gap * (1 - Math.exp(-elapsed / LEAN_SMOOTHING_MS))
        isMoving = true
      } else if (gap !== 0) {
        state.lean = state.leanTarget
        needsRender = true
      }

      const pointerEase = 1 - Math.exp(-elapsed / POINTER_SMOOTHING_MS)
      for (const axis of ['x', 'y']) {
        const pointerGap = state.pointerTarget[axis] - state.pointer[axis]
        if (Math.abs(pointerGap) > 0.002) {
          state.pointer[axis] += pointerGap * pointerEase
          isMoving = true
        } else if (pointerGap !== 0) {
          state.pointer[axis] = state.pointerTarget[axis]
          needsRender = true
        }
      }

      if (isInView && (isMoving || wasMoving || needsRender)) {
        rendererRef.current?.update(clamp01((travel.value + state.lean) / (steps - 1)) * (steps - 1), state.pointer)
        needsRender = false
      }
      wasMoving = isMoving
      if (isMoving) frameId = window.requestAnimationFrame(frame)
    }

    const wake = () => {
      if (frameId) return
      lastTime = performance.now()
      frameId = window.requestAnimationFrame(frame)
    }

    const travelTo = (step, { immediate = false, lean = 0 } = {}) => {
      if (step !== motion.target || immediate) motion.retarget(step, performance.now(), { immediate })
      state.leanTarget = lean
      if (immediate) state.lean = lean
      if (step !== lastIndex) {
        lastIndex = step
        onIndexChangeRef.current?.(step)
      }
      needsRender = true
      wake()
    }

    const syncWithScroll = ({ immediate = false } = {}) => {
      const raw = rawProgress()
      const { request } = state
      if (request) {
        const hasArrived = Math.abs(raw - request.step) <= ARRIVAL_TOLERANCE
        if (!hasArrived && performance.now() < request.until) return
        state.request = null
      }
      const step = immediate ? Math.round(raw) : stepFromRaw(raw, motion.target)
      travelTo(step, { immediate, lean: leanFor(raw, step) })
    }
    const handleScroll = () => syncWithScroll()

    const handlePointerMove = (event) => {
      if (event.pointerType !== 'mouse') return
      const rect = pin.getBoundingClientRect()
      state.pointerTarget.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      state.pointerTarget.y = ((event.clientY - rect.top) / rect.height) * 2 - 1
      wake()
    }
    const handlePointerLeave = () => {
      state.pointerTarget.x = 0
      state.pointerTarget.y = 0
      wake()
    }

    const handleResize = () => {
      measure()
      rendererRef.current?.resize?.()
      needsRender = true
      if (isScrollMode && !state.request) syncWithScroll({ immediate: true })
      else wake()
    }

    const goToStep = (index) => {
      const step = Math.min(steps - 1, Math.max(0, index))
      if (!isScrollMode) {
        travelTo(step, { immediate: prefersReducedMotion })
        return
      }
      // Con la pantalla ya fijada el desplazamiento no se ve: se salta y gira solo la hélice, directa al destino
      const start = trackTop() - geometry.stickyTop
      const isPinned = window.scrollY >= start - 1 && window.scrollY <= start + geometry.trackHeight - geometry.pinHeight + 1
      const top = scrollForStep({ index: step, trackTop: trackTop(), steps, ...geometry })
      state.request = { step, until: performance.now() + REQUEST_TIMEOUT_MS }
      travelTo(step)
      window.scrollTo({ top, behavior: isPinned ? 'instant' : 'smooth' })
    }

    measure()
    const repaint = () => {
      needsRender = true
      wake()
    }
    controlsRef.current = { goToStep, repaint }

    const resizeObserver = new ResizeObserver(handleResize)
    resizeObserver.observe(track)
    resizeObserver.observe(pin)

    const viewObserver = new IntersectionObserver(
      ([entry]) => {
        isInView = entry.isIntersecting
        if (isInView) {
          needsRender = true
          wake()
        }
      },
      { rootMargin: '120px 0px' },
    )
    viewObserver.observe(track)

    if (isScrollMode) window.addEventListener('scroll', handleScroll, { passive: true })
    if (hasPointer) {
      pin.addEventListener('pointermove', handlePointerMove, { passive: true })
      pin.addEventListener('pointerleave', handlePointerLeave)
    }

    // Primer fotograma en la posición actual (también al recargar a mitad de la sección)
    if (isScrollMode) syncWithScroll({ immediate: true })
    else travelTo(motion.target, { immediate: true })

    return () => {
      if (frameId) window.cancelAnimationFrame(frameId)
      resizeObserver.disconnect()
      viewObserver.disconnect()
      window.removeEventListener('scroll', handleScroll)
      pin.removeEventListener('pointermove', handlePointerMove)
      pin.removeEventListener('pointerleave', handlePointerLeave)
      state.pointerTarget.x = 0
      state.pointerTarget.y = 0
      state.pointer.x = 0
      state.pointer.y = 0
    }
  }, [mode, hasPointer, prefersReducedMotion, trackRef, pinRef, rendererRef])

  const goToStep = useCallback((index) => controlsRef.current.goToStep(index), [])
  /** Fuerza un fotograma con el estado actual (p. ej. cuando el renderizador pasa a estar listo). */
  const repaint = useCallback(() => controlsRef.current.repaint(), [])
  return { goToStep, repaint }
}
