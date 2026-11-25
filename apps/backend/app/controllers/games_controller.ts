import type { HttpContext } from '@adonisjs/core/http'
import LobbyService from '#services/lobby_service'
import GameTransformer from '#transformers/game_transformer'
import { createGameValidator, gameIdParamValidator, joinGameValidator } from '#validators/game'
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

  async matchmake({ auth, response, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const { game, created } = await this.lobbyService.matchmake(user.id)

    if (created) {
      response.status(201)
    }

    return serialize(GameTransformer.transform(game))
  }

  async join({ auth, request, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const { inviteCode } = await request.validateUsing(joinGameValidator)

    const game = await this.lobbyService.joinByInviteCode(user.id, inviteCode)
    return serialize(GameTransformer.transform(game))
  }

  async show({ auth, params, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const { id } = await gameIdParamValidator.validate(params)

    const game = await this.lobbyService.getLobby(id, user.id)
    return serialize(GameTransformer.transform(game))
  }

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
