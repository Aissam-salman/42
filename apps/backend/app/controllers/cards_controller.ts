import type { HttpContext } from '@adonisjs/core/http'

import Card from '#models/card'
import Family from '#models/family'
import CardTransformer from '#transformers/card_transformer'

export default class CardsController {
  /**
   * @show
   * @summary Example card (placeholder)
   * @responseBody 200 - {"data":{"card":{"name":"Card 1","value":1,"imageUrl":"https://example.com/card1.png"}}}
   */
  async show({ serialize }: HttpContext) {
    // const cards = await Card.query()
    // 	.preload('family')
    // 	.orderBy('value', 'asc')

    const family = new Family()
    family.name = 'Family 1'

    const card = new Card()
    card.name = 'Card 1'
    card.imageUrl = 'https://example.com/card1.png'
    card.value = 1
    card.familyId = family.id

    return serialize({
      card: CardTransformer.transform(card),
    })
  }
}
