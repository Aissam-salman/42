import { BaseTransformer } from '@adonisjs/core/transformers'
import type Card from '#models/card'

export default class CardTransformer extends BaseTransformer<Card> {
  toObject() {
    return this.pick(this.resource, [
      'id',
      'name',
      'value',
      'familyId',
      'imageUrl',
      'createdAt',
      'updatedAt',
    ])
  }
}
