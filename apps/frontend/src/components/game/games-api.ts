// Appels HTTP du lobby (créer, rejoindre, suivre, quitter une partie), via le client Tuyau du site.
// Même style que lib/api.ts : `.safe()` rend [réponse, null] ou [null, erreur].

import { client } from '@lib/client'

/** Le moteur ne gère que deux joueurs : on crée donc un lobby privé (pour avoir un code) de 2 places. */
export async function createPrivateGame() {
  return await client.api.games.games
    .store({ body: { isPrivate: true, minPlayers: 2, maxPlayers: 2 } })
    .safe()
}

export async function joinGame(inviteCode: string) {
  return await client.api.games.games.join({ body: { inviteCode } }).safe()
}

/** La partie en cours de l'utilisateur (en attente ou lancée), ou null. */
export async function getActiveGame() {
  return await client.api.games.games.active({}).safe()
}

export async function getGame(id: number) {
  return await client.api.games.games.show({ params: { id } }).safe()
}

export async function leaveGame(id: number) {
  return await client.api.games.games.leave({ params: { id } }).safe()
}

/** Traduit une erreur du lobby en message pour le joueur, d'après le statut HTTP. */
export function lobbyErrorMessage(error: { status?: number; response?: unknown }) {
  const serverMessage = (error.response as { message?: string } | undefined)?.message ?? ''
  switch (error.status) {
    case 404:
      return 'Code inconnu : vérifie-le.'
    case 410:
      return 'Ce code a expiré (24 h). Demande-en un nouveau.'
    case 409:
      if (serverMessage.includes('full')) return 'La partie est complète.'
      if (serverMessage.includes('already in')) return 'Tu es déjà dans une partie.'
      return 'Cette partie a déjà commencé.'
    case 422:
      return 'Le code fait 12 caractères (chiffres et lettres A à F).'
    default:
      return 'Serveur injoignable, réessaie dans un instant.'
  }
}
