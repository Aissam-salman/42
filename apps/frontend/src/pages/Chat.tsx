import { useEffect, useRef } from 'react'
import { io, Socket } from 'socket.io-client'

const URL = import.meta.env.MODE === 'production' ? undefined : import.meta.env.VITE_API_URL

function Chat() {
  const socketRef = useRef<Socket | null>(null)
  useEffect(() => {
    socketRef.current = io(URL)
    return () => {
      socketRef.current?.disconnect()
    }
  }, [])

  function msg(e: React.SyntheticEvent) {
    e.preventDefault()
    const form = e.target as HTMLFormElement
    const formData = new FormData(form)
    const msg = formData.get('ms')
    console.log(msg)
    socketRef.current?.emit('hello', { message: 'from react: ' + msg }, (reply: () => void) =>
      console.log(reply)
    )
  }
  return (
    <>
      <div>
        Socket io for adonis <br />
        <form onSubmit={(e) => msg(e)} className="p-6 border">
          <div className="flex-col">
            <input className="block border bg-purple-200" type="text" id="ms" name="ms" />
            <button className="p-1 border" type="submit">
              send
            </button>
          </div>
        </form>
      </div>
      <div>
        <ul></ul>
      </div>
    </>
  )
}

export default Chat
