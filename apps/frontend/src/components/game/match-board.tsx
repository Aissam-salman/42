import { useState } from 'react'
import { scoreHand, selectedCards } from '@api-starter-kit/engine'
import { Hud } from './hud'
import type { MatchBoardProps } from './models'
import { ScorePanel } from './score-panel'
import { Panel } from '@components/ui/panel'

/**
 * Le plateau commun aux parties locale et en ligne : le HUD (avec le bouton des scores), le badge de
 * la main posée (ou, pendant le choix, l'aperçu des points de la sélection), le bilan de la manche
 * s'il y a lieu, puis le bas de l'écran (`children`).
 */
export function MatchBoard({
  match,
  activePlayerId,
  remainingMs,
  names,
  mat,
  played,
  children,
}: MatchBoardProps) {
  // Pendant le choix : ce que rapporterait la sélection du joueur dont le chrono tourne.
  const selection =
    !played && activePlayerId !== null ? selectedCards(match.players[activePlayerId]) : []
  const preview = selection.length > 0 ? scoreHand(selection) : null
  // Le bilan se ferme d'un clic ; il revient à la manche suivante.
  const [closedRound, setClosedRound] = useState<number | null>(null)
  const showMat = mat && closedRound !== match.round

  return (
    <div className="flex flex-1 flex-col gap-5 text-white short:gap-2">
      <Hud match={match} activePlayerId={activePlayerId} remainingMs={remainingMs} names={names} />

      {played ? (
        <ScorePanel result={played} />
      ) : (
        preview && <ScorePanel result={preview} isPreview />
      )}

      {showMat && (
        <Panel
          as="section"
          className="relative mx-auto w-[calc(100%-2rem)] max-w-sm border-white p-2.5 pr-9 short:p-1.5 short:pr-8"
        >
          <button
            type="button"
            aria-label="Fermer le bilan"
            onClick={() => setClosedRound(match.round)}
            className="absolute top-1 right-1 grid size-7 place-items-center text-xl leading-none text-muted-foreground hover:text-white"
          >
            ×
          </button>
          {mat}
        </Panel>
      )}

      {children}
    </div>
  )
}
