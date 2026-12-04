import { useState, type FormEvent } from 'react'
import { Button } from '@components/ui/button'
import { joinGame, lobbyErrorMessage } from '@components/game/games-api'
import type { JoinFormProps } from '@components/game/models'
import { PANEL_CLASS, SMALL_BUTTON_CLASS } from '@components/game/styles'

/** Rejoindre avec le code reçu (12 caractères hexadécimaux, la casse ne compte pas côté back). */
export function JoinForm({ initialCode, onJoined, onBack }: JoinFormProps) {
  const [code, setCode] = useState(initialCode)
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsBusy(true)
    const [response, requestError] = await joinGame(code.trim())
    setIsBusy(false)
    if (requestError) return setError(lobbyErrorMessage(requestError))
    onJoined(response.data)
  }

  return (
    <form
      onSubmit={submit}
      className={`${PANEL_CLASS} flex w-full max-w-md flex-col gap-4 border-white p-5 text-white`}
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
      {error && (
        <p role="alert" className="font-bold text-red-custom">
          {error}
        </p>
      )}
      <div className="flex items-center justify-between gap-3">
        <button type="button" className={SMALL_BUTTON_CLASS} onClick={onBack}>
          Retour
        </button>
        <Button
          type="submit"
          variant="alternative"
          size="home"
          disabled={isBusy || code.trim() === ''}
        >
          Rejoindre
        </Button>
      </div>
    </form>
  )
}
