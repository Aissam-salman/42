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
  //create new lobby with user as hostt
  async store({ auth, request, response, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const payload = await request.validateUsing(createGameValidator)

    const game = await this.lobbyService.createLobby(user.id, payload)

    response.status(201)
    return serialize(GameTransformer.transform(game))
  }

  async index({ serialize }: HttpContext) {
    const games = await this.lobbyService.listPublicLobbies()
    return serialize(GameTransformer.transform(games).useVariant('publicSummary'))
  }

  async show({ auth, params, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const { id } = await gameIdParamValidator.validate(params)

    const game = await this.lobbyService.getLobby(id, user.id)
    return serialize(GameTransformer.transform(game))
  }

  async leave({ auth, params }: HttpContext) {
    const user = auth.getUserOrFail()
    const { id } = await gameIdParamValidator.validate(params)

    const result = await this.lobbyService.leaveLobby(id, user.id)

    return {
      data: {
        gameId: id,
        deleted: result.deleted,
        newHostId: result.newHostId,
      },
    }
  }
}
