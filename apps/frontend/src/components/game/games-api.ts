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

/** Partie rapide : rejoint le plus vieux lobby public à 2 places, ou en crée un. */
export async function quickGame() {
  return await client.api.games.games.matchmake({}).safe()
}

export async function setReady(id: number, ready: boolean) {
  return await client.api.games.games.ready({ params: { id }, body: { ready } }).safe()
}

/** Réservé à l'hôte, quand l'adversaire est prêt. */
export async function startGame(id: number) {
  return await client.api.games.games.start({ params: { id } }).safe()
}

/** Revenir dans une partie lancée (rechargement, coupure) : sans effet si on n'était pas parti. */
export async function reconnectGame(id: number) {
  return await client.api.games.games.reconnect({ params: { id } }).safe()
}

export async function forfeitGame(id: number) {
  return await client.api.games.games.forfeit({ params: { id } }).safe()
}

const UNREACHABLE = 'Serveur injoignable, réessaie dans un instant.'

/** Le message renvoyé par le serveur dans le corps de l'erreur, s'il y en a un. */
function messageOf(error: { response?: unknown }) {
  return (error.response as { message?: string } | undefined)?.message
}

/** Le message du serveur s'il y en a un, sinon un message générique. */
export function serverMessage(error: { response?: unknown }) {
  return messageOf(error) ?? UNREACHABLE
}

/** Traduit une erreur du lobby en message pour le joueur, d'après le statut HTTP. */
export function lobbyErrorMessage(error: { status?: number; response?: unknown }) {
  const message = messageOf(error) ?? ''
  switch (error.status) {
    case 404:
      return 'Code inconnu : vérifie-le.'
    case 410:
      return 'Ce code a expiré (24 h). Demande-en un nouveau.'
    case 409:
      if (message.includes('full')) return 'La partie est complète.'
      if (message.includes('already in')) return 'Tu es déjà dans une partie.'
      return 'Cette partie a déjà commencé.'
    case 422:
      return 'Le code fait 12 caractères (chiffres et lettres A à F).'
    default:
      return UNREACHABLE
  }
}
