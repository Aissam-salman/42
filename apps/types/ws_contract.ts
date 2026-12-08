/*
 * Contract ws
  client -> server
 * event        |  data          |  resp or dest
 * room:join    | ( room, name ) | ack ( ok, users ) or ( ok: false, error )
 * message:send | ( text )       | ack ( ok )
 * room:leave   | ()             | none
 * game:subscribe   | ( gameId )         | ack ( ok )  join the socket room of a game you are a member of
 * game:unsubscribe | ( gameId )         | none
 * game:action      | ( gameId, action ) | ack ( ok )  discard / play / timeout with the card ids
 * game:sync        | ( gameId )         | ack ( seed, players, actions, version, roundEndsAt )
  server -> client
 * message:new  | ( id, name, text, at ) | room with sender
 * room:user-joined | ( name ) | room without sender
 * room:user-left  | ( name ) | room whitout sender
 * lobby:updated      | ( gameId )                  | game room: refetch GET /games/:id
 * lobby:closed       | ( gameId )                  | game room: the lobby was deleted
 * game:started       | ( gameId )                  | game room: open /game/:id
 * game:action        | ( gameId, update )          | game room: action applied by the server
 * game:player-status | ( gameId, userId, status, graceEndsAt ) | game room
 * game:finished      | ( gameId, result )          | game room
 * */

 // PLAYLOADS
export interface SuccessJoinState {
  ok: true;
  users: string[];
}

export interface ErrorState {
  ok: false;
  error: string;
}

export type JoinState = SuccessJoinState | ErrorState

export type SendState = { ok: true } | ErrorState

// ---- Game ----
// Same shape as MatchAction in @api-starter-kit/engine (kept here so this package has no dependency)

/** What a client may ask: the server adds which player it is from the authenticated socket. */
export interface ClientGameAction {
  type: 'discard' | 'play' | 'timeout'
  cardIds: string[]
}

/** An action applied by the server, in the order every client must apply it. */
export type ServerGameAction =
  | { type: 'discard' | 'play' | 'timeout'; player: 0 | 1; cardIds?: string[] }
  | { type: 'nextRound' }

export interface GameUpdate {
  action: ServerGameAction
  /** 1 for the first action; a gap means a missed update: call game:sync */
  version: number
  /** End of the current round timer (ms timestamp), null between rounds */
  roundEndsAt: number | null
}

export interface SyncSuccess {
  ok: true
  seed: number
  /** players[0] is PlayerId 0 */
  players: [number, number]
  actions: ServerGameAction[]
  version: number
  roundEndsAt: number | null
}

export type SyncState = SyncSuccess | ErrorState

export type FinishReason = 'score' | 'forfeit' | 'abandon' | 'cancelled'

export interface GameResult {
  /** null on a draw or a cancelled game */
  winnerId: number | null
  /** total points by user id */
  scores: Record<number, number>
  reason: FinishReason
}

export type PlayerConnection = 'disconnected' | 'back'

//EVENTS

// server listens
export interface ClientToServerEvents {
  'room:join': ( room: string, name: string, ack: (res: JoinState)=> void) => void
  'message:send': (text: string, ack: (res: SendState) => void) => void
  'room:leave': () => void
  'game:subscribe': (gameId: number, ack: (res: SendState) => void) => void
  'game:unsubscribe': (gameId: number) => void
  'game:action': (gameId: number, action: ClientGameAction, ack: (res: SendState) => void) => void
  'game:sync': (gameId: number, ack: (res: SyncState) => void) => void
}

// server  emits
export interface ServerToClientEvents {
  'message:new': (id: number, name: string, text: string, at: number) => void
  'room:user-joined': (name: string) => void
  'room:user-left': (name: string) => void
  'lobby:updated': (gameId: number) => void
  'lobby:closed': (gameId: number) => void
  'game:started': (gameId: number) => void
  'game:action': (gameId: number, update: GameUpdate) => void
  'game:player-status': (
    gameId: number,
    userId: number,
    status: PlayerConnection,
    graceEndsAt: number | null
  ) => void
  'game:finished': (gameId: number, result: GameResult) => void
}

export type InterServerEvents = Record<string, never>

export interface SocketData {
  // set by the auth middleware on connection (start/ws.ts)
  userId: number
  nickname: string
  name?: string
  room?: string
}
