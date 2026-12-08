import { useEffect, useState } from 'react'
import type { MatchViewProps } from './models'
import { RoundScoresTable } from './round-results'
import { PANEL_CLASS } from './styles'

const PANEL_ID = 'score-drawer-panel'

/** La bande et le panneau commencent sous le header du site : on mesure sa hauteur plutôt que de la deviner. */
function placeUnderHeader(element: HTMLElement | null) {
  if (element)
    element.style.top = `${document.querySelector('header')?.getBoundingClientRect().bottom ?? 0}px`
}

/**
 * Le tableau des scores, rangé contre le bord gauche de l'écran : un clic sur la bande l'ouvre ou le
 * ferme. Échap ou un clic à côté le referment aussi.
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

      <section
        id={PANEL_ID}
        aria-label="Tableau des scores"
        hidden={!isOpen}
        ref={placeUnderHeader}
        className={`${PANEL_CLASS} fixed left-1/2 -translate-x-1/2 z-40 mt-30 w-[min(36rem,calc(100vw-2.5rem))] border-white p-3.5`}
      >
        <RoundScoresTable match={match} />
      </section>

      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={PANEL_ID}
        ref={placeUnderHeader}
        onClick={() => setIsOpen((open) => !open)}
        className={`fixed bottom-0 left-0 z-50 flex w-6 cursor-pointer items-center justify-center border-r-2 font-display text-lg tracking-[0.3em] uppercase transition-colors ${
          isOpen
            ? 'border-primary bg-primary text-dark-custom'
            : 'border-white/40 bg-dark-custom/75 text-white hover:bg-dark-custom'
        }`}
      >
        <span className="[writing-mode:vertical-rl]">{isOpen ? 'Fermer' : 'Scores'}</span>
      </button>
    </>
  )
}
