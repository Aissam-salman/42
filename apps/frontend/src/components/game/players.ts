export const PLAYER_NAMES = ['Joueur 1', 'Joueur 2'] as const

// Couleur de chaque joueur. Classes écrites en entier : `text-${color}` ne serait jamais généré par Tailwind.
export const PLAYER_STYLES = [
  { text: 'text-blue-custom', background: 'bg-blue-custom', border: 'border-blue-custom' },
  { text: 'text-red-custom', background: 'bg-red-custom', border: 'border-red-custom' },
] as const

export const TIMED_OUT = ' · temps écoulé'
