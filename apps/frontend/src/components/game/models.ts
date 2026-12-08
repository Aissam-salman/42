// Tous les modèles du jeu au même endroit : les types du moteur, puis ceux de l'interface.
// Les définitions du moteur vivent dans apps/engine/src/types.ts (partagé avec le serveur) ;
// on les réexporte ici pour n'avoir qu'un seul fichier à ouvrir.

import type { Dispatch, ReactNode } from 'react'
import type { Card, MatchAction, MatchState, PlayerId, ScoreResult } from '@api-starter-kit/engine'

// ─── Moteur ───

export type {
  Card,
  HandId,
  MatchAction,
  MatchState,
  PlayerId,
  PlayerState,
  Rank,
  ScoreResult,
  ScoreStep,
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

// ─── HUD (hud.tsx) ───

export interface HudProps {
  match: MatchState
  /** Le joueur dont le chrono tourne ; null entre deux tours. */
  activePlayerId: PlayerId | null
  remainingMs: number
}

export interface PlayerScoreBarProps {
  match: MatchState
  playerId: PlayerId
  isActive: boolean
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
}

/** Props communes au tableau des manches, au bilan de manche et au tiroir des scores. */
export interface MatchViewProps {
  match: MatchState
}
