/**
 * Relevo vertical tras una máscara (`.ov-swap` en index.css): el texto saliente sube y desaparece mientras el
 * nuevo entra desde abajo. `transitionId` remonta las piezas para que la animación se repita en cada cambio.
 */
export default function SwapMask({ current, previous, transitionId }) {
  return (
    <>
      {previous && (
        <span key={`out-${transitionId}`} aria-hidden="true" className="ov-swap__out">
          {previous}
        </span>
      )}
      <span key={`in-${transitionId}`} className={transitionId > 0 ? 'ov-swap__in' : ''}>
        {current}
      </span>
    </>
  )
}
