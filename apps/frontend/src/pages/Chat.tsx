import { useState, type SubmitEvent } from 'react'
import { socket } from '../lib/socket'

type Me = { name: string; room: string }

function Chat() {
  const [me, setMe] = useState<Me | null>(null)
  const [users, setUsers] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [lines, setLines] = useState<string[]>([])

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
    socket.connect()
    try {
      const res = await socket.timeout(5000).emitWithAck('room:join', room, name)
      if (res.ok) {
        setUsers(res.users)
        setLines([])
        setMe({ name, room })
      } else {
        setError(res.error)
        socket.disconnect()
      }
    } catch {
      setError('The server dit no answer')
      socket.disconnect()
    }
  }

  return (
    <>
      <div>
        Socket io for adonis <br />
        <form onSubmit={handleJoin} className="p-6 border">
          <div className="flex-col">
            <label>
              Name
              <input className="block border bg-purple-200" type="text" id="name" name="name" />
            </label>
            <label>
              Room
              <input className="block border bg-purple-200" type="text" id="room" name="room" />
            </label>
            <label>
              Message
              <input className="block border bg-purple-200" type="text" id="ms" name="ms" />
            </label>
            <button className="p-1 border" type="submit">
              send
            </button>
          </div>
        </form>
        <div>
          <h2 className="font-bold text-xl">Resultat</h2>
          <div>
            Name: {me?.name} <br />
            Room: {me?.room}
          </div>
          {error ? <div className="text-red-800">Error: {error}</div> : null}
          <ul>
            USERS
            {users.map((user, index) => (
              <li key={index}>{user}</li>
            ))}
          </ul>
        </div>
      </div>
      <div>
        <ul></ul>
      </div>
    </>
  )
}

export default Chat
