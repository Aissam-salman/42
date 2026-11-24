import vine from '@vinejs/vine'

/**
 * Shared rules for email and password.
 */
const email = () => vine.string().email().maxLength(254)
const password = () => vine.string().minLength(8).maxLength(32)

/**
 * Validator to use when performing self-signup
 */
export const signupValidator = vine.create({
  nickname: vine
    .string()
    .trim()
    .minLength(3)
    .maxLength(20)
    .alphaNumeric()
    .unique({ table: 'users', column: 'nickname' }),
  email: email().unique({ table: 'users', column: 'email' }),
  password: password(),
  passwordConfirmation: password().sameAs('password'),

  avatar: vine
    .file({
      size: '12mb',
      extnames: ['jpg', 'png', 'jpeg'],
    })
    .optional(),
})

/**
 * Validator to use before validating user credentials
 * during login
 */
export const loginValidator = vine.create({
  email: email(),
  password: vine.string(),
})

/**
 * Validator for a 6-digit TOTP code (2FA enable / login verify)
 */
export const twoFactorCodeValidator = vine.create({
  code: vine.string().trim().fixedLength(6),
})

export const avatarValidator = vine.create({
  avatar: vine.file({
    size: '12mb',
    extnames: ['jpg', 'png', 'jpeg'],
  }),
})

export const updateProfileValidator = (userId: number) =>
  vine.create({
    nickname: vine
      .string()
      .trim()
      .minLength(3)
      .maxLength(20)
      .alphaNumeric()
      .unique(async (db, value) => {
        const user = await db
          .from('users')

          .where('nickname', value)
          .whereNot('id', userId)
          .first()
        return !user
      })
      .optional(),
  })

export const updatePasswordValidator = vine.create({
  currentPassword: vine.string(),
  newPassword: password(),
  newPasswordConf: password().sameAs('newPassword'),
})
