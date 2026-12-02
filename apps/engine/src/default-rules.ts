import type { Rules } from './types.ts';

/**
 * Règles de départ : score = points de base de la main + points des cartes qui comptent.
 * Pas de multiplicateur. Les familles sont neutres (+0 point) : à régler dans le labo.
 */
export const DEFAULT_RULES: Rules = {
  hands: {
    high_card: { label: 'Carte haute', points: 0, enabled: true },
    pair: { label: 'Paire', points: 10, enabled: true },
    two_pair: { label: 'Double paire', points: 20, enabled: true },
    three: { label: 'Brelan', points: 30, enabled: true },
    straight: { label: 'Suite', points: 30, enabled: true },
    flush: { label: 'Couleur', points: 35, enabled: true },
    full_house: { label: 'Full', points: 40, enabled: true },
    four: { label: 'Carré', points: 60, enabled: true },
    straight_flush: { label: 'Quinte flush', points: 100, enabled: true },
  },
  rankPoints: {
    2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 8, 9: 9, 10: 10,
    11: 10, 12: 10, 13: 10, 14: 11,
  },
  suits: {
    coeur: { name: 'Cœur', symbol: '♥', color: '#E2264D', points: 0 },
    carreau: { name: 'Carreau', symbol: '♦', color: '#FFD23F', points: 0 },
    pique: { name: 'Pique', symbol: '♠', color: '#1B8FD6', points: 0 },
    trefle: { name: 'Trèfle', symbol: '♣', color: '#FFFFFF', points: 0 },
  },
  game: { rounds: 5, turnSeconds: 45, handSize: 8, maxPlay: 5, maxDiscards: 10, maxDiscardCards: 5 },
  // Seuils = plus petit score d'une paire (2-2), d'un brelan, d'un carré et d'une quinte flush (2 à 6).
  crowd: [14, 36, 68, 120],
};

export function cloneRules(r: Rules): Rules {
  return structuredClone(r);
}
