import { useEffect, useState, type SubmitEvent } from 'react'
import { socket } from '@lib/socket'
import { useUserStore } from '@stores/auth-store'
import { PANEL_CLASS, SMALL_BUTTON_CLASS, TEXT_SHADOW_CLASS } from './styles'
import { MessageCircle, X } from 'lucide-react'
import { Button } from '../ui/button'
import { Popover } from '@base-ui/react/popover'

interface ChatInProps {
  gameId: number
}

interface ChatMessage {
  userId: number
  name: string
  text: string
  at: number
}

const ChatIn = ({ gameId }: ChatInProps) => {
  const [error, setError] = useState<string | null>(null)
  const [lines, setLines] = useState<ChatMessage[]>([])
  const user = useUserStore((state) => state.user)
  const [open, setOpen] = useState<boolean>(false)
  const [seen, setSeen] = useState<number>(0)

  // server -> client event
  useEffect(() => {
    function onNewMsg(userId: number, name: string, text: string, at: number) {
      setLines((list) => [...list, { userId, name, text, at }])
    }
    socket.on('message:new', onNewMsg)
    return () => {
      socket.off('message:new', onNewMsg)
    }
  }, [])
  const others = lines.filter((line) => line.userId !== user?.id).length
  // Computed on each render: nothing to keep in sync with the socket listener
  const unread = open ? 0 : others - seen

  function toggle(next: boolean) {
    setSeen(others)
    setOpen(next)
  }

  async function handleSend(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    const text = String(data.get('msg') ?? '').trim()
    if (!text) return
    try {
      const res = await socket.timeout(5000).emitWithAck('message:send', gameId, text)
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
    <Popover.Root open={open} onOpenChange={toggle}>
      <Popover.Trigger
        render={
          <Button
            size="icon"
            variant="game"
            className="fixed right-4 bottom-4 z-40 short:bottom-2"
            aria-label={
              open
                ? 'Fermer le chat'
                : `Ouvrir le chat${unread > 0 ? `, ${unread} message${unread > 1 ? 's' : ''} non lu${unread > 1 ? 's' : ''}` : ''}`
            }
          >
            <MessageCircle aria-hidden />
            {unread > 0 && (
              <span
                aria-hidden
                className="absolute -top-2 -right-2 grid h-5 min-w-5 place-items-center rounded-full bg-red-custom px-1 text-xs font-bold text-dark-custom shadow-[2px_2px_0_#000]"
              >
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </Button>
        }
      />
      <Popover.Portal>
        {/* Above the button, right edges aligned */}
        <Popover.Positioner
          side="top"
          align="end"
          sideOffset={12}
          collisionPadding={8}
          className="z-40"
        >
          <Popover.Popup
            className={`${PANEL_CLASS} flex h-112 max-h-[var(--available-height)] w-80 max-w-[calc(100vw-2rem)] origin-[var(--transform-origin)] flex-col gap-3 border-blue-custom p-4 text-white transition-[opacity,scale] duration-150 data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0 motion-reduce:transition-none`}
          >
            <Popover.Close
              aria-label="Fermer le chat"
              className="absolute top-3 right-3 cursor-pointer"
            >
              <X aria-hidden />
            </Popover.Close>
            <h2
              className={`font-display text-2xl tracking-wider text-blue-custom uppercase ${TEXT_SHADOW_CLASS}`}
            >
              Chat
            </h2>
            <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1">
              {lines.length === 0 && (
                <li className="m-auto text-center text-sm text-white/60">
                  Aucun message pour l'instant.
                </li>
              )}
              {lines.map((line) => {
                const mine = line.userId === user?.id
                return (
                  <li
                    key={`m-${line.name + line.at}`}
                    className={`flex max-w-[85%] flex-col gap-0.5 ${mine ? 'items-end self-end' : 'items-start self-start'}`}
                  >
                    <span className="flex items-baseline gap-2 text-xs">
                      <b
                        className={`font-display text-base tracking-wide ${mine ? 'text-blue-custom' : 'text-red-custom'}`}
                      >
                        {mine ? 'Moi' : line.name}
                      </b>
                      <time className="text-white/50">
                        {new Date(line.at).toLocaleTimeString()}
                      </time>
                    </span>
                    <p
                      className={`rounded-lg border-2 px-3 py-1.5 text-sm break-words whitespace-pre-wrap shadow-[3px_3px_0_#000] ${
                        mine
                          ? 'border-blue-custom bg-blue-custom/15'
                          : 'border-red-custom bg-red-custom/15'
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
                maxLength={1000}
                autoComplete="off"
                placeholder="Écris un message…"
                className="min-w-0 grow rounded-md border-2 border-white bg-dark-custom/75 px-3 py-1 text-sm placeholder:text-white/40 focus:border-blue-custom focus:outline-none"
              />
              <button type="submit" className={`${SMALL_BUTTON_CLASS} text-white`}>
                Envoyer
              </button>
            </form>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}

export default ChatIn
