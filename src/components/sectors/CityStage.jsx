import { useRef } from 'react'
import { SLIDES } from '../../constants/sectorsContent'
import { useGraphicsQuality } from '../../context/graphicsQuality'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { useNearViewport } from '../../hooks/useNearViewport'
import { cameraFor } from './city3d/cityCamera.js'
import { pickDistrict } from './city3d/cityPicking.js'
import { useCityController } from './city3d/useCityController'
import { readAxis, useCityRenderer } from './city3d/useCityRenderer'
import CityFrames from './CityFrames'
import { FRAME_VARIANTS, WIDE_QUERY, framesToMount, stageToFrame } from './frameSequence.js'

const SWIPE_MIN_DISTANCE = 48

/**
 * Escenario de la ciudad. Este componente solo une las piezas:
 *  - useCityController: diapositiva elegida → viaje suave de la cámara → `rendererRef.current.update()`.
 *  - useCityRenderer:   escena WebGL (o fotogramas 2D de respaldo) y su ciclo de vida.
 *  - CityFrames:        alternativa 2D de las cinco paradas.
 * El 3D existe solo con el escenario cerca de la pantalla; al alejarse se libera la GPU. Un gesto táctil
 * horizontal sobre la ciudad pasa a la diapositiva anterior o siguiente (`onStep`) y pulsar un grupo de
 * edificios trae su distrito al frente (`onSelect`; el teclado tiene los indicadores del panel).
 */
export default function CityStage({ targetIndex, onSelect, onStep, prefersReducedMotion }) {
  const { level } = useGraphicsQuality()
  const hasFinePointer = useMediaQuery('(hover: hover) and (pointer: fine)')
  const isWide = useMediaQuery(WIDE_QUERY)

  const stageRef = useRef(null)
  const rendererRef = useRef(null)
  const layerRefs = useRef([])
  const swipeStartRef = useRef(null)

  const hasPointer = hasFinePointer && level === 'full' && !prefersReducedMotion
  const { repaint, getProgress } = useCityController({ stageRef, rendererRef, targetIndex, hasPointer, prefersReducedMotion })
  const isNear = useNearViewport(stageRef)
  const { renderMode } = useCityRenderer({ stageRef, rendererRef, layerRefs, isEnabled: isNear, onRendererChange: repaint })

  const handleSwipeStart = (event) => {
    swipeStartRef.current = event.pointerType === 'mouse' ? null : { x: event.clientX, y: event.clientY }
  }
  const handleSwipeEnd = (event) => {
    const start = swipeStartRef.current
    swipeStartRef.current = null
    if (!start) return
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (Math.abs(dx) < SWIPE_MIN_DISTANCE || Math.abs(dx) < Math.abs(dy) * 1.5) return
    onStep(dx < 0 ? 1 : -1)
  }

  /** Diapositiva cuyo distrito está bajo el puntero, o -1. Los fotogramas 2D comparten cámara con el 3D. */
  const slideAt = ({ clientX, clientY }) => {
    const stage = stageRef.current
    const rect = stage.getBoundingClientRect()
    const [x, y] = [clientX - rect.left, clientY - rect.top]
    const frame = FRAME_VARIANTS[isWide ? 'wide' : 'square']
    const is3d = renderMode === 'ready-3d'
    const aspect = is3d ? rect.width / rect.height : frame.aspect
    const { u, v } = is3d ? { u: x / rect.width, v: y / rect.height } : stageToFrame(x, y, rect.width, rect.height, aspect)
    const axisScreenX = is3d ? readAxis(stage).axisScreenX : frame.axis
    const district = pickDistrict(cameraFor(getProgress(), { aspect, axisScreenX }), u, v, aspect)
    return SLIDES.findIndex((slide) => slide.district === district)
  }
  const handleClick = (event) => {
    const index = slideAt(event)
    if (index >= 0) onSelect(index)
  }
  const handleHover = (event) => {
    if (event.pointerType !== 'mouse') return
    const index = slideAt(event)
    stageRef.current.style.cursor = index >= 0 && index !== targetIndex ? 'pointer' : ''
  }

  // Con el 3D listo se conserva solo el fotograma de la parada (oculto): sirve de base al fundido y de respaldo inmediato
  const mountedSteps = renderMode === 'ready-3d' ? [targetIndex] : framesToMount(targetIndex)

  return (
    <div
      ref={stageRef}
      data-render-mode={renderMode}
      className="ov-city-stage"
      onClick={handleClick}
      onPointerMove={hasFinePointer ? handleHover : undefined}
      onPointerDown={handleSwipeStart}
      onPointerUp={handleSwipeEnd}
      onPointerCancel={() => (swipeStartRef.current = null)}
    >
      <CityFrames
        variant={isWide ? 'wide' : 'square'}
        mountedSteps={mountedSteps}
        layerRefs={layerRefs}
        isVisible={renderMode !== 'ready-3d'}
      />
    </div>
  )
}
