/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'
import { controllers } from '#generated/controllers'

router.get('/', () => {
  return { hello: 'world' }
})

router
  .group(() => {
    router
      .group(() => {
        router.post('signup', [controllers.NewAccount, 'store'])
        router.post('login', [controllers.AccessTokens, 'store'])
        router.post('login/verify', [controllers.AccessTokens, 'verify2fa']).use(middleware.auth())
      })
      .prefix('auth')
      .as('auth')

    //example route
    router.get('card', [controllers.Cards, 'show'])

    router
      .group(() => {
        router.get('me', [controllers.Profile, 'show'])
        router.post('avatar', [controllers.Profile, 'uploadAvatar'])
        router.patch('profile', [controllers.Profile, 'update'])
        router.post('logout', [controllers.AccessTokens, 'destroy']).as('logout')
        router.post('2fa/generate', [controllers.TwoFactorAuths, 'generate'])
        router.post('2fa/enable', [controllers.TwoFactorAuths, 'enable'])
        router.patch('password', [controllers.Profile, 'updatePassword'])
      })
      .prefix('account')
      .as('account')
      .use(middleware.auth())
      .use(middleware.requireFullAccess())

    router
      .group(() => {
        router.post('/', [controllers.Games, 'store'])
        router.get('/', [controllers.Games, 'index'])
        router.get('/:id', [controllers.Games, 'show'])
        router.post('/:id/leave', [controllers.Games, 'leave'])
      })
      .prefix('games')
      .as('games')
      .use(middleware.auth())
      .use(middleware.requireFullAccess())
  })
  .prefix('/api/v1')
