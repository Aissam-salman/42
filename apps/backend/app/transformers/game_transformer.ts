import { BaseTransformer } from '@adonisjs/core/transformers'
import Game from '#models/game'

export default class GameTransformer extends BaseTransformer<Game> {
  toObject() {
    return this.pick(this.resource, ['id'])
  }
}