import { GAME, PLAYER_IDS, leadingPlayer, scoreHand, totalScore } from '@api-starter-kit/engine'
import { formatPoints } from './format'
import { HAND_LABELS } from './labels'
import { PLAYER_NAMES, PLAYER_STYLES, TIMED_OUT } from './players'
import type { MatchViewProps } from './models'

export function RoundScoresTable({ match }: MatchViewProps) {
  const roundNumbers = Array.from({ length: GAME.rounds }, (_, round) => round)
  const headerClass = 'px-1 py-0.5 text-[11px] font-bold tracking-wider'
  const cellClass = 'border-2 border-dark-custom bg-white/5 px-1 py-0.5 text-center tabular-nums'
  return (
    <table
      className="w-full table-fixed border-collapse text-xs sm:text-sm"
      aria-label="Scores par manche"
    >
      <thead>
        <tr>
          <th className="w-8" />
          {roundNumbers.map((round) => (
            <th
              key={round}
              className={`${headerClass} ${round === match.round ? 'text-primary' : 'text-muted-foreground'}`}
            >
              M{round + 1}
            </th>
          ))}
          <th className={`${headerClass} text-muted-foreground`}>Total</th>
        </tr>
      </thead>
      <tbody>
        {PLAYER_IDS.map((id) => (
          <tr key={id}>
            <th className={`font-display text-lg font-normal ${PLAYER_STYLES[id].text}`}>
              J{id + 1}
            </th>
            {roundNumbers.map((round) => (
              <td key={round} className={cellClass}>
                {round < match.players[id].roundScores.length
                  ? formatPoints(match.players[id].roundScores[round])
                  : '·'}
              </td>
            ))}
            <td className={`${cellClass} text-primary`}>
              <b>{formatPoints(totalScore(match.players[id]))}</b>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function RoundSummary({ match }: MatchViewProps) {
  const { round } = match

  //// ESPACE POUR SOCKET ////
  // Récupérer le score de chaque main jouée dans la manche (les deux joueurs) et qui la remporte.

  const roundScores = match.players.map((player) => player.roundScores[round] ?? 0)
  const roundWinner = leadingPlayer(roundScores)
  return (
    <div className="flex flex-col gap-1.5">
      <div className="font-display text-2xl tracking-wide text-primary uppercase short:text-xl">
        Manche {round + 1} ·{' '}
        {roundWinner === null ? 'égalité' : `${PLAYER_NAMES[roundWinner]} la remporte`}
      </div>
      {PLAYER_IDS.map((id) => {
        const { playedCards, timedOut } = match.players[id]
        const { hand } = scoreHand(playedCards ?? [])
        const handLabel = hand ? HAND_LABELS[hand] : 'rien posé'
        return (
          <div
            key={id}
            className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-baseline gap-2.5 border-l-4 bg-white/5 px-2.5 py-1.5 short:py-0.5 ${PLAYER_STYLES[id].border}`}
          >
            <span className="font-display text-xl uppercase">{PLAYER_NAMES[id]}</span>
            <span className="truncate text-sm text-muted-foreground">
              {handLabel}
              {timedOut ? TIMED_OUT : ''}
            </span>
            <b className="text-xl tabular-nums">{formatPoints(roundScores[id])}</b>
          </div>
        )
      })}
    </div>
  )
}
