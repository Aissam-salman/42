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

  return (
    <div className="flex flex-1 flex-col gap-5 text-white short:gap-2">
      <Hud match={match} activePlayerId={activePlayerId} remainingMs={remainingMs} names={names} />

      {played ? (
        <ScorePanel result={played} />
      ) : (
        preview && <ScorePanel result={preview} isPreview />
      )}

      {mat && (
        <Panel as="section" className="mx-auto w-full max-w-2xl border-white p-3.5 short:p-2">
          {mat}
        </Panel>
      )}

      {children}
    </div>
  )
}
