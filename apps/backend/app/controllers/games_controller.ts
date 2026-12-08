import type { HttpContext } from '@adonisjs/core/http'
import GameLifecycleService from '#services/game_lifecycle_service'
import LobbyService from '#services/lobby_service'
import ReconnectionService from '#services/reconnection_service'
import GameTransformer from '#transformers/game_transformer'
import {
  createGameValidator,
  gameIdParamValidator,
  joinGameValidator,
  setReadyValidator,
} from '#validators/game'
import { inject } from '@adonisjs/core'
import realtime from '#services/realtime'
import matchService from '#services/match_service'
import { GAME_STATUS } from '../constants/game.ts'

@inject()
export default class GamesController {
  protected lobbyService: LobbyService
  protected gameLifecycleService: GameLifecycleService
  protected reconnectionService: ReconnectionService

  constructor(
    lobbyService: LobbyService,
    gameLifecycleService: GameLifecycleService,
    reconnectionService: ReconnectionService
  ) {
    this.lobbyService = lobbyService
    this.gameLifecycleService = gameLifecycleService
    this.reconnectionService = reconnectionService
  }
  /**
   * @store
   * @summary Create a lobby
   * @description The current user becomes the host. Private lobbies get an invite code valid 24h. minPlayers/maxPlayers: 2-4, default 2 and 4. Nullable: inviteCode, inviteExpiresAt, currentTurnUserId, winnerId, startedAt, finishedAt, players[].turnOrder, players[].disconnectedAt.
   * @requestBody <createGameValidator>
   * @responseBody 201 - {"data":{"id":1,"status":"WAITING","hostId":1,"isPrivate":false,"minPlayers":2,"maxPlayers":4,"inviteCode":"A1B2C3D4E5F6","inviteExpiresAt":"2026-11-23T10:00:00.000+00:00","currentTurnUserId":1,"winnerId":2,"stateVersion":0,"startedAt":"2026-11-22T10:05:00.000+00:00","finishedAt":"2026-11-22T10:30:00.000+00:00","createdAt":"2026-11-22T10:00:00.000+00:00","updatedAt":"2026-11-22T10:00:00.000+00:00","playersCount":1,"players":[{"id":1,"gameId":1,"userId":1,"score":0,"turnOrder":1,"playerStatus":"JOINED","disconnectedAt":"2026-11-22T10:10:00.000+00:00","createdAt":"2026-11-22T10:00:00.000+00:00","updatedAt":"2026-11-22T10:00:00.000+00:00","user":{"id":1,"nickname":"neo42","initials":"NE","avatarUrl":"http://localhost:3333/uploads/avatars/default-avatar.png"}}]}}
   * @responseBody 409 - {"message":"You are already in an active game"}
   * @responseBody 422 - {"errors":[{"message":"The maxPlayers field must be greater than or equal to minPlayers","rule":"maxAtLeastMin","field":"maxPlayers"}]}
   */
  async store({ auth, request, response, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const payload = await request.validateUsing(createGameValidator)

    const game = await this.lobbyService.createLobby(user.id, payload)

    response.status(201)
    return serialize(GameTransformer.transform(game))
  }

  /**
   * @index
   * @summary List open public lobbies
   * @description Only WAITING, public and not full lobbies, newest first.
   * @responseBody 200 - {"data":[{"id":1,"status":"WAITING","hostId":1,"isPrivate":false,"minPlayers":2,"maxPlayers":4,"createdAt":"2026-11-22T10:00:00.000+00:00","playersCount":1}]}
   */
  async index({ serialize }: HttpContext) {
    const games = await this.lobbyService.listPublicLobbies()
    return serialize(GameTransformer.transform(games).useVariant('publicSummary'))
  }

  /**
   * @active
   * @summary Get the current user's active game
   * @description Returns the authenticated user's active (WAITING or IN_PROGRESS) game with non-LEFT players ordered by turnOrder ASC NULLS LAST, id ASC. Nullable: game (null when the user has no active game), game.inviteCode, game.inviteExpiresAt, game.currentTurnUserId, game.winnerId, game.startedAt, game.finishedAt, game.players[].turnOrder, game.players[].disconnectedAt.
   * @responseBody 200 - {"data":{"game":{"id":1,"status":"WAITING","hostId":1,"isPrivate":false,"minPlayers":2,"maxPlayers":4,"inviteCode":"A1B2C3D4E5F6","inviteExpiresAt":"2026-11-23T10:00:00.000+00:00","currentTurnUserId":1,"winnerId":2,"stateVersion":0,"startedAt":"2026-11-22T10:05:00.000+00:00","finishedAt":"2026-11-22T10:30:00.000+00:00","createdAt":"2026-11-22T10:00:00.000+00:00","updatedAt":"2026-11-22T10:00:00.000+00:00","playersCount":1,"players":[{"id":1,"gameId":1,"userId":1,"score":0,"turnOrder":1,"playerStatus":"JOINED","disconnectedAt":"2026-11-22T10:10:00.000+00:00","createdAt":"2026-11-22T10:00:00.000+00:00","updatedAt":"2026-11-22T10:00:00.000+00:00","user":{"id":1,"nickname":"neo42","initials":"NE","avatarUrl":"http://localhost:3333/uploads/avatars/default-avatar.png"}}]}}}
   */
  async active({ auth, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const game = await this.gameLifecycleService.getActiveGame(user.id)

    return serialize({
      game: game ? GameTransformer.transform(game).depth(2) : null,
    })
  }

  /**
   * @matchmake
   * @summary Matchmake into a public lobby
   * @description Safely claims a slot in the oldest open public WAITING lobby under concurrent requests, or creates a new public lobby (2-4 players) if none are available. Returns 200 when joining or re-entering an existing lobby and 201 when creating a new one. Nullable: inviteCode, inviteExpiresAt, currentTurnUserId, winnerId, startedAt, finishedAt, players[].turnOrder, players[].disconnectedAt.
   * @responseBody 200 - {"data":{"id":1,"status":"WAITING","hostId":1,"isPrivate":false,"minPlayers":2,"maxPlayers":4,"inviteCode":"A1B2C3D4E5F6","inviteExpiresAt":"2026-11-23T10:00:00.000+00:00","currentTurnUserId":1,"winnerId":2,"stateVersion":0,"startedAt":"2026-11-22T10:05:00.000+00:00","finishedAt":"2026-11-22T10:30:00.000+00:00","createdAt":"2026-11-22T10:00:00.000+00:00","updatedAt":"2026-11-22T10:00:00.000+00:00","playersCount":2,"players":[{"id":1,"gameId":1,"userId":1,"score":0,"turnOrder":1,"playerStatus":"JOINED","disconnectedAt":"2026-11-22T10:10:00.000+00:00","createdAt":"2026-11-22T10:00:00.000+00:00","updatedAt":"2026-11-22T10:00:00.000+00:00","user":{"id":1,"nickname":"neo42","initials":"NE","avatarUrl":"http://localhost:3333/uploads/avatars/default-avatar.png"}}]}}
   * @responseBody 201 - {"data":{"id":1,"status":"WAITING","hostId":1,"isPrivate":false,"minPlayers":2,"maxPlayers":4,"inviteCode":"A1B2C3D4E5F6","inviteExpiresAt":"2026-11-23T10:00:00.000+00:00","currentTurnUserId":1,"winnerId":2,"stateVersion":0,"startedAt":"2026-11-22T10:05:00.000+00:00","finishedAt":"2026-11-22T10:30:00.000+00:00","createdAt":"2026-11-22T10:00:00.000+00:00","updatedAt":"2026-11-22T10:00:00.000+00:00","playersCount":1,"players":[{"id":1,"gameId":1,"userId":1,"score":0,"turnOrder":1,"playerStatus":"JOINED","disconnectedAt":"2026-11-22T10:10:00.000+00:00","createdAt":"2026-11-22T10:00:00.000+00:00","updatedAt":"2026-11-22T10:00:00.000+00:00","user":{"id":1,"nickname":"neo42","initials":"NE","avatarUrl":"http://localhost:3333/uploads/avatars/default-avatar.png"}}]}}
   * @responseBody 409 - {"message":"You are already in an active game"}
   */
  async matchmake({ auth, response, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const { game, created } = await this.lobbyService.matchmake(user.id)

    if (created) {
      response.status(201)
    } else {
      realtime.toGame(game.id)?.emit('lobby:updated', game.id)
    }

    return serialize(GameTransformer.transform(game))
  }

  /**
   * @join
   * @summary Join a lobby by invite code
   * @description Joins a WAITING lobby via inviteCode (case-insensitive), enforcing invite expiry (410 E_INVITE_EXPIRED), WAITING status (409 E_GAME_NOT_WAITING), maxPlayers (409 E_LOBBY_FULL), and single active game membership (409 E_ALREADY_IN_ACTIVE_GAME). Re-entering the same waiting lobby is idempotent. Nullable: inviteCode, inviteExpiresAt, currentTurnUserId, winnerId, startedAt, finishedAt, players[].turnOrder, players[].disconnectedAt.
   * @requestBody <joinGameValidator>
   * @responseBody 200 - {"data":{"id":1,"status":"WAITING","hostId":1,"isPrivate":true,"minPlayers":2,"maxPlayers":4,"inviteCode":"A1B2C3D4E5F6","inviteExpiresAt":"2026-11-23T10:00:00.000+00:00","currentTurnUserId":1,"winnerId":2,"stateVersion":0,"startedAt":"2026-11-22T10:05:00.000+00:00","finishedAt":"2026-11-22T10:30:00.000+00:00","createdAt":"2026-11-22T10:00:00.000+00:00","updatedAt":"2026-11-22T10:00:00.000+00:00","playersCount":2,"players":[{"id":1,"gameId":1,"userId":1,"score":0,"turnOrder":1,"playerStatus":"JOINED","disconnectedAt":"2026-11-22T10:10:00.000+00:00","createdAt":"2026-11-22T10:00:00.000+00:00","updatedAt":"2026-11-22T10:00:00.000+00:00","user":{"id":1,"nickname":"neo42","initials":"NE","avatarUrl":"http://localhost:3333/uploads/avatars/default-avatar.png"}}]}}
   * @responseBody 404 - {"message":"Invalid invite code"}
   * @responseBody 409 - {"message":"Lobby is full | This lobby is no longer accepting players | You are already in an active game"}
   * @responseBody 410 - {"message":"This invite code has expired"}
   * @responseBody 422 - {"errors":[{"message":"The inviteCode field must be defined","rule":"required","field":"inviteCode"}]}
   */
  async join({ auth, request, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const { inviteCode } = await request.validateUsing(joinGameValidator)

    const game = await this.lobbyService.joinByInviteCode(user.id, inviteCode)
    realtime.toGame(game.id)?.emit('lobby:updated', game.id)
    return serialize(GameTransformer.transform(game))
  }

  /**
   * @show
   * @summary Get a lobby
   * @description Private lobbies are only visible to their members. Nullable: inviteCode, inviteExpiresAt, currentTurnUserId, winnerId, startedAt, finishedAt, players[].turnOrder, players[].disconnectedAt.
   * @paramPath id - Game id - @type(number) @required
   * @responseBody 200 - {"data":{"id":1,"status":"WAITING","hostId":1,"isPrivate":false,"minPlayers":2,"maxPlayers":4,"inviteCode":"A1B2C3D4E5F6","inviteExpiresAt":"2026-11-23T10:00:00.000+00:00","currentTurnUserId":1,"winnerId":2,"stateVersion":0,"startedAt":"2026-11-22T10:05:00.000+00:00","finishedAt":"2026-11-22T10:30:00.000+00:00","createdAt":"2026-11-22T10:00:00.000+00:00","updatedAt":"2026-11-22T10:00:00.000+00:00","playersCount":1,"players":[{"id":1,"gameId":1,"userId":1,"score":0,"turnOrder":1,"playerStatus":"JOINED","disconnectedAt":"2026-11-22T10:10:00.000+00:00","createdAt":"2026-11-22T10:00:00.000+00:00","updatedAt":"2026-11-22T10:00:00.000+00:00","user":{"id":1,"nickname":"neo42","initials":"NE","avatarUrl":"http://localhost:3333/uploads/avatars/default-avatar.png"}}]}}
   * @responseBody 403 - {"message":"You do not have access to this private game"}
   * @responseBody 404 - {"message":"Game not found"}
   * @responseBody 422 - {"errors":[{"message":"The id field must be a number","rule":"number","field":"params.id"}]}
   */
  async show({ auth, request, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const {
      params: { id },
    } = await request.validateUsing(gameIdParamValidator)

    const game = await this.lobbyService.getLobby(id, user.id)
    return serialize(GameTransformer.transform(game))
  }

  /**
   * @leave
   * @summary Leave a lobby
   * @description Only before the game starts. If the host leaves, the next player becomes host; the lobby is deleted when empty. Nullable: newHostId (null when deleted is true).
   * @paramPath id - Game id - @type(number) @required
   * @responseBody 200 - {"data":{"gameId":1,"deleted":false,"newHostId":2}}
   * @responseBody 403 - {"message":"You are not a member of this lobby"}
   * @responseBody 404 - {"message":"Game not found"}
   * @responseBody 409 - {"message":"You can only leave a lobby before the game starts"}
   * @responseBody 422 - {"errors":[{"message":"The id field must be a number","rule":"number","field":"params.id"}]}
   */
  async leave({ auth, request, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const {
      params: { id },
    } = await request.validateUsing(gameIdParamValidator)

    const result = await this.lobbyService.leaveLobby(id, user.id)
    realtime.toGame(id)?.emit(result.deleted ? 'lobby:closed' : 'lobby:updated', id)

    return serialize({
      gameId: id,
      deleted: result.deleted,
      newHostId: result.newHostId,
    })
  }

  /**
   * @ready
   * @summary Set player ready state in a lobby
   * @description Toggles the authenticated lobby member between READY (ready: true) and JOINED (ready: false), clearing disconnectedAt. Only allowed while the game is WAITING and idempotent on repeated calls. Nullable: inviteCode, inviteExpiresAt, currentTurnUserId, winnerId, startedAt, finishedAt, players[].turnOrder, players[].disconnectedAt.
   * @paramPath id - Game id - @type(number) @required
   * @requestBody <setReadyValidator>
   * @responseBody 200 - {"data":{"id":1,"status":"WAITING","hostId":1,"isPrivate":false,"minPlayers":2,"maxPlayers":4,"inviteCode":"A1B2C3D4E5F6","inviteExpiresAt":"2026-11-23T10:00:00.000+00:00","currentTurnUserId":1,"winnerId":2,"stateVersion":0,"startedAt":"2026-11-22T10:05:00.000+00:00","finishedAt":"2026-11-22T10:30:00.000+00:00","createdAt":"2026-11-22T10:00:00.000+00:00","updatedAt":"2026-11-22T10:00:00.000+00:00","playersCount":2,"players":[{"id":1,"gameId":1,"userId":1,"score":0,"turnOrder":1,"playerStatus":"READY","disconnectedAt":"2026-11-22T10:10:00.000+00:00","createdAt":"2026-11-22T10:00:00.000+00:00","updatedAt":"2026-11-22T10:00:00.000+00:00","user":{"id":1,"nickname":"neo42","initials":"NE","avatarUrl":"http://localhost:3333/uploads/avatars/default-avatar.png"}}]}}
   * @responseBody 403 - {"message":"You are not a member of this lobby"}
   * @responseBody 404 - {"message":"Game not found"}
   * @responseBody 409 - {"message":"You can only change ready status before the game starts"}
   * @responseBody 422 - {"errors":[{"message":"The ready field must be a boolean","rule":"boolean","field":"ready"}]}
   */
  async ready({ auth, request, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const {
      ready,
      params: { id },
    } = await request.validateUsing(setReadyValidator)

    const game = await this.gameLifecycleService.setPlayerReady(id, user.id, ready)
    realtime.toGame(id)?.emit('lobby:updated', id)
    return serialize(GameTransformer.transform(game))
  }

  /**
   * @start
   * @summary Start a game from a waiting lobby
   * @description Host-only action. Transitions a WAITING lobby to IN_PROGRESS once at least minPlayers active players are present and all non-host active players are READY. Shuffles turn order (1..N), sets active players to PLAYING, sets currentTurnUserId to turnOrder 1, sets startedAt, and increments stateVersion. Nullable: inviteCode, inviteExpiresAt, currentTurnUserId, winnerId, startedAt, finishedAt, players[].turnOrder, players[].disconnectedAt.
   * @paramPath id - Game id - @type(number) @required
   * @responseBody 200 - {"data":{"id":1,"status":"IN_PROGRESS","hostId":1,"isPrivate":false,"minPlayers":2,"maxPlayers":4,"inviteCode":"A1B2C3D4E5F6","inviteExpiresAt":"2026-11-23T10:00:00.000+00:00","currentTurnUserId":1,"winnerId":2,"stateVersion":1,"startedAt":"2026-11-22T10:05:00.000+00:00","finishedAt":"2026-11-22T10:30:00.000+00:00","createdAt":"2026-11-22T10:00:00.000+00:00","updatedAt":"2026-11-22T10:00:00.000+00:00","playersCount":2,"players":[{"id":1,"gameId":1,"userId":1,"score":0,"turnOrder":1,"playerStatus":"PLAYING","disconnectedAt":"2026-11-22T10:10:00.000+00:00","createdAt":"2026-11-22T10:00:00.000+00:00","updatedAt":"2026-11-22T10:00:00.000+00:00","user":{"id":1,"nickname":"neo42","initials":"NE","avatarUrl":"http://localhost:3333/uploads/avatars/default-avatar.png"}}]}}
   * @responseBody 403 - {"message":"Only the lobby host can start the game"}
   * @responseBody 404 - {"message":"Game not found"}
   * @responseBody 409 - {"message":"Game has already started or ended | Not enough players to start the game | All players must be ready before starting the game"}
   * @responseBody 422 - {"errors":[{"message":"The id field must be a number","rule":"number","field":"params.id"}]}
   */
  async start({ auth, request, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const {
      params: { id },
    } = await request.validateUsing(gameIdParamValidator)

    const game = await this.gameLifecycleService.startGame(id, user.id)
    await matchService.start(game)
    realtime.toGame(id)?.emit('game:started', id)
    return serialize(GameTransformer.transform(game))
  }

  /**
   * @reconnect
   * @summary Reconnect to an active game
   * @description Restores a DISCONNECTED player back to JOINED (WAITING) or PLAYING (IN_PROGRESS) and clears disconnectedAt when within the 60s grace period; idempotent if already JOINED, READY, or PLAYING. If the caller's grace period has elapsed, persists the eviction (transferring hostId or deleting a WAITING lobby, or marking LEFT and advancing turn, finishing, or cancelling an IN_PROGRESS game) and returns 410 E_RECONNECT_EXPIRED. In IN_PROGRESS games, also lazily expires other timed-out players and finishes the game with the caller as winnerId if they are the sole remaining active player. Nullable: inviteCode, inviteExpiresAt, currentTurnUserId, winnerId, startedAt, finishedAt, players[].turnOrder, players[].disconnectedAt.
   * @paramPath id - Game id - @type(number) @required
   * @responseBody 200 - {"data":{"id":1,"status":"IN_PROGRESS","hostId":1,"isPrivate":false,"minPlayers":2,"maxPlayers":4,"inviteCode":"A1B2C3D4E5F6","inviteExpiresAt":"2026-11-23T10:00:00.000+00:00","currentTurnUserId":1,"winnerId":2,"stateVersion":1,"startedAt":"2026-11-22T10:05:00.000+00:00","finishedAt":"2026-11-22T10:30:00.000+00:00","createdAt":"2026-11-22T10:00:00.000+00:00","updatedAt":"2026-11-22T10:00:00.000+00:00","playersCount":2,"players":[{"id":1,"gameId":1,"userId":1,"score":0,"turnOrder":1,"playerStatus":"PLAYING","disconnectedAt":"2026-11-22T10:10:00.000+00:00","createdAt":"2026-11-22T10:00:00.000+00:00","updatedAt":"2026-11-22T10:00:00.000+00:00","user":{"id":1,"nickname":"neo42","initials":"NE","avatarUrl":"http://localhost:3333/uploads/avatars/default-avatar.png"}}]}}
   * @responseBody 403 - {"message":"You are not a member of this game"}
   * @responseBody 404 - {"message":"Game not found"}
   * @responseBody 409 - {"message":"Game is no longer active | You already left this game"}
   * @responseBody 410 - {"message":"Reconnect grace period has expired"}
   * @responseBody 422 - {"errors":[{"message":"The id field must be a number","rule":"number","field":"params.id"}]}
   */
  async reconnect({ auth, request, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const {
      params: { id },
    } = await request.validateUsing(gameIdParamValidator)

    const game = await this.reconnectionService.reconnect(id, user.id)
    if (game.status === GAME_STATUS.IN_PROGRESS) {
      matchService.playerBack(id, user.id)
    } else {
      realtime.toGame(id)?.emit('lobby:updated', id)
    }
    return serialize(GameTransformer.transform(game))
  }

  /**
   * @forfeit
   * @summary Forfeit an in-progress game
   * @description Marks the authenticated player as LEFT in an IN_PROGRESS game (clearing disconnectedAt), lazily expires any timed-out DISCONNECTED peers, increments stateVersion, and resolves game state: cancels the game (winnerId null) if 0 active players remain, finishes the game awarding winnerId to the sole remaining active player if 1 remains, or advances currentTurnUserId to the next PLAYING player in turnOrder wrap-around if 2 or more remain and it was the forfeiter's turn. Pre-game exits must use POST /api/v1/games/:id/leave. Nullable: inviteCode, inviteExpiresAt, currentTurnUserId, winnerId, startedAt, finishedAt, players[].turnOrder, players[].disconnectedAt.
   * @paramPath id - Game id - @type(number) @required
   * @responseBody 200 - {"data":{"id":1,"status":"FINISHED","hostId":1,"isPrivate":false,"minPlayers":2,"maxPlayers":4,"inviteCode":"A1B2C3D4E5F6","inviteExpiresAt":"2026-11-23T10:00:00.000+00:00","currentTurnUserId":2,"winnerId":2,"stateVersion":2,"startedAt":"2026-11-22T10:05:00.000+00:00","finishedAt":"2026-11-22T10:30:00.000+00:00","createdAt":"2026-11-22T10:00:00.000+00:00","updatedAt":"2026-11-22T10:00:00.000+00:00","playersCount":1,"players":[{"id":2,"gameId":1,"userId":2,"score":0,"turnOrder":2,"playerStatus":"PLAYING","disconnectedAt":"2026-11-22T10:10:00.000+00:00","createdAt":"2026-11-22T10:00:00.000+00:00","updatedAt":"2026-11-22T10:00:00.000+00:00","user":{"id":2,"nickname":"trinity","initials":"TR","avatarUrl":"http://localhost:3333/uploads/avatars/default-avatar.png"}}]}}
   * @responseBody 403 - {"message":"You are not a member of this game"}
   * @responseBody 404 - {"message":"Game not found"}
   * @responseBody 409 - {"message":"Game is not in progress | You already left this game"}
   * @responseBody 422 - {"errors":[{"message":"The id field must be a number","rule":"number","field":"params.id"}]}
   */
  async forfeit({ auth, request, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const {
      params: { id },
    } = await request.validateUsing(gameIdParamValidator)

    const game = await this.reconnectionService.forfeit(id, user.id)
    await matchService.endFromGame(game, 'forfeit')
    return serialize(GameTransformer.transform(game))
  }
}
