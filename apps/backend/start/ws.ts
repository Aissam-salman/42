import app from '@adonisjs/core/services/app'
import realtime from '#services/realtime'

const MAX_USERS = 4
let nextId = 1

// like routes.ts but for realtime (websocket)
app.ready(() => {
  realtime.boot()
  const io = realtime.io!

  //listen
  io.on('connection', (socket) => {
    console.log('connected', socket.id)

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

    socket.on('disconnect', () => {
      const { room, name } = socket.data
      if (room && name) {
        socket.to(room).emit('room:user-left', name)
      }
    })
  })
})
