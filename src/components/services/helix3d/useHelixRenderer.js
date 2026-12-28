import { useMemo } from 'react'
import { useSceneRenderer } from '../../scene3d/useSceneRenderer.js'
import { frameLayerStyle } from '../frameSequence.js'
import { loadHelixScene } from './buildHelixScene.js'
import { HELIX_STAGE_OPTIONS } from './helixLight.js'
import { SERVICE_COUNT, cameraFor, serviceState } from './helixRig.js'
import { placeHotspots } from './hotspots.js'
import { createSceneRuntime } from './sceneRuntime.js'

/** Posición horizontal del eje de la hélice (0‥1): la define el CSS con `--ov-axis-x`. */
function readAxis(element) {
  const value = Number.parseFloat(window.getComputedStyle(element).getPropertyValue('--ov-axis-x'))
  return { axisScreenX: Number.isFinite(value) ? value / 100 : 0.5 }
}

/** Renderizador de respaldo: mueve las capas de fotogramas pre-renderizados y las zonas activas según el progreso. */
function createFramesRenderer({ layerRefs, labelRefs, stageRef }) {
  return {
    update(progress) {
      layerRefs.current.forEach((layer, step) => {
        if (!layer) return
        const { opacity, translateYPercent, scale } = frameLayerStyle(step, progress)
        layer.style.opacity = opacity.toFixed(3)
        layer.style.transform = `translate3d(0, ${translateYPercent.toFixed(2)}%, 0) scale(${scale.toFixed(4)})`
      })
      const host = stageRef.current
      if (!host?.clientHeight) return
      const { clientWidth: width, clientHeight: height } = host
      placeHotspots({
        elements: labelRefs.current,
        states: Array.from({ length: SERVICE_COUNT }, (_, index) => serviceState(index, progress)),
        camera: cameraFor(progress, { aspect: width / height, ...readAxis(host) }),
        width,
        height,
      })
    },
  }
}

/**
 * Escena 3D de la hélice de servicios: aporta al ciclo de vida genérico (`useSceneRenderer`) sus recursos,
 * su animación por fotograma y su alternativa 2D (fotogramas pre-renderizados de la misma escena).
 */
export function useHelixRenderer({ stageRef, rendererRef, labelRefs, layerRefs, highlightRef, isEnabled, onRendererChange }) {
  const scene = useMemo(
    () => ({
      label: 'servicios',
      canvasClass: 'ov-svc-canvas',
      load: loadHelixScene,
      createRuntime: ({ stage, scene: loaded }) => createSceneRuntime({ stage, scene: loaded, labelRefs, highlightRef }),
      stageOptions: HELIX_STAGE_OPTIONS,
      createFallbackRenderer: () => createFramesRenderer({ layerRefs, labelRefs, stageRef }),
      readFrameExtras: readAxis,
    }),
    [labelRefs, layerRefs, highlightRef, stageRef],
  )

  return useSceneRenderer({ stageRef, rendererRef, scene, isEnabled, onRendererChange })
}
