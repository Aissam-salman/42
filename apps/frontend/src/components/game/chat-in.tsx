import { useEffect, useState, type SubmitEvent } from "react"
import { socket } from '@lib/socket'
import { useUserStore } from '@stores/auth-store'
import { PANEL_CLASS, SMALL_BUTTON_CLASS, TEXT_SHADOW_CLASS } from './styles'

interface ChatInProps {
  gameId: number
}

type Chatline =
  | {
      kind: 'message'
      userId: number
      name: string
      text: string
      at: number
    }
  | {
      kind: 'system'
      id: string
      text: string
    }

const ChatIn = ({gameId} : ChatInProps) => {
  console.log(gameId)
  const [error, setError] = useState<string | null>(null)
  const [lines, setLines] = useState<Chatline[]>([])
  const user = useUserStore((state) => state.user)

  // server -> client event
  useEffect(() => {
    function onNewMsg(userId: number, name: string, text: string, at: number) {
      setLines((list) => [...list, { kind: 'message', userId: userId, name, text, at }])
    }
    socket.on('message:new', onNewMsg)
    return () => {
      socket.off('message:new', onNewMsg)
    }
  }, [])


  async function handleSend(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    const text = String(data.get('msg') ?? '').trim()
    if (!text) return
    try {
      const res = await socket.timeout(5000).emitWithAck('message:send',gameId, text)
      if (res.ok) {
        form.reset()
      } else {
        setError(res.error)
      }
    } catch {
      setError('Message not send: from server side')
    }
  }

  return (
    <aside
      aria-label="Chat de la partie"
      className={`${PANEL_CLASS} fixed top-20 right-4 bottom-4 z-40 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-3 border-blue-custom p-4 text-white short:top-2 short:bottom-2`}
    >
      <h2 className={`font-display text-2xl tracking-wider text-blue-custom uppercase ${TEXT_SHADOW_CLASS}`}>
        Chat
      </h2>
      <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1">
        {lines.length === 0 && (
          <li className="m-auto text-center text-sm text-white/60">Aucun message pour l'instant.</li>
        )}
        {lines.map((line) => {
          if (line.kind === 'system') {
            return (
              <li key={line.id} className="text-center text-sm text-yellow-custom">
                {line.text}
              </li>
            )
          }
          const mine = line.userId === user?.id
          return (
            <li
              key={`m-${line.name + line.at}`}
              className={`flex max-w-[85%] flex-col gap-0.5 ${mine ? 'items-end self-end' : 'items-start self-start'}`}
            >
              <span className="flex items-baseline gap-2 text-xs">
                <b className={`font-display text-base tracking-wide ${mine ? 'text-blue-custom' : 'text-red-custom'}`}>
                  {mine ? 'Moi' : line.name}
                </b>
                <time className="text-white/50">{new Date(line.at).toLocaleTimeString()}</time>
              </span>
              <p
                className={`rounded-lg border-2 px-3 py-1.5 text-sm break-words whitespace-pre-wrap shadow-[3px_3px_0_#000] ${
                  mine ? 'border-blue-custom bg-blue-custom/15' : 'border-red-custom bg-red-custom/15'
                }`}
              >
                {line.text}
              </p>
            </li>
          )
        })}
      </ul>
      {error && (
        <p role="alert" className="text-sm font-bold text-red-custom">
          {error}
        </p>
      )}
      <form onSubmit={handleSend} className="flex gap-2">
        <label htmlFor="msg" className="sr-only">
          Message
        </label>
        <input
          type="text"
          name="msg"
          id="msg"
          maxLength={500}
          autoComplete="off"
          placeholder="Écris un message…"
          className="min-w-0 grow rounded-md border-2 border-white bg-dark-custom/75 px-3 py-1 text-sm placeholder:text-white/40 focus:border-blue-custom focus:outline-none"
        />
        <button type="submit" className={`${SMALL_BUTTON_CLASS} text-white`}>
          Envoyer
        </button>
      </form>
    </aside>
  )

}

export default ChatIn
