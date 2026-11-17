/* eslint-disable prettier/prettier */
import type { routes } from './index.ts'

export interface ApiDefinition {
  auth: {
    newAccount: {
      store: typeof routes['auth.new_account.store']
    }
    accessTokens: {
      store: typeof routes['auth.access_tokens.store']
      verify2Fa: typeof routes['auth.access_tokens.verify_2_fa']
    }
  }
  cards: {
    show: typeof routes['cards.show']
  }
  profile: {
    profile: {
      show: typeof routes['profile.profile.show']
      uploadAvatar: typeof routes['profile.profile.upload_avatar']
      update: typeof routes['profile.profile.update']
      updatePassword: typeof routes['profile.profile.update_password']
    }
    accessTokens: {
      destroy: typeof routes['profile.access_tokens.destroy']
    }
    twoFactorAuths: {
      generate: typeof routes['profile.two_factor_auths.generate']
      enable: typeof routes['profile.two_factor_auths.enable']
    }
  }
}
