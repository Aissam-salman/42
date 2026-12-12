import server from '@adonisjs/core/services/server'
import { Server } from 'socket.io'
import type {
  ClientToServerEvents,
  InterServerEvents,
  ServerToClientEvents,
  SocketData,
} from '@api-starter-kit/types/ws_type'
import app from '@adonisjs/core/services/app'

export type RealtimeServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>

class Realtime {
  io: RealtimeServer | undefined
  private booted = false

  /** Emitter for everyone in a game room; undefined before boot. */
  toGame(gameId: number) {
    return this.io?.to(gameRoom(gameId))
  }

  isOnline(userId: number): boolean {
    return this.io?.sockets.adapter.rooms.has(userRoom(userId)) ?? false
  }

  boot() {
    if (this.booted) {
      return
    }
    this.booted = true
    this.io = new Server(server.getNodeServer(), {
      cors: app.inProduction ? undefined : { origin: ['http://localhost:5173'] },
    })
  }
}

export default new Realtime()

/** Socket room of a game: lobby and match events go there. */
export function gameRoom(gameId: number) {
  return `game:${gameId}`
}

/** Socket room of a user: all their tabs, to know if they are still online. */
export function userRoom(userId: number) {
  return `user:${userId}`
}
