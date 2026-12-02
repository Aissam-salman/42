import { GAME, PLAYER_IDS, discardsLeft, totalScore } from '@api-starter-kit/engine'
import type { MatchState, PlayerId } from '@api-starter-kit/engine'
import { formatClock, formatPoints } from './format'
import { PLAYER_NAMES, PLAYER_STYLES } from './players'
import { TEXT_SHADOW_CLASS } from './styles'

interface HudProps {
  match: MatchState
  /** Le joueur dont le chrono tourne ; null entre deux tours. */
  activePlayerId: PlayerId | null
  remainingMs: number
}

/** Deux barres façon jeu de combat, chrono au centre. */
export function Hud({ match, activePlayerId, remainingMs }: HudProps) {
  const { rounds, turnSeconds } = GAME
  const secondsLeft = Math.ceil(remainingMs / 1000)
  const clockColor =
    activePlayerId === null
      ? 'text-white/50'
      : secondsLeft <= 5
        ? 'animate-pulse text-red-custom'
        : 'text-primary'

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-3 sm:gap-6">
      {PLAYER_IDS.map((id) => (
        <PlayerScoreBar key={id} match={match} playerId={id} isActive={id === activePlayerId} />
      ))}
      <div className="col-start-2 row-start-1 flex min-w-[70px] flex-col items-center sm:min-w-[120px]">
        <div
          className={`font-display text-sm tracking-widest text-white/80 uppercase sm:text-lg ${TEXT_SHADOW_CLASS}`}
        >
          Manche{' '}
          <b className="font-normal text-white tabular-nums">
            {Math.min(match.round + 1, rounds)}/{rounds}
          </b>
        </div>
        <div
          className={`px-3 font-display text-4xl leading-none tabular-nums [text-shadow:0_4px_0_#000] sm:text-6xl ${clockColor}`}
        >
          {formatClock(secondsLeft)}
        </div>
        <div className="h-1.5 w-full bg-white/15">
          <div
            className="h-full bg-primary transition-[width] duration-200 ease-linear"
            style={{ width: `${(remainingMs / (turnSeconds * 1000)) * 100}%` }}
          />
        </div>
      </div>
    </div>
  )
}

type PlayerScoreBarProps = { match: MatchState; playerId: PlayerId; isActive: boolean }

function PlayerScoreBar({ match, playerId, isActive }: PlayerScoreBarProps) {
  const totals = match.players.map(totalScore)
  const isRightSide = playerId === 1
  return (
    <div
      className={`row-start-1 flex min-w-0 flex-col gap-1 ${isRightSide ? 'col-start-3 text-right' : 'col-start-1'}`}
    >
      <div
        className={`flex items-baseline justify-between font-display text-base tracking-wider uppercase sm:text-2xl ${TEXT_SHADOW_CLASS} ${isRightSide ? 'flex-row-reverse' : ''}`}
      >
        <span>{PLAYER_NAMES[playerId]}</span>
        <b className="text-xl font-normal text-primary tabular-nums sm:text-3xl">
          {formatPoints(totals[playerId])}
        </b>
      </div>
      <div
        className={`flex h-3.5 border-2 bg-dark-custom/70 shadow-[4px_4px_0_#000] sm:h-5.5 sm:border-3 ${isRightSide ? 'justify-end' : ''} ${isActive ? 'border-primary' : 'border-white'}`}
      >
        <div
          className={`h-full transition-[width] duration-500 ${PLAYER_STYLES[playerId].background}`}
          style={{ width: `${(totals[playerId] / Math.max(1, ...totals)) * 100}%` }}
        />
      </div>
      <div
        className={`font-display text-sm tracking-wider text-white/80 uppercase sm:text-base ${TEXT_SHADOW_CLASS}`}
      >
        Défausses{' '}
        <b className="font-normal text-white tabular-nums">
          {discardsLeft(match.players[playerId])}/{GAME.maxDiscards}
        </b>
      </div>
    </div>
  )
}
