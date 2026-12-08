import { useEffect, useState, type SubmitEvent } from 'react'
import { socket } from '@lib/socket'

type Me = { name: string; room: string }
type Chatline =
  | {
      kind: 'message'
      id: number
      name: string
      text: string
      at: number
    }
  | {
      kind: 'system'
      id: string
      text: string
    }

function Chat() {
  const [me, setMe] = useState<Me | null>(null)
  const [users, setUsers] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [lines, setLines] = useState<Chatline[]>([])

  // The socket belongs to the session (AuthLayout): leaving the page only leaves the chat room
  useEffect(() => {
    return () => {
      socket.emit('room:leave')
    }
  }, [])

  // server -> client event
  useEffect(() => {
    function onNewMsg(id: number, name: string, text: string, at: number) {
      setLines((list) => [...list, { kind: 'message', id, name, text, at }])
    }
    function onJoin(name: string) {
      setUsers((users) => [...users, name])
      setLines((lines) => [
        ...lines,
        { kind: 'system', id: crypto.randomUUID(), text: `${name} joined` },
      ])
    }
    function onLeft(name: string) {
      setUsers((users) => users.filter((n) => n !== name))
      setLines((lines) => [
        ...lines,
        { kind: 'system', id: crypto.randomUUID(), text: `${name} just left` },
      ])
    }
    socket.on('message:new', onNewMsg)
    socket.on('room:user-joined', onJoin)
    socket.on('room:user-left', onLeft)
    return () => {
      socket.off('message:new', onNewMsg)
      socket.off('room:user-joined', onJoin)
      socket.off('room:user-left', onLeft)
    }
  }, [])

  // after loose connection, try to reco
  useEffect(() => {
    if (!me) return
    const { room, name } = me
    async function onReco() {
      try {
        const res = await socket.timeout(5000).emitWithAck('room:join', room, name)
        if (res.ok) {
          setUsers(res.users)
        } else {
          setError(res.error)
        }
      } catch {
        setError('The server dit no answer')
      }
    }
    socket.io.on('reconnect', onReco)
    return () => {
      socket.io.off('reconnect', onReco)
    }
  }, [me])

  async function handleSend(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    const text = String(data.get('msg') ?? '').trim()
    if (!text) return

    try {
      const res = await socket.timeout(5000).emitWithAck('message:send', text)
      if (res.ok) {
        form.reset()
      } else {
        setError(res.error)
      }
    } catch {
      setError('Message not send: from server side')
    }
  }

  async function handleJoin(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const room = String(data.get('room') ?? '').trim()
    const name = String(data.get('name') ?? '').trim()

    if (!room || !name) {
      setError('Name or room are required')
      return
    }

    setError(null)
    try {
      const res = await socket.timeout(5000).emitWithAck('room:join', room, name)
      if (res.ok) {
        setUsers(res.users)
        setLines([])
        setMe({ name, room })
      } else {
        setError(res.error)
      }
    } catch {
      setError('The server did not answer')
    }
  }

  if (!me) {
    return (
      <div className="h-screen w-screen border">
        <h1 className="p-3 text-green-800 text-2xl">Register</h1>
        <form onSubmit={handleJoin} className="p-6 flex flex-col gap-1 border">
          <input
            placeholder="Name"
            className="border bg-purple-200"
            type="text"
            id="name"
            name="name"
            maxLength={20}
          />
          <input
            placeholder="Room"
            className="border bg-purple-200"
            type="text"
            id="room"
            name="room"
            maxLength={32}
          />
          <button className="p-1 border" type="submit">
            Join chat
          </button>
          {error && <p className="text-red-700 font-bold">{error}</p>}
        </form>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2 p-6">
      <h1>
        ROOM {me.room} ({users.length}/4): {users.join(', ')}
      </h1>
      <ul>
        {lines.map((line) =>
          line.kind === 'message' ? (
            <li key={`m-${line.id}`}>
              <b>{line.name}</b> {line.text} <small>{new Date(line.at).toLocaleTimeString()}</small>
            </li>
          ) : (
            <li key={line.id} className="text-green-500">
              {line.text}
            </li>
          )
        )}
      </ul>
      <form onSubmit={handleSend} className="flex gap-3">
        <input type="text" name="msg" id="msg" maxLength={500} className="border p-1 grow" />
        <button className="p-1 border" type="submit">
          Send
        </button>
      </form>
      {error && <p className="text-red-700 font-bold">{error}</p>}
    </div>
  )
}

export default Chat
