import { useEffect, useState } from 'react'
import type { MatchViewProps } from './models'
import { RoundScoresTable } from './round-results'

const PANEL_ID = 'score-drawer-panel'

/**
 * Le tableau des scores, derrière un petit bouton sous le chrono : un clic l'ouvre ou le ferme.
 * Échap ou un clic à côté le referment aussi. Le tableau est accroché juste sous le bouton
 * (`absolute top-full`) : il suit le HUD sur tous les écrans, sans marge à régler à la main.
 */
export function ScoreDrawer({ match }: MatchViewProps) {
  const [isOpen, setIsOpen] = useState(false)
  useEffect(() => {
    if (!isOpen) return
    const closeOnEscape = (event: KeyboardEvent) => event.key === 'Escape' && setIsOpen(false)
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [isOpen])

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 z-30" aria-hidden onClick={() => setIsOpen(false)} />
      )}

      <div className="relative mt-1.5">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={PANEL_ID}
          onClick={() => setIsOpen((open) => !open)}
          className={`relative z-50 cursor-pointer rounded-md border-2 px-2.5 font-display text-sm tracking-widest uppercase shadow-[3px_3px_0_#000] transition-colors short:text-xs ${
            isOpen
              ? 'border-primary bg-primary text-dark-custom'
              : 'border-white/60 bg-dark-custom/80 text-white hover:border-primary hover:text-primary'
          }`}
        >
          {isOpen ? 'Fermer' : 'Scores'}
        </button>
        <section
          id={PANEL_ID}
          aria-label="Tableau des scores"
          hidden={!isOpen}
          className="panel absolute top-full left-1/2 z-40 mt-2 max-h-[70dvh] w-[min(36rem,calc(100vw-2.5rem))] -translate-x-1/2 overflow-y-auto border-white p-3.5"
        >
          <RoundScoresTable match={match} />
        </section>
      </div>
    </>
  )
}
