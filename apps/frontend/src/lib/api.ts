import { client } from "./client";

export async function getCurrentUserWithToken() {
  return await client.api.account.profile.show({}).safe()
}
