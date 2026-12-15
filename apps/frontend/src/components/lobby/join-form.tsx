import { useState, type FormEvent } from 'react'
import { Button } from '@components/ui/button'
import { joinGame, lobbyErrorMessage } from '@components/game/games-api'
import type { JoinFormProps } from '@components/game/models'
import { Alert } from '@components/ui/alert'
import { Panel } from '@components/ui/panel'

/** Rejoindre avec le code reçu (12 caractères hexadécimaux, la casse ne compte pas côté back). */
export function JoinForm({ initialCode, onJoined, onBack }: JoinFormProps) {
  const [code, setCode] = useState(initialCode)
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)

  async function submit(event: FormEvent<HTMLElement>) {
    event.preventDefault()
    setIsBusy(true)
    const [response, requestError] = await joinGame(code.trim())
    setIsBusy(false)
    if (requestError) return setError(lobbyErrorMessage(requestError))
    onJoined(response.data)
  }

  return (
    <Panel
      as="form"
      onSubmit={submit}
      className="flex w-full max-w-md flex-col gap-4 border-white p-5 text-white"
    >
      <label htmlFor="invite-code" className="font-display text-3xl tracking-wide uppercase">
        Code de la partie
      </label>
      <input
        id="invite-code"
        value={code}
        onChange={(event) => setCode(event.target.value.toUpperCase())}
        maxLength={12}
        autoComplete="off"
        autoFocus
        placeholder="A1B2C3D4E5F6"
        className="rounded-md border-2 border-white bg-white/10 px-3 py-2 text-center font-mono text-2xl tracking-[0.2em] uppercase placeholder:text-white/30"
      />
      {error && <Alert>{error}</Alert>}
      <div className="flex items-center justify-between gap-3">
        <Button variant="game" size="game" onClick={onBack}>
          Retour
        </Button>
        <Button
          type="submit"
          variant="alternative"
          size="home"
          disabled={isBusy || code.trim() === ''}
        >
          Rejoindre
        </Button>
      </div>
    </Panel>
  )
}
