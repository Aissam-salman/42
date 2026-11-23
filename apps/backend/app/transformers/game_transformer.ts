import { BaseTransformer } from '@adonisjs/core/transformers'
import type Game from '#models/game'
import GamesUserTransformer from '#transformers/games_user_transformer'

export default class GameTransformer extends BaseTransformer<Game> {
  toObject() {
    return {
      ...this.pick(this.resource, [
        'id',
        'status',
        'hostId',
        'isPrivate',
        'minPlayers',
        'maxPlayers',
        'inviteCode',
        'inviteExpiresAt',
        'currentTurnUserId',
        'winnerId',
        'stateVersion',
        'startedAt',
        'finishedAt',
        'createdAt',
        'updatedAt',
      ]),
      playersCount: this.resolvePlayersCount(),
      players: GamesUserTransformer.transform(this.whenLoaded(this.resource.players)),
    }
  }

  publicSummary() {
    return {
      ...this.pick(this.resource, [
        'id',
        'status',
        'hostId',
        'isPrivate',
        'minPlayers',
        'maxPlayers',
        'createdAt',
      ]),
      playersCount: this.resolvePlayersCount(),
    }
  }

  private resolvePlayersCount(): number | undefined {
    if (this.resource.$extras?.players_count !== undefined) {
      return Number(this.resource.$extras.players_count)
    }
    if (this.resource.players) {
      return this.resource.players.length
    }
    return undefined
  }
}
