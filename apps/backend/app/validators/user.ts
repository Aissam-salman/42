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

/**
 * Validator to use when updating user profile.
 * Expects `{ userId }` in metadata to exclude the current user from uniqueness checks.
 */
export const updateProfileValidator = vine.withMetaData<{ userId: number }>().create({
  nickname: vine
    .string()
    .trim()
    .minLength(3)
    .maxLength(20)
    .alphaNumeric()
    .unique(async (db, value, field) => {
      const user = await db
        .from('users')
        .where('nickname', value)
        .whereNot('id', field.meta.userId)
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
