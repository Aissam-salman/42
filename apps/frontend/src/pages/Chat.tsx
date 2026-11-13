import { useEffect } from "react"
import { io } from 'socket.io-client'


function Chat() {

  useEffect(() => {
    const socket = io('http://localhost:3333');

    return () => {
      socket.disconnect();
    };
  }, []);

  return <>
    <div>
      Socket io for adonis
      </div>
  </>

}

export default Chat
