import type { ClientToServerEvents, ServerToClientEvents } from '@api-starter-kit/types/ws_type'
import { io, type Socket } from 'socket.io-client'

const URL = import.meta.env.PROD ? undefined : import.meta.env.VITE_API_URL

export const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(URL, {
  autoConnect: false,
})
