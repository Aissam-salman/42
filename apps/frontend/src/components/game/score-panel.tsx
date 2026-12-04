import { GAME, type ScoreResult } from '@api-starter-kit/engine'
import { formatPoints } from './format'
import { HAND_LABELS, shortCardName } from './labels'

const TERM_CLASS = 'rounded-md border-3 border-white px-3 font-sans text-xl font-black tabular-nums'

interface ScorePanelProps {
  result: ScoreResult
  /** Vrai pendant la sélection : le calcul est un aperçu, rien n'est encore posé. */
  isPreview: boolean
}

/** Le calcul d'une main : base de la main + points des cartes = score, puis le détail carte par carte. */
export function ScorePanel({ result, isPreview }: ScorePanelProps) {
  const handLabel = result.hand ? HAND_LABELS[result.hand] : '—'

  return (
    <section className="min-w-0" aria-label="Calcul du score">
      <header className="flex flex-col gap-2">
        <span className="font-display text-3xl leading-none text-primary uppercase">
          {isPreview ? `Aperçu · ${handLabel}` : handLabel}
        </span>
        <div className="flex flex-wrap items-center gap-2.5 font-display text-3xl">
          <span className={`${TERM_CLASS} bg-blue-custom`}>{formatPoints(result.base)}</span>
          <span>+</span>
          <span className={`${TERM_CLASS} bg-red-custom`}>{formatPoints(result.cardPoints)}</span>
          <span>=</span>
          <span className="text-5xl leading-none text-primary tabular-nums [text-shadow:0_3px_0_#000]">
            {formatPoints(result.score)}
          </span>
        </div>
      </header>

      {result.steps.length > 0 ? (
        // Le détail prend trop de place sur téléphone : on ne garde que la formule.
        <ol className="mt-3.5 flex max-h-48 flex-col gap-0.5 overflow-y-auto text-sm max-md:hidden">
          {result.steps.map((step) => (
            <li
              key={step.card.id}
              className="grid grid-cols-[minmax(0,1fr)_auto_90px] gap-2.5 border-l-4 border-blue-custom bg-white/5 px-2 py-1"
            >
              <span className="truncate">{shortCardName(step.card)}</span>
              <span className="text-muted-foreground">+{formatPoints(step.points)} points</span>
              <span className="text-right tabular-nums">{formatPoints(step.total)}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">
          {isPreview
            ? `Sélectionne jusqu'à ${GAME.maxSelected} cartes pour voir le calcul.`
            : 'Aucune carte posée.'}
        </p>
      )}
    </section>
  )
}
