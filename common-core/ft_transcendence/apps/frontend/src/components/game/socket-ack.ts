import { socket } from '@lib/socket'

/** Délai d'attente de la réponse du serveur à un événement socket. */
const ACK_TIMEOUT_MS = 5000

/** Le socket qui attend une réponse : `withAck().emitWithAck(…)`. */
export const withAck = () => socket.timeout(ACK_TIMEOUT_MS)

/** La réponse, ou null si le serveur n'a pas répondu à temps. */
export const orNull = <T>(request: Promise<T>): Promise<T | null> => request.catch(() => null)
