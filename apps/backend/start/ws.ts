import app from '@adonisjs/core/services/app'
import { Secret } from '@adonisjs/core/helpers'
import realtime, { gameRoom, userRoom } from '#services/realtime'
import matchService from '#services/match_service'
import User from '#models/user'
import GamesUser from '#models/games_user'
import { PLAYER_STATUS } from '../app/constants/game.ts'

const MAX_USERS = 4
let nextId = 1

// like routes.ts but for realtime (websocket)
app.ready(() => {
  realtime.boot()
  const io = realtime.io!

  // Runs once per connection: only a full access token (not the 2FA temp one) may open a socket
  io.use(async (socket, next) => {
    const raw: unknown = socket.handshake.auth?.token
    if (typeof raw !== 'string' || raw === '') {
      return next(new Error('Unauthorized'))
    }
    try {
      const token = await User.accessTokens.verify(new Secret(raw))
      if (!token || !token.allows('*')) {
        return next(new Error('Unauthorized'))
      }
      const user = await User.find(token.tokenableId)
      if (!user) {
        return next(new Error('Unauthorized'))
      }
      socket.data.userId = user.id
      socket.data.nickname = user.nickname
      next()
    } catch {
      next(new Error('Unauthorized'))
    }
  })

  //listen
  io.on('connection', (socket) => {
    console.log('connected', socket.id, 'user', socket.data.userId)
    const { userId } = socket.data
    // every tab of a user: lets us know when their last one closes
    void socket.join(userRoom(userId))

    // ---- game:subscribe ----
    socket.on('game:subscribe', async (gameId, ack) => {
      if (typeof ack !== 'function') return
      if (!Number.isInteger(gameId)) return ack({ ok: false, error: 'Invalid data' })
      const member = await GamesUser.query()
        .where('game_id', gameId)
        .where('user_id', userId)
        .whereNot('player_status', PLAYER_STATUS.LEFT)
        .first()
      if (!member) return ack({ ok: false, error: 'You are not a member of this game' })
      await socket.join(gameRoom(gameId))
      ack({ ok: true })
    })

    // ---- game:unsubscribe ----
    socket.on('game:unsubscribe', async (gameId) => {
      if (Number.isInteger(gameId)) await socket.leave(gameRoom(gameId))
    })

    // ---- game:action ----
    socket.on('game:action', (gameId, action, ack) => {
      if (typeof ack !== 'function') return
      if (!Number.isInteger(gameId)) return ack({ ok: false, error: 'Invalid data' })
      ack(matchService.apply(gameId, userId, action))
    })

    // ---- game:sync ----
    socket.on('game:sync', async (gameId, ack) => {
      if (typeof ack !== 'function') return
      if (!Number.isInteger(gameId)) return ack({ ok: false, error: 'Invalid data' })
      ack(await matchService.sync(gameId, userId))
    })

    // ---- room:join ----
    socket.on('room:join', async (room, name, ack) => {
      //Verif input from client!
      if (typeof ack !== 'function') return
      if (typeof room !== 'string' || typeof name !== 'string') {
        return ack({ ok: false, error: 'Invalid data' })
      }

      //Is empty ??
      const cRoom = room.trim()
      const cName = name.trim()
      if (!cRoom || !cName || cRoom.length > 32 || cName.length > 20) {
        return ack({ ok: false, error: 'Room or name is empty or too long' })
      }

      //Already in room ??
      if (socket.data.room) {
        return ack({ ok: false, error: 'Already in a room' })
      }

      //Get other members of room, to check how many
      const sockets = await io.in(cRoom).fetchSockets()
      // socket in room, before the new, s.data.name is string or undefined, filter with type guard give real string[]
      const users = sockets.map((s) => s.data.name).filter((n): n is string => n !== undefined)

      if (users.length >= MAX_USERS) {
        return ack({ ok: false, error: 'Room is full' })
      }
      if (users.includes(cName)) {
        return ack({ ok: false, error: 'Name already taken' })
      }

      socket.data.room = cRoom
      socket.data.name = cName
      // the socket enter in room
      await socket.join(cRoom)

      // emit without socket arrived
      socket.to(cRoom).emit('room:user-joined', cName)
      // ...users is for use users list and you add cName to that list, is like users.append(cname)
      ack({ ok: true, users: [...users, cName] })
    })

    // ---- message:send ----
    socket.on('message:send', (text, ack) => {
      if (typeof ack !== 'function') return

      const { room, name } = socket.data
      if (!room || !name) {
        return ack({ ok: false, error: 'Join a room first' })
      }

      if (typeof text !== 'string') {
        return ack({ ok: false, error: 'Invalid data' })
      }

      const cText = text.trim()
      if (!cText || cText.length > 500) {
        return ack({ ok: false, error: 'Msg is empty or too long' })
      }
      // all sockets recive message
      io.to(room).emit('message:new', nextId++, name, cText, Date.now())
      ack({ ok: true })
    })

    // ---- room:leave ----
    // The socket now lives as long as the session, so leaving the chat must not disconnect it
    socket.on('room:leave', async () => {
      const { room, name } = socket.data
      if (!room || !name) return
      await socket.leave(room)
      socket.to(room).emit('room:user-left', name)
      socket.data.room = undefined
      socket.data.name = undefined
    })

    socket.on('disconnect', async () => {
      const { room, name } = socket.data
      if (room && name) {
        socket.to(room).emit('room:user-left', name)
      }
      // another tab still open: the player is not gone
      const others = await io.in(userRoom(userId)).fetchSockets()
      if (others.length === 0) await matchService.handleDisconnect(userId)
    })
  })
})
