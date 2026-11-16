import app from '@adonisjs/core/services/app'
import realtime from '#services/realtime'

// like routes.ts but for realtime -> web socket
app.ready(() => {
  realtime.boot()
  const io = realtime.io!

  io.on('connection', (socket) => {
    socket.on('hello', async (playload, ack) => {
      console.log(playload)
      ack({ ok: true })
    })
  })
})
