import type { loginUser } from '@/pages/auth/login'
import type { updateUser } from '@/pages/auth/profil/profil'
import type { updateUserPassword } from '@/pages/auth/profil/security'
import type { createUser } from '@/pages/auth/signup'
import { client } from '@lib/client'


export async function getCurrentUserWithToken() {
  return await client.api.account.profile.show({}).safe()
}

export async function getUserStats() {
  return await client.api.account.profile.stats({}).safe()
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

export async function updatePassword(params: updateUserPassword) {
  const data = {
    body: {
      newPassword: params.password,
      newPasswordConf: params.confirm_password,
      currentPassword: params.old_password,
    },
  }
  return await client.api.account.profile.updatePassword(data).safe()
}

export async function generateTwoFA() {
  return await client.api.account.twoFactorAuths.generate({}).safe()
}

export async function enableTwoFA(code: string) {
  const data = {
    body: {
      code,
    },
  }
  return await client.api.account.twoFactorAuths.enable(data).safe()
}

export async function verifyTwoFA(code: string, tempToken: string) {
  return await client.api.auth.accessTokens
    .verifyTwoFa({
      body: {
        code,
      },
      headers: {
        Authorization: `Bearer ${tempToken}`
      }
    })
    .safe()
}

export async function disableTwoFA(code: string) {
  const data = {
    body: {
      code,
    },
  }
  return await client.api.account.twoFactorAuths.disable(data).safe()
}

export async function getFriends() {
  return await client.api.friends.index({}).safe()
}

export async function getIncomingFriendRequests() {
  return await client.api.friends.incoming({}).safe()
}

export async function sendFriendRequest(friendId: number) {
  return await client.api.friends.store({ body: { friendId } }).safe()
}

export async function updateFriendRequest(
id: number, action: 'accepted' | 'rejected') {
  return await client.api.friends.update({ params: { id }, body: { action } }).safe()
}

export async function removeFriend(userId: number) {
  return await client.api.friends.destroy({ params: { id: userId } }).safe()
}

export async function searchUsers(nickname: string) {
  return await client.api.friends.search({ query: { nickname } }).safe()
}