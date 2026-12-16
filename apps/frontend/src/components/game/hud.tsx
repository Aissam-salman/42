import type { CSSProperties } from 'react'
import { GAME, PLAYER_IDS, discardsLeft, totalScore } from '@api-starter-kit/engine'
import { formatClock, formatPoints } from './format'
import { HEAT_MIN, SCORE_GOAL, flameOf, heatOf } from './heat'
import { PLAYER_NAMES, PLAYER_STYLES } from './players'
import type { HudProps, PlayerScoreBarProps } from './models'
import { ScoreDrawer } from './score-drawer'

/** Deux barres façon jeu de combat, chrono au centre. */
export function Hud({ match, activePlayerId, remainingMs, names = PLAYER_NAMES }: HudProps) {
  const { rounds, turnSeconds } = GAME
  const secondsLeft = Math.ceil(remainingMs / 1000)
  const clockColor =
    activePlayerId === null
      ? 'text-white/50'
      : secondsLeft <= 5
        ? 'animate-pulse text-red-custom'
        : 'text-primary'

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-3 sm:gap-6 short:gap-3">
      {PLAYER_IDS.map((id) => (
        <PlayerScoreBar
          key={id}
          match={match}
          playerId={id}
          isActive={id === activePlayerId}
          name={names[id]}
        />
      ))}
      <div className="col-start-2 row-start-1 flex min-w-[70px] flex-col items-center sm:min-w-[120px]">
        <div className="font-display text-sm tracking-widest text-white/80 uppercase sm:text-lg short:text-sm text-shadow-hard">
          Manche{' '}
          <b className="font-normal text-white tabular-nums">
            {Math.min(match.round + 1, rounds)}/{rounds}
          </b>
        </div>
        <div
          className={`px-3 font-display text-4xl leading-none tabular-nums [text-shadow:0_4px_0_#000] sm:text-6xl short:text-4xl ${clockColor}`}
        >
          {formatClock(secondsLeft)}
        </div>
        <div className="h-1.5 w-full bg-white/15">
          <div
            className="h-full bg-primary transition-[width] duration-200 ease-linear"
            style={{ width: `${(remainingMs / (turnSeconds * 1000)) * 100}%` }}
          />
        </div>
        <ScoreDrawer match={match} />
      </div>
    </div>
  )
}

function PlayerScoreBar({ match, playerId, isActive, name }: PlayerScoreBarProps) {
  const total = totalScore(match.players[playerId])
  const heat = heatOf(total)
  const isHot = heat >= HEAT_MIN
  const isRightSide = playerId === 1
  const flameCount = isHot ? Math.round(heat * 9) : 0
  return (
    <div
      className={`row-start-1 flex min-w-0 flex-col gap-1 ${isRightSide ? 'col-start-3 text-right' : 'col-start-1'}`}
      style={{ '--heat': heat } as CSSProperties}
    >
      <div
        className={`flex items-baseline justify-between gap-2 font-display text-lg tracking-wider uppercase sm:text-2xl short:text-base text-shadow-hard ${isRightSide ? 'flex-row-reverse' : ''}`}
      >
        {/* Sur fond sombre : lisible par-dessus l'arène 3D et le dégradé */}
        <span
          className={`min-w-0 truncate rounded-sm bg-dark-custom/80 px-1.5 ${PLAYER_STYLES[playerId].text}`}
        >
          {name}
        </span>
        <b
          className={`text-xl font-normal tabular-nums sm:text-3xl short:text-xl ${isHot ? 'heat-text heat-shake' : 'text-primary'}`}
        >
          {formatPoints(total)}
          <span className="ml-1 text-xs text-white/60 sm:text-sm">/ {SCORE_GOAL}</span>
        </b>
      </div>
      <div
        className={`relative flex h-3.5 border-2 bg-dark-custom/70 sm:h-5.5 sm:border-3 short:h-3.5 short:border-2 ${isRightSide ? 'justify-end' : ''} ${isActive ? 'border-primary' : 'border-white'} ${isHot ? 'heat-bar heat-shake' : 'shadow-[4px_4px_0_#000]'}`}
      >
        <div
          className={`h-full transition-[width] duration-500 ${PLAYER_STYLES[playerId].background}`}
          style={{ width: `${heat * 100}%` }}
        />
        {/* Flammes au bord du remplissage */}
        <div
          aria-hidden
          className="absolute top-0 h-0 w-0 transition-[left,right] duration-500"
          style={{ [isRightSide ? 'right' : 'left']: `${heat * 100}%` }}
        >
          {Array.from({ length: flameCount }, (_, i) => {
            const flame = flameOf(i)
            return (
              <span
                key={i}
                className="flame"
                style={
                  {
                    'left': flame.left,
                    '--dx': flame.dx,
                    '--dur': flame.dur,
                    '--delay': flame.delay,
                  } as CSSProperties
                }
              />
            )
          })}
        </div>
      </div>
      <div className="font-display text-sm tracking-wider text-white/80 uppercase sm:text-base short:text-xs text-shadow-hard">
        Défausses{' '}
        <b className="font-normal text-white tabular-nums">
          {discardsLeft(match.players[playerId])}/{GAME.maxDiscards}
        </b>
      </div>
    </div>
  )
}
