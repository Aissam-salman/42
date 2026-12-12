
import { useCallback, useEffect, useState } from 'react'
import type { SubmitEvent } from 'react'
import { Check, Trash2 } from 'lucide-react'
import {
  getFriends,
  getIncomingFriendRequests,
  removeFriend,
  searchUsers,
  sendFriendRequest,
  updateFriendRequest,
} from '@lib/api'

type FriendUser = {
  id: number
  nickname: string
  avatarUrl: string | null
  initials: string | null
}

type IncomingRequest = {
  id: number
  user: FriendUser
}

function isFriendUser(value: unknown): value is FriendUser {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'number' &&
    'nickname' in value &&
    typeof value.nickname === 'string' &&
    'avatarUrl' in value &&
    (typeof value.avatarUrl === 'string' || value.avatarUrl === null) &&
    'initials' in value &&
    (typeof value.initials === 'string' || value.initials === null)
  )
}

function isIncomingRequest(value: unknown): value is IncomingRequest {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'number' &&
    'user' in value &&
    isFriendUser(value.user)
  )
}

function friendErrorMessage(status: number | undefined, fallback: string) {
  if (status === 404) return 'Utilisateur ou demande introuvable.'
  if (status === 409) return 'Une demande existe déjà ou vous êtes déjà amis.'
  return fallback
}

async function fetchFriendLists(): Promise<
  { friends: FriendUser[]; onlineIds: number[]; requests: IncomingRequest[] } | { error: string }
> {
  const [friendsResponse, friendsError] = await getFriends()

  if (friendsError) {
    return { error: 'Impossible de charger votre liste d’amis.' }
  }

  const [requestsResponse, requestsError] = await getIncomingFriendRequests()

  if (requestsError) {
    return { error: 'Impossible de charger les demandes d’amis.' }
  }

  const rawRequests: unknown = requestsResponse.data.requests

  if (!Array.isArray(rawRequests) || !rawRequests.every(isIncomingRequest)) {
    return { error: 'Les demandes d’amis reçues ont un format invalide.' }
  }

  return {
    friends: friendsResponse.data.friends,
    onlineIds: friendsResponse.data.onlineIds,
    requests: rawRequests,
  }
}


function FriendCard({
  person,
  pending,
  online,
  disabled,
  onAccept,
  onRemove,
}: {
  person: FriendUser
  pending: boolean
  online?: boolean
  disabled: boolean
  onAccept?: () => void
  onRemove: () => void
}) {
  const initials =
    person.initials || person.nickname.slice(0, 2).toLocaleUpperCase()

  return (
    <article className="relative flex aspect-[148/141] w-full max-w-[296px] flex-col items-center rounded-xl bg-cyan-100/25 px-3 pt-3 shadow-[0_6px_16px_rgba(0,0,0,0.10)] sm:rounded-[20px] sm:px-4 sm:pt-4">

      {/* Avatar */}
      <div className="relative shrink-0">
        <div className="grid size-32 place-items-center overflow-hidden rounded-full border border-dashed border-white/60 min-[420px]:size-24 sm:size-32 sm:border-2 lg:size-[172px]">
          {person.avatarUrl ? (
            <img
              src={person.avatarUrl}
              alt=""
              className="size-full rounded-full object-cover"
            />
          ) : (
            <span className="text-xl font-semibold text-white min-[420px]:text-base sm:text-xl lg:text-2xl">
              {initials}
            </span>
          )}
        </div>
        {!pending && (
          <span
            aria-label={online ? 'En ligne' : 'Hors ligne'}
            title={online ? 'En ligne' : 'Hors ligne'}
            className={`absolute right-1 bottom-1 size-4 rounded-full border-2 border-white sm:right-2 sm:bottom-2 sm:size-5 lg:right-3 lg:bottom-3 lg:size-6 ${
              online ? 'bg-emerald-400' : 'bg-zinc-400'
            }`}
          />
        )}
      </div>

      {/* Nickname */}
      <h2 className="mt-2 max-w-full truncate text-center font-display text-base uppercase leading-tight text-white sm:mt-3 sm:text-xl lg:mt-4 lg:text-[28px]">
        {person.nickname}
      </h2>

      {/* Boutons */}
      <div className="absolute inset-x-0 bottom-1 flex items-center justify-between px-3 sm:bottom-2 sm:px-4">

        {pending && onAccept ? (
          <button
            type="button"
            aria-label={`Accepter la demande de ${person.nickname}`}
            title="Accepter la demande"
            disabled={disabled}
            onClick={onAccept}
            className="grid size-9 place-items-center rounded-md bg-emerald-500 text-white hover:bg-emerald-600 disabled:opacity-50 sm:size-11 lg:size-14"
          >
            <Check size={20} className="sm:size-6 lg:size-[30px]" aria-hidden="true" />
          </button>
        ) : (
          <span />
        )}

        <button
          type="button"
          aria-label={
            pending
              ? `Refuser la demande de ${person.nickname}`
              : `Supprimer ${person.nickname}`
          }
          title={pending ? 'Refuser la demande' : 'Supprimer cet ami'}
          disabled={disabled}
          onClick={onRemove}
          className="grid size-9 place-items-center rounded-md bg-red-500/80 text-white hover:bg-red-600 disabled:opacity-50 sm:size-11 lg:size-14"
        >
          <Trash2 size={20} className="sm:size-6 lg:size-[30px]" aria-hidden="true" />
        </button>
      </div>
    </article>
  )
}
export default function Friends() {
  const [friends, setFriends] = useState<FriendUser[]>([])
  const [onlineIds, setOnlineIds] = useState<Set<number>>(() => new Set())
  const [requests, setRequests] = useState<IncomingRequest[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [nickname, setNickname] = useState('')
  const [candidates, setCandidates] = useState<FriendUser[]>([])
  const [busyAction, setBusyAction] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadFriends = useCallback(async () => {
    const result = await fetchFriendLists()

    if ('error' in result) {
      setError(result.error)
    } else {
      setFriends(result.friends)
      setOnlineIds(new Set(result.onlineIds))
      setRequests(result.requests)
    }

    setIsLoading(false)
  }, [])

  useEffect(() => {
    let active = true

    void fetchFriendLists().then((result) => {
      if (!active) return

      if ('error' in result) {
        setError(result.error)
      } else {
        setFriends(result.friends)
        setOnlineIds(new Set(result.onlineIds))
        setRequests(result.requests)
      }

      setIsLoading(false)
    })

    return () => {
      active = false
    }
  }, [])

  async function acceptRequest(request: IncomingRequest) {
    setBusyAction(`accept-${request.id}`)
    setError('')
    setSuccess('')

    const [, requestError] = await updateFriendRequest(request.id, 'accepted')

    if (requestError) {
      setError(
        friendErrorMessage(
          requestError.status,
          'Impossible d’accepter cette demande.'
        )
      )
      setBusyAction(null)
      return
    }

    await loadFriends()
    setSuccess(`Demande de ${request.user.nickname} acceptée.`)
    setBusyAction(null)
  }

  async function removeCard(person: FriendUser, requestId?: number) {
    const action = `remove-${requestId ?? person.id}`

    setBusyAction(action)
    setError('')
    setSuccess('')

    const [, requestError] =
      requestId === undefined
        ? await removeFriend(person.id)
        : await updateFriendRequest(requestId, 'rejected')

    if (requestError) {
      setError(
        friendErrorMessage(
          requestError.status,
          'Impossible de supprimer cet utilisateur.'
        )
      )
      setBusyAction(null)
      return
    }

    await loadFriends()

    setSuccess(
      requestId === undefined
        ? `${person.nickname} supprimé de vos amis.`
        : 'Demande refusée.'
    )

    setBusyAction(null)
  }

  async function createFriendRequest(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()

    const searchTerm = nickname.trim()
    if (!searchTerm) return

    setBusyAction('search')
    setError('')
    setSuccess('')
    setCandidates([])

    const [response, searchError] = await searchUsers(searchTerm)

    if (searchError) {
      setError('Impossible de rechercher cet utilisateur.')
      setBusyAction(null)
      return
    }

    const matches = response.data.users

    if (matches.length === 0) {
      setError('Aucun utilisateur trouvé.')
      setBusyAction(null)
      return
    }

    if (matches.length === 1) {
      const person = matches[0]
      const [, sendError] = await sendFriendRequest(person.id)

      if (sendError) {
        setError(
          friendErrorMessage(
            sendError.status,
            'Impossible d’envoyer la demande.'
          )
        )
        setBusyAction(null)
        return
      }

      setNickname('')
      setSuccess(`Demande envoyée à ${person.nickname}.`)
    } else {
      setCandidates(matches)
    }

    setBusyAction(null)
  }

  async function sendRequest(person: FriendUser) {
    setBusyAction(`send-${person.id}`)
    setError('')
    setSuccess('')

    const [, requestError] = await sendFriendRequest(person.id)

    if (requestError) {
      setError(
        friendErrorMessage(
          requestError.status,
          'Impossible d’envoyer la demande.'
        )
      )
      setBusyAction(null)
      return
    }

    setCandidates((current) =>
      current.filter((candidate) => candidate.id !== person.id)
    )

    setNickname('')
    setSuccess(`Demande envoyée à ${person.nickname}.`)
    setBusyAction(null)
  }

  return (
    <main className="flex flex-1 flex-col overflow-y-auto bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 px-4 py-6 sm:px-7">

      <section className="mx-auto flex w-full max-w-6xl flex-1 flex-col">

        <h1 className="text-center text-6xl text-white uppercase shadow_custom sm:text-8xl">
          Amis
        </h1>

        {/* Messages */}
        {error && (
          <p role="alert" className="mb-3 text-center font-medium text-red-950">
            {error}
          </p>
        )}

        {success && (
          <p role="status" className="mb-3 text-center font-medium text-white">
            {success}
          </p>
        )}

        {/* Grille des amis et demandes */}
        {isLoading ? (
          <p className="py-12 text-center text-white">
            Chargement…
          </p>
        ) : (
          <div className="grid w-full max-w-[1256px] grid-cols-1 justify-items-start gap-4 min-[420px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">

            {/* Amis */}
            {friends.map((person) => (
              <FriendCard
                key={`friend-${person.id}`}
                person={person}
                pending={false}
                online={onlineIds.has(person.id)}
                disabled={busyAction === `remove-${person.id}`}
                onRemove={() => void removeCard(person)}
              />
            ))}

            {/* Demandes reçues */}
            {requests.map((request) => (
              <FriendCard
                key={`request-${request.id}`}
                person={request.user}
                pending
                disabled={
                  busyAction === `accept-${request.id}` ||
                  busyAction === `remove-${request.id}`
                }
                onAccept={() => void acceptRequest(request)}
                onRemove={() => void removeCard(request.user, request.id)}
              />
            ))}

            {/* Liste vide */}
            {friends.length === 0 && requests.length === 0 && (
              <p className="col-span-full py-8 text-center text-white">
                Vous n’avez pas encore d’amis ou de demandes en attente.
              </p>
            )}
          </div>
        )}

        {/* Formulaire d'ajout */}
        <div className="mt-auto w-full max-w-md self-end pt-4">

          <form onSubmit={createFriendRequest} className="flex items-end gap-2">
            <label
              className="min-w-0 flex-1 text-xs text-white/80"
              htmlFor="friend-nickname"
            >
              Ajouter un ami

              <input
                id="friend-nickname"
                value={nickname}
                onChange={(event) => setNickname(event.target.value)}
                autoComplete="off"
                placeholder="Pseudo du joueur"
                className="mt-1 h-9 w-full rounded-md border-2 border-white bg-black/90 px-3 text-sm text-white placeholder:text-white/50 focus-visible:outline-2 focus-visible:outline-yellow-custom"
              />
            </label>

            <button
              type="submit"
              disabled={busyAction === 'search' || nickname.trim() === ''}
              className="h-9 shrink-0 rounded-md bg-primary px-4 font-display text-lg uppercase text-dark-custom shadow_custom transition-colors hover:bg-primary/80 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Ajouter
            </button>
          </form>

          {/* Résultats de recherche multiples */}
          {candidates.length > 1 && (
            <ul className="mt-3 space-y-2 rounded-lg border border-white/30 bg-black/30 p-3">
              {candidates.map((person) => (
                <li
                  key={person.id}
                  className="flex items-center justify-between gap-3 text-white"
                >
                  <span className="truncate">
                    {person.nickname}
                  </span>

                  <button
                    type="button"
                    disabled={busyAction === `send-${person.id}`}
                    onClick={() => void sendRequest(person)}
                    className="rounded-md bg-primary px-3 py-1 font-display uppercase text-dark-custom hover:bg-primary/80 disabled:opacity-50"
                  >
                    Envoyer
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  )
}
