import type { loginUser } from '@/pages/auth/login'
import type { updateUser } from '@/pages/auth/profil/profil'
import type { createUser } from '@/pages/auth/signup'
import { client } from '@lib/client'

export async function getCurrentUserWithToken() {
  return await client.api.account.profile.show({}).safe()
}

export async function register(newUser: createUser) {
  const data = {
    body: {
      nickname: newUser.nickname,
      email: newUser.email,
      password: newUser.password,
      passwordConfirmation: newUser.confirm_password,
    },
  }
  return await client.api.auth.newAccount.store(data).safe()
}

export async function signin(user: loginUser) {
  const data = {
    body: {
      email: user.email,
      password: user.password,
    },
  }
  return await client.api.auth.accessTokens.store(data).safe()
}

export async function updateUser(updated_user: updateUser) {
  const data = {
    body: {
      nickname: updated_user.nickname,
      email: updated_user.email,
    },
  }
  //FIX: update from backend maybe email ???
  return await client.api.account.profile.update(data).safe()
}

export async function updateAvatar(file: File | Blob) {
  const data = {
    body: {
      avatar: file,
    },
  }
  return await client.api.account.profile.uploadAvatar(data).safe()
}
