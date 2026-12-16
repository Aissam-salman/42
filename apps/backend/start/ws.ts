import app from '@adonisjs/core/services/app'
import { Secret } from '@adonisjs/core/helpers'
import realtime, { gameRoom, userRoom } from '#services/realtime'
import matchService from '#services/match_service'
import User from '#models/user'
import GamesUser from '#models/games_user'
import { PLAYER_STATUS } from '../app/constants/game.ts'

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
    const { userId } = socket.data
    // every tab of a user: lets us know when their last one closes
    void socket.join(userRoom(userId))
    // back after a reload: keep the waiting room seat
    void matchService.handleLobbyReconnect(userId).catch(() => null)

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

    // ---- message:send ----
    socket.on('message:send', (gameId, text, ack) => {
      if (typeof ack !== 'function') return
      if (!Number.isInteger(gameId)) return ack({ ok: false, error: 'Invalid data' })
      if (typeof text !== 'string') {
        return ack({ ok: false, error: 'Invalid data' })
      }
      const msg = text.trim()
      if (!msg || msg.length > 1000) {
        return ack({ ok: false, error: 'Msg is empty or too long' })
      }
      // Only players who joined this game's room (game:subscribe checks membership)
      if (!socket.rooms.has(gameRoom(gameId))) {
        return ack({ ok: false, error: 'You are not in this game' })
      }
      // Chat is open during the match only, not in the waiting room or once it ends
      if (!matchService.isGameStarted(gameId)) {
        return ack({ ok: false, error: 'Game not started' })
      }
      if (matchService.isGameFinished(gameId)) {
        return ack({ ok: false, error: 'Game ending' })
      }
      io.to(gameRoom(gameId)).emit('message:new', userId, socket.data.nickname, msg, Date.now())
      ack({ ok: true })
    })

    socket.on('disconnect', async () => {
      // another tab still open: the player is not gone
      const others = await io.in(userRoom(userId)).fetchSockets()
      if (others.length === 0) await matchService.handleDisconnect(userId)
    })
  })
})
