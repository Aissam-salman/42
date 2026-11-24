import type { HttpContext } from '@adonisjs/core/http'
import LobbyService from '#services/lobby_service'
import GameTransformer from '#transformers/game_transformer'
import { createGameValidator, gameIdParamValidator } from '#validators/game'
import { inject } from '@adonisjs/core'

@inject()
export default class GamesController {
  protected lobbyService: LobbyService

  constructor(lobbyService: LobbyService) {
    this.lobbyService = lobbyService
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
   * @show
   * @summary Get a lobby
   * @description Private lobbies are only visible to their members.
   * @paramPath id - Game id - @type(number) @required
   * @responseBody 200 - {"data":{"id":1,"status":"WAITING","hostId":1,"isPrivate":false,"minPlayers":2,"maxPlayers":4,"inviteCode":"A1B2C3D4E5F6","inviteExpiresAt":"2026-11-23T10:00:00.000+00:00","currentTurnUserId":1,"winnerId":2,"stateVersion":0,"startedAt":"2026-11-22T10:05:00.000+00:00","finishedAt":"2026-11-22T10:30:00.000+00:00","createdAt":"2026-11-22T10:00:00.000+00:00","updatedAt":"2026-11-22T10:00:00.000+00:00","playersCount":1,"players":[{"id":1,"gameId":1,"userId":1,"score":0,"turnOrder":1,"playerStatus":"JOINED","disconnectedAt":"2026-11-22T10:10:00.000+00:00","createdAt":"2026-11-22T10:00:00.000+00:00","updatedAt":"2026-11-22T10:00:00.000+00:00","user":{"id":1,"nickname":"neo42","initials":"NE","avatarUrl":"http://localhost:3333/uploads/avatars/default-avatar.png"}}]}}
   * @responseBody 403 - {"message":"You do not have access to this private game"}
   * @responseBody 404 - {"message":"Game not found"}
   */
  async show({ auth, params, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const { id } = await gameIdParamValidator.validate(params)

    const game = await this.lobbyService.getLobby(id, user.id)
    return serialize(GameTransformer.transform(game))
  }

  /**
   * @leave
   * @summary Leave a lobby
   * @description Only before the game starts. If the host leaves, the next player becomes host; the lobby is deleted when empty.
   * @paramPath id - Game id - @type(number) @required
   * @responseBody 200 - {"data":{"gameId":1,"deleted":false,"newHostId":2}}
   * @responseBody 403 - {"message":"You are not a member of this lobby"}
   * @responseBody 404 - {"message":"Game not found"}
   * @responseBody 409 - {"message":"You can only leave a lobby before the game starts"}
   */
  async leave({ auth, params, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const { id } = await gameIdParamValidator.validate(params)

    const result = await this.lobbyService.leaveLobby(id, user.id)

    return serialize({
      gameId: id,
      deleted: result.deleted,
      newHostId: result.newHostId,
    })
  }
}
