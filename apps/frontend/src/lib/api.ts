import type { createUser } from "../pages/auth/Signup";
import { client } from "./client";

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
