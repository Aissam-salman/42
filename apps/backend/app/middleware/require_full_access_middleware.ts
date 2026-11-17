import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

export default class RequireFullAccessMiddleware {
  async handle({ auth, response }: HttpContext, next: NextFn) {
    const token = auth.user?.currentAccessToken

    if (!token?.allows('*')) {
      return response.unauthorized({
        message: 'Unauthorized access. (meow)',
      })
    }

    const output = await next()
    return output
  }
}
