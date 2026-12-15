// Aide aux tests : écrire des mains en texte court plutôt qu'en objets.
import type { Card, Rank, SuitId } from './types.ts'

/** Familles : c = cœur, k = carreau, p = pique, t = trèfle. */
const SUIT_BY_LETTER: Record<string, SuitId> = { c: 'coeur', k: 'carreau', p: 'pique', t: 'trefle' }
const RANK_BY_LETTER: Record<string, Rank> = { V: 11, D: 12, R: 13, A: 14 }

/** "Ac 10p 5t" → cartes. */
export function parseCards(text: string): Card[] {
  return text.split(' ').map((token) => {
    const suit = SUIT_BY_LETTER[token.slice(-1)]
    const rankText = token.slice(0, -1)
    const rank = (RANK_BY_LETTER[rankText] ?? Number(rankText)) as Rank
    return { id: `${suit}-${rank}`, suit, rank }
  })
}
