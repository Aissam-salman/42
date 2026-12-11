// Tous les modèles du jeu au même endroit : les types du moteur, puis ceux de l'interface.
// Les définitions du moteur vivent dans apps/engine/src/types.ts (partagé avec le serveur) ;
// on les réexporte ici pour n'avoir qu'un seul fichier à ouvrir.

import type { Dispatch, ReactNode } from 'react'
import type {
  Card,
  MatchAction,
  MatchState,
  PlayerId,
  ScoreResult,
} from '@api-starter-kit/engine'
import type { ArenaInputs } from '@components/arena/use-arena'
import type { createPrivateGame } from './games-api'

// ─── Moteur ───

export type {
  MatchAction,
  MatchState,
  PlayerId,
  Rank,
  SuitId,
} from '@api-starter-kit/engine'

// ─── Table de jeu (match-table.tsx) ───

/** L'écran se déduit de l'état du match et du chrono, jamais stocké. */
export type Screen = 'waitingForPlayer' | 'playing' | 'showingPlay' | 'roundSummary'

export interface MatchTableProps {
  match: MatchState
  dispatch: Dispatch<MatchAction>
  onNewMatch: () => void
}

/** Panneau centré entre deux tours : un titre, puis un texte ou un bouton. */
export interface AnnouncementProps {
  title: string
  borderClass: string
  titleClass?: string
  children: ReactNode
}

// ─── Plateau (match-board.tsx) ───

export interface MatchBoardProps extends HudProps {
  /** Le tapis : le bilan de la manche ; rien quand il est vide. */
  mat?: ReactNode
  /** La main posée à afficher en badge (nom + points) ; null quand rien n'est montré. */
  played?: ScoreResult | null
  /** Le bas de l'écran : la main du joueur, ou le message entre deux tours. */
  children: ReactNode
}

// ─── HUD (hud.tsx) ───

export interface HudProps {
  match: MatchState
  /** Le joueur dont le chrono tourne ; null entre deux tours. */
  activePlayerId: PlayerId | null
  remainingMs: number
  /** Noms affichés au-dessus des barres ; « Joueur 1 / 2 » par défaut (partie locale). */
  names?: readonly [string, string]
}

export interface PlayerScoreBarProps {
  match: MatchState
  playerId: PlayerId
  isActive: boolean
  name: string
}

// ─── Main et cartes (hand-with-actions.tsx, card.tsx, card-face.tsx) ───

export interface HandWithActionsProps {
  match: MatchState
  playerId: PlayerId
  dispatch: Dispatch<MatchAction>
  onPlay: () => void
}

export interface CardProps {
  card: Card
  selected: boolean
  onClick: () => void
}

export interface CardFaceProps {
  card: Card
}

export interface CardArtProps {
  card: Card
  color: string
}

export interface FitTextProps {
  x: number
  y: number
  text: string
  size: number
  /** Largeur moyenne d'un caractère, en fraction de la taille. */
  charWidth: number
  maxWidth: number
  fill: string
}

/** Un point du dessin SVG d'une carte : [x, y]. */
export type Point = [number, number]

// ─── Scores (score-panel.tsx, round-results.tsx, score-drawer.tsx) ───

export interface ScorePanelProps {
  result: ScoreResult
  /** Aperçu de la sélection, pas encore posée : badge en pointillés, sans inclinaison. */
  isPreview?: boolean
}

/** Props communes au tableau des manches, au bilan de manche et au tiroir des scores. */
export interface MatchViewProps {
  match: MatchState
}

// ─── Lobby (écran d'accueil de /game) ───

/** Une partie du lobby telle que le back la renvoie : le type est déduit par Tuyau du contrôleur. */
export type LobbyGame = NonNullable<Awaited<ReturnType<typeof createPrivateGame>>[0]>['data']

/** Ce que montre l'écran d'accueil. */
export type HomeView = 'menu' | 'join' | 'waiting'

export interface GameHomeProps {
  onPlayLocal: () => void
}

export interface JoinFormProps {
  initialCode: string
  onJoined: (game: LobbyGame) => void
  onBack: () => void
}

export interface WaitingRoomProps {
  game: LobbyGame
  onLeft: () => void
}

export interface LocalMatchProps {
  onQuit: () => void
}

// ─── Partie en ligne (online-match.tsx) ───

export interface OnlineMatchProps {
  gameId: number
}

// ─── Scène de jeu (game-stage.tsx) ───

export interface GameStageProps {
  /** Ce que montre l'arène 3D, posée en fond derrière le plateau (chargée à la demande). */
  arena: ArenaInputs
  /** Reçoit le bouton « Plein écran » (null quand il n'a pas lieu d'être) pour le ranger où il faut. */
  children: (fullscreenButton: ReactNode) => ReactNode
}
