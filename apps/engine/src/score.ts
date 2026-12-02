import { RANK_LABEL } from './deck.ts';
import { detectHand } from './hands.ts';
import type { Card, Rules, ScoreResult, ScoreStep } from './types.ts';

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, ''));

/**
 * Pipeline de score : une simple somme. Chaque étape est enregistrée, pour que le panneau puisse montrer le calcul.
 * Un futur modificateur = une étape de plus, insérée ici.
 *
 *   1. main reconnue      → base = points de la main
 *   2. chaque carte qui compte, de gauche à droite :
 *        + points du rang, + points de la famille
 *   3. score = base + points des cartes
 *
 * Pas de multiplicateur : l'ordre des cartes ne change pas le score.
 */
export function scoreHand(cards: Card[], rules: Rules): ScoreResult {
  const detected = detectHand(cards, (id) => rules.hands[id].enabled);
  if (!detected) return { hand: null, scoringIds: [], steps: [], base: 0, cardPoints: 0, score: 0 };

  const { hand, scoring } = detected;
  const rule = rules.hands[hand];
  const base = rule.points;
  let total = base;
  const steps: ScoreStep[] = [{ kind: 'hand', label: rule.label, effect: `${fmt(base)} points`, points: total }];


  // On garde l'ordre de la main posée, pas l'ordre du détecteur.
  const scoringIds = new Set(scoring.map((c) => c.id));
  for (const card of cards.filter((c) => scoringIds.has(c.id))) {
    const suit = rules.suits[card.suit];
    const name = `${RANK_LABEL[card.rank]}${suit.symbol}`;


    const rc = rules.rankPoints[card.rank];
    total += rc;
    steps.push({ kind: 'card', label: name, effect: `+${fmt(rc)} points`, points: total, cardId: card.id });

    if (suit.points) {
      total += suit.points;
      const effect = `${suit.points > 0 ? '+' : ''}${fmt(suit.points)} points`;
      steps.push({ kind: 'suit', label: `${name} · ${suit.name}`, effect, points: total, cardId: card.id });
    }
  }


  const cardPoints = total - base;
  steps.push({ kind: 'total', label: 'Total', effect: `${fmt(base)} + ${fmt(cardPoints)}`, points: total });
  return { hand, scoringIds: [...scoringIds], steps, base, cardPoints, score: total };
}


/** Niveau de réaction de la foule, 0 (silence) à 4 (délire). */
export function crowdLevel(score: number, thresholds: readonly number[]): number {
  let level = 0;
  thresholds.forEach((t, i) => { if (score >= t) level = i + 1; });
  return level;
}
