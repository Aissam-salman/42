import type { ClientToServerEvents, ServerToClientEvents } from '@api-starter-kit/types/ws_type'
import { io, type Socket } from 'socket.io-client'

const URL = import.meta.env.PROD ? undefined : import.meta.env.VITE_API_URL

export const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(URL, {
  autoConnect: false,
})

/** Open the socket with the session token: the server refuses it otherwise (connect_error). */
export function connectSocket(token: string) {
  socket.auth = { token }
  if (!socket.connected) socket.connect()
}

export function disconnectSocket() {
  socket.disconnect()
}
