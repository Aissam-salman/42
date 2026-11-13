import app from '@adonisjs/core/services/app'
import WebSocket from '#services/web_socket'

app.ready(() => {
  WebSocket.boot()
  const io = WebSocket.io
  io?.on('connection', (socket) => {
    socket.on('pong', (s) => {
      console.log('WS pong', s.message)
    })
    socket.emit('ping', { message: 'From adonisjs' })
  })
})
