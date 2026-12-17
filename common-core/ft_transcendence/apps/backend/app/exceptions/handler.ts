import app from '@adonisjs/core/services/app'
import { type HttpContext, ExceptionHandler } from '@adonisjs/core/http'

/** PostgreSQL code of a unique constraint violation */
const UNIQUE_VIOLATION = '23505'

/** Unique constraints checked by a form: same answer as the validator, so the form shows it on the field. */
const UNIQUE_FIELDS: Record<string, string> = {
  users_nickname_unique: 'nickname',
  users_email_unique: 'email',
}

type UnknownError = { status?: number; code?: string; constraint?: string }

export default class HttpExceptionHandler extends ExceptionHandler {
  /**
   * In debug mode, the exception handler will display verbose errors
   * with pretty printed stack traces.
   */
  protected debug = !app.inProduction

  /**
   * The method is used for handling errors and returning
   * response to the client
   */
  async handle(error: unknown, ctx: HttpContext) {
    const { status = 500, code, constraint = '' } = (error ?? {}) as UnknownError

    // Two simultaneous requests can both pass the "already exists" check: the database refuses the second one
    if (code === UNIQUE_VIOLATION) {
      const field = UNIQUE_FIELDS[constraint]
      if (field) {
        const message = `The ${field} has already been taken`
        return ctx.response.status(422).send({
          errors: [{ message, rule: 'database.unique', field }],
        })
      }
      return ctx.response.status(409).send({ message: 'Already exists' })
    }

    // The message of an unexpected error can hold SQL or internals: it only goes to the logs
    if (status >= 500 && !this.debug) {
      return ctx.response.status(status).send({ message: 'Internal server error' })
    }

    return super.handle(error, ctx)
  }

  /**
   * The method is used to report error to the logging service or
   * the a third party error monitoring service.
   *
   * @note You should not attempt to send a response from this method.
   */
  async report(error: unknown, ctx: HttpContext) {
    return super.report(error, ctx)
  }
}
