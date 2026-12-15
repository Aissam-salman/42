import { useContext, useEffect, useState } from 'react'
import type { HandId } from '@api-starter-kit/engine'
import { formatPoints } from './format'
import { HAND_LABELS } from './labels'
import type { ScorePanelProps } from './models'
import { StageContext } from './stage-context'

/** Hands strong enough to shake the screen when they land. */
const BIG_HANDS: readonly HandId[] = ['full_house', 'four', 'straight_flush']
const COUNT_MS = 600

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Counts from 0 up to `target` (eased), or shows it right away with reduced motion. */
function useCountUp(target: number, enabled: boolean) {
  const [value, setValue] = useState(enabled && !reducedMotion() ? 0 : target)
  useEffect(() => {
    if (!enabled || reducedMotion()) return
    const start = performance.now()
    let raf = 0
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / COUNT_MS)
      setValue(Math.round(target * (1 - (1 - k) ** 3)))
      if (k < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [target, enabled])
  return enabled ? value : target
}

/**
 * Le badge d'une main : son nom et les points qu'elle rapporte, façon autocollant. En aperçu (cartes
 * sélectionnées, pas encore posées), il est en pointillés et plus discret.
 */
export function ScorePanel({ result, isPreview = false }: ScorePanelProps) {
  const handLabel = result.hand ? HAND_LABELS[result.hand] : 'Aucune carte'
  const shown = useCountUp(result.score, !isPreview)
  const stage = useContext(StageContext)

  // A big hand lands: the whole game frame shakes once
  useEffect(() => {
    if (isPreview || !result.hand || !BIG_HANDS.includes(result.hand) || reducedMotion()) return
    stage?.current?.animate(
      [
        { translate: '0 0' },
        { translate: '-8px 4px' },
        { translate: '7px -5px' },
        { translate: '-5px -3px' },
        { translate: '4px 3px' },
        { translate: '0 0' },
      ],
      { duration: 400, delay: 200, easing: 'ease-out' }
    )
  }, [isPreview, result.hand, stage])

  return (
    <section
      aria-label={isPreview ? 'Points possibles de la sélection' : 'Points de la main posée'}
      aria-live={isPreview ? 'polite' : undefined}
      className={`mx-auto flex w-fit flex-col items-center rounded-[14px] border-4 bg-dark-custom/85 px-6 py-2 backdrop-blur-[3px] short:px-4 short:py-1 ${
        isPreview
          ? 'border-dashed border-white/50 shadow-[4px_4px_0_#000]'
          : '-rotate-2 border-white shadow-[6px_6px_0_#000] motion-safe:animate-stamp'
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
        +{formatPoints(shown)}
      </span>
    </section>
  )
}
