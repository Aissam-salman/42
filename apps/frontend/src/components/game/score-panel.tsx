import { formatPoints } from './format'
import { HAND_LABELS } from './labels'
import type { ScorePanelProps } from './models'

/**
 * Le badge d'une main : son nom et les points qu'elle rapporte, façon autocollant. En aperçu (cartes
 * sélectionnées, pas encore posées), il est en pointillés et plus discret.
 */
export function ScorePanel({ result, isPreview = false }: ScorePanelProps) {
  const handLabel = result.hand ? HAND_LABELS[result.hand] : 'Aucune carte'

  return (
    <section
      aria-label={isPreview ? 'Points possibles de la sélection' : 'Points de la main posée'}
      aria-live={isPreview ? 'polite' : undefined}
      className={`mx-auto flex w-fit flex-col items-center rounded-[14px] border-4 bg-dark-custom/85 px-6 py-2 backdrop-blur-[3px] short:px-4 short:py-1 ${
        isPreview
          ? 'border-dashed border-white/50 shadow-[4px_4px_0_#000]'
          : '-rotate-2 border-white shadow-[6px_6px_0_#000]'
      }`}
    >
      <span className="font-display text-lg leading-none tracking-widest text-white/80 uppercase short:text-sm">
        {isPreview && <span className="text-white/50">Aperçu · </span>}
        {handLabel}
      </span>
      <span
        className={`font-display text-5xl leading-none tabular-nums [text-shadow:0_3px_0_#000] short:text-3xl ${
          isPreview ? 'text-primary/70' : 'text-primary'
        }`}
      >
        +{formatPoints(result.score)}
      </span>
    </section>
  )
}
