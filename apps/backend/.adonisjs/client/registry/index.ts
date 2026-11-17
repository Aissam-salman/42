/* eslint-disable prettier/prettier */
import type { AdonisEndpoint } from '@tuyau/core/types'
import type { Registry } from './schema.d.ts'
import type { ApiDefinition } from './tree.d.ts'

export type { Route, Path } from './schema.d.ts'

const placeholder: any = {}

const routes = {
  'auth.new_account.store': {
    methods: ["POST"],
    pattern: '/api/v1/auth/signup',
    tokens: [[0,"api"],[0,"v1"],[0,"auth"],[0,"signup"]],
    types: placeholder as Registry['auth.new_account.store']['types'],
  },
  'auth.access_tokens.store': {
    methods: ["POST"],
    pattern: '/api/v1/auth/login',
    tokens: [[0,"api"],[0,"v1"],[0,"auth"],[0,"login"]],
    types: placeholder as Registry['auth.access_tokens.store']['types'],
  },
  'auth.access_tokens.verify_2_fa': {
    methods: ["POST"],
    pattern: '/api/v1/auth/login/verify',
    tokens: [[0,"api"],[0,"v1"],[0,"auth"],[0,"login"],[0,"verify"]],
    types: placeholder as Registry['auth.access_tokens.verify_2_fa']['types'],
  },
  'cards.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/card',
    tokens: [[0,"api"],[0,"v1"],[0,"card"]],
    types: placeholder as Registry['cards.show']['types'],
  },
  'profile.profile.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/account/profile',
    tokens: [[0,"api"],[0,"v1"],[0,"account"],[0,"profile"]],
    types: placeholder as Registry['profile.profile.show']['types'],
  },
  'profile.profile.upload_avatar': {
    methods: ["POST"],
    pattern: '/api/v1/account/avatar',
    tokens: [[0,"api"],[0,"v1"],[0,"account"],[0,"avatar"]],
    types: placeholder as Registry['profile.profile.upload_avatar']['types'],
  },
  'profile.profile.update': {
    methods: ["PATCH"],
    pattern: '/api/v1/account/profile',
    tokens: [[0,"api"],[0,"v1"],[0,"account"],[0,"profile"]],
    types: placeholder as Registry['profile.profile.update']['types'],
  },
  'profile.access_tokens.destroy': {
    methods: ["POST"],
    pattern: '/api/v1/account/logout',
    tokens: [[0,"api"],[0,"v1"],[0,"account"],[0,"logout"]],
    types: placeholder as Registry['profile.access_tokens.destroy']['types'],
  },
  'profile.two_factor_auths.generate': {
    methods: ["POST"],
    pattern: '/api/v1/account/2fa/generate',
    tokens: [[0,"api"],[0,"v1"],[0,"account"],[0,"2fa"],[0,"generate"]],
    types: placeholder as Registry['profile.two_factor_auths.generate']['types'],
  },
  'profile.two_factor_auths.enable': {
    methods: ["POST"],
    pattern: '/api/v1/account/2fa/enable',
    tokens: [[0,"api"],[0,"v1"],[0,"account"],[0,"2fa"],[0,"enable"]],
    types: placeholder as Registry['profile.two_factor_auths.enable']['types'],
  },
  'profile.profile.update_password': {
    methods: ["PATCH"],
    pattern: '/api/v1/account/password',
    tokens: [[0,"api"],[0,"v1"],[0,"account"],[0,"password"]],
    types: placeholder as Registry['profile.profile.update_password']['types'],
  },
} as const satisfies Record<string, AdonisEndpoint>

export { routes }

export const registry = {
  routes,
  $tree: {} as ApiDefinition,
}

declare module '@tuyau/core/types' {
  export interface UserRegistry {
    routes: typeof routes
    $tree: ApiDefinition
  }
}
