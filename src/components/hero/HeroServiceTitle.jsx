import { HERO_SERVICES_TOTAL_LABEL } from '../../constants/heroServicesData'
import SwapMask from '../ui/SwapMask'

/** Contador y nombre de la especialidad activa: lo único del texto que se mueve al cambiar de diapositiva. */
export default function HeroServiceTitle({ service, previousService, transitionId }) {
  return (
    <div className="flex flex-col gap-2.5 sm:gap-3">
      <p className="flex items-center gap-1.5 text-[13px] font-semibold tracking-[0.12em] text-white tabular-nums sm:text-sm">
        <span className="ov-swap">
          <SwapMask
            current={service.indexLabel}
            previous={previousService?.indexLabel}
            transitionId={transitionId}
          />
        </span>
        <span className="font-medium text-white/50">/ {HERO_SERVICES_TOTAL_LABEL}</span>
      </p>

      <h2 className="ov-swap max-w-md text-balance text-[1.55rem] leading-[1.12] font-semibold tracking-[-0.022em] text-[#B5F44A] sm:text-[2.1rem] lg:text-[2.35rem] xl:text-[2.65rem]">
        <SwapMask
          current={service.title}
          previous={previousService?.title}
          transitionId={transitionId}
        />
      </h2>
    </div>
  )
}
