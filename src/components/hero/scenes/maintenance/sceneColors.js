import { OVERLAYER_PALETTE } from '../../../../constants/brandTheme'

/**
 * Colores de la escena «Mantenimiento y mejoras»: paleta oficial de Overlayer
 * más los tonos de grafito y los derivados de cada acento que ya usan las demás escenas del hero.
 */
export const SCENE_COLORS = {
  ...OVERLAYER_PALETTE,
  charcoal: '#2A2E3A', // grafito: sobre el lienzo de carbón profundo el gris cálido se vería apagado

  // Sombras y volúmenes de grafito
  charcoalDeep: '#151821',
  charcoalSlab: '#1A1D26',
  charcoalShadow: '#050608',

  // Caras en sombra de los cubos (cara izquierda / cara derecha)
  indigoLeft: '#393654',
  indigoRight: '#2A2840',
  emeraldLeft: '#357F62',
  emeraldRight: '#296D53',
  limeLeft: '#8DC03A',
  limeRight: '#6C962C',
  charcoalLeft: '#2A2E3A',
  charcoalRight: '#1A1D26',
}

/** Estados de un módulo de software dentro de la plataforma. */
export const MODULE_TONES = {
  legacy: {
    top: SCENE_COLORS.charcoal,
    left: SCENE_COLORS.charcoalLeft,
    right: SCENE_COLORS.charcoalRight,
    stroke: SCENE_COLORS.lightGray,
  },
  stable: {
    top: SCENE_COLORS.indigo,
    left: SCENE_COLORS.indigoLeft,
    right: SCENE_COLORS.indigoRight,
    stroke: SCENE_COLORS.lightGray,
  },
  upgraded: {
    top: SCENE_COLORS.emerald,
    left: SCENE_COLORS.emeraldLeft,
    right: SCENE_COLORS.emeraldRight,
    stroke: SCENE_COLORS.lime,
  },
  incoming: {
    top: SCENE_COLORS.lime,
    left: SCENE_COLORS.limeLeft,
    right: SCENE_COLORS.limeRight,
    stroke: SCENE_COLORS.lightGray,
  },
}
