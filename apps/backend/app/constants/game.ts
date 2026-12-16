export const GAME_STATUS = {
  WAITING: 'WAITING',
  IN_PROGRESS: 'IN_PROGRESS',
  FINISHED: 'FINISHED',
  CANCELLED: 'CANCELLED',
} as const

export type GameStatus = (typeof GAME_STATUS)[keyof typeof GAME_STATUS]

export const ACTIVE_GAME_STATUSES: GameStatus[] = [GAME_STATUS.WAITING, GAME_STATUS.IN_PROGRESS]

export const PLAYER_STATUS = {
  JOINED: 'JOINED',
  READY: 'READY',
  PLAYING: 'PLAYING',
  DISCONNECTED: 'DISCONNECTED',
  LEFT: 'LEFT',
} as const

export type PlayerStatus = (typeof PLAYER_STATUS)[keyof typeof PLAYER_STATUS]

export const PLAYER_RESULT = {
  WIN: 'WIN',
  LOSS: 'LOSS',
  DRAW: 'DRAW',
} as const

export type PlayerResult = (typeof PLAYER_RESULT)[keyof typeof PLAYER_RESULT]

export const LOBBY_LIMITS = {
  MIN_PLAYERS: 2,
  MAX_PLAYERS: 4,
  INVITE_TTL_HOURS: 24,
} as const

export const RECONNECTION_LIMITS = {
  GRACE_PERIOD_SECONDS: 60,
  /** Waiting room: short, just enough for a page reload, so a closed tab does not leave a ghost lobby. */
  LOBBY_GRACE_PERIOD_SECONDS: 15,
} as const
