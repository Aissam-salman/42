import type { loginUser } from "@/pages/auth/login";
import type { createUser } from "@/pages/auth/signup";
import { client } from "@lib/client";

export async function getCurrentUserWithToken() {
  return await client.api.account.profile.show({}).safe()
}

export async function register(newUser: createUser) {
  const data = {
    body: {
      nickname: newUser.nickname,
      email: newUser.email,
      password: newUser.password,
      passwordConfirmation: newUser.confirm_password
    }
  }
  return await client.api.auth.newAccount.store(data).safe()
}

export async function signin(user: loginUser) {
  const data = {
    body: {
      email: user.email,
      password: user.password
    }
  }
  return await client.api.auth.accessTokens.store(data).safe()
}
