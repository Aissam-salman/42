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
import app from '@adonisjs/core/services/app'
import autoSwaggerModule from 'adonis-autoswagger'
import type { AutoSwagger } from 'adonis-autoswagger/dist/autoswagger.js'
import swagger from '#config/swagger'
import { throttle } from './limiter.ts'

// CJS package: Node ESM exposes the instance under `default`, the frontend (bundler) typecheck doesn't
const autoSwagger = ((autoSwaggerModule as unknown as { default?: AutoSwagger }).default ??
  autoSwaggerModule) as unknown as AutoSwagger

router.get('/', () => {
  return { hello: 'world' }
})

// API docs, not exposed in production
if (!app.inProduction) {
  router.get('/swagger', async () => autoSwagger.docs(router.toJSON(), swagger))
  router.get('/docs', async () => autoSwagger.ui('/swagger', swagger))
}

router
  .group(() => {
    router
      .group(() => {
        router.post('signup', [controllers.NewAccount, 'store'])
        router.post('login', [controllers.AccessTokens, 'store'])
        router.post('login/verify', [controllers.AccessTokens, 'verifyTwoFa'])
      })
      .prefix('auth')
      .as('auth')
      .use(throttle)

    router
      .group(() => {
        router.get('friends', [controllers.Friends, 'index'])
        router.post('friends', [controllers.Friends, 'store'])
        router.get('friends/incoming', [controllers.Friends, 'incoming'])
        router.patch('friends/:id', [controllers.Friends, 'update'])
        router.delete('friends/:id', [controllers.Friends, 'destroy'])
        router.get('friends/search', [controllers.Friends, 'search'])
      })
      .use(middleware.auth())
      .use(middleware.requireFullAccess())

    //example route
    router.get('card', [controllers.Cards, 'show'])

    router
      .group(() => {
        router.get('me', [controllers.Profile, 'show'])
        router.get('stats', [controllers.Profile, 'stats'])
        router.post('avatar', [controllers.Profile, 'uploadAvatar'])
        router.patch('profile', [controllers.Profile, 'update'])
        router.post('logout', [controllers.AccessTokens, 'destroy']).as('logout')
        router.post('2fa/generate', [controllers.TwoFactorAuths, 'generate'])
        router.post('2fa/enable', [controllers.TwoFactorAuths, 'enable'])
        router.post('2fa/disable', [controllers.TwoFactorAuths, 'disable'])
        router.patch('password', [controllers.Profile, 'updatePassword'])
        router.delete('/', [controllers.Profile, 'destroy'])
      })
      .prefix('account')
      .as('account')
      .use(middleware.auth())
      .use(middleware.requireFullAccess())

    router
      .group(() => {
        router.post('/', [controllers.Games, 'store'])
        router.get('/', [controllers.Games, 'index'])
        router.get('/active', [controllers.Games, 'active'])
        router.post('/matchmake', [controllers.Games, 'matchmake'])
        router.post('/join', [controllers.Games, 'join'])
        router.get('/:id', [controllers.Games, 'show'])
        router.post('/:id/leave', [controllers.Games, 'leave'])
        router.post('/:id/ready', [controllers.Games, 'ready'])
        router.post('/:id/start', [controllers.Games, 'start'])
        router.post('/:id/reconnect', [controllers.Games, 'reconnect'])
        router.post('/:id/forfeit', [controllers.Games, 'forfeit'])
      })
      .prefix('games')
      .as('games')
      .use(middleware.auth())
      .use(middleware.requireFullAccess())
  })
  .prefix('/api/v1')
