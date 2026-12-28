/**
 * Zonas activas sobre los servicios secundarios de la hélice: al señalar uno, su objeto se ilumina y aparece su
 * nombre; al pulsarlo pasa al frente. El renderizador escribe su posición y tamaño en cada fotograma
 * (`labelRefs`). Son un atajo para el cursor: con teclado o lector de pantalla se usan los indicadores.
 */
export default function HelixLabels({ services, activeIndex, labelRefs, onSelect, onHighlight }) {
  return (
    <div className="ov-svc-labels">
      {services.map((service, index) => (
        <button
          key={service.id}
          ref={(element) => {
            labelRefs.current[index] = element
          }}
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          data-index={index}
          data-active={index === activeIndex ? 'true' : undefined}
          onClick={() => {
            onHighlight(null)
            onSelect(index)
          }}
          onPointerEnter={() => onHighlight(index)}
          onPointerLeave={() => onHighlight(null)}
          className="ov-svc-node"
        >
          <span className="ov-svc-label">
            <span className="ov-svc-label__index">{service.index}</span> · {service.shortTitle}
          </span>
        </button>
      ))}
    </div>
  )
}
