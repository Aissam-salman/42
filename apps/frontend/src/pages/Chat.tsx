import { useEffect } from "react"
import { io } from 'socket.io-client'


function Chat() {
  let name = Math.floor(Math.random() * 10)

  function msg(e: React.SyntheticEvent) {
    e.preventDefault()
    const form = e.target as HTMLFormElement
    const formData = new FormData(form)
    const msg = formData.get('ms')
    console.log(msg)
  }

  useEffect(() => {
    const URL = import.meta.env.MODE === 'production' ? undefined : import.meta.env.VITE_API_URL
    const socket = io(URL);

    socket.on('ping', (data) => {
      console.log(data)
      socket.emit('pong', {message: "from react " + name})
    })

    return () => {
      socket.disconnect();
    };
  }, []);

  return <>
    <div>
      Socket io for adonis <br />
      { name }
      <form onSubmit={(e) => msg(e)} className="p-6 border">
        <div className="flex-col">
          <input className="block border bg-purple-200" type="text" id="ms" name="ms" />
          <button className="p-1 border" type="submit">send</button>
        </div>
      </form>
    </div>
    <div>
      <ul>
      </ul>
    </div>
  </>

}

export default Chat
