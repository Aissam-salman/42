import { useEffect, useState } from 'react'
import { getGame, leaveGame } from '@components/game/games-api'
import type { WaitingRoomProps } from '@components/game/models'
import { PANEL_CLASS, SMALL_BUTTON_CLASS } from '@components/game/styles'

const REFRESH_MS = 3000

/** La salle d'attente : le code à partager, les joueurs présents, et « Quitter ». */
export function WaitingRoom({ game: initialGame, onLeft }: WaitingRoomProps) {
  const [game, setGame] = useState(initialGame)
  const [copied, setCopied] = useState('')
  const players = game.players ?? []
  const code = game.inviteCode ?? ''

  useEffect(() => {
    //// ESPACE POUR SOCKET ////
    // Recevoir « joueur arrivé / parti » et « partie lancée » poussés par le serveur, au lieu de
    // redemander la partie toutes les 3 secondes.

    const timer = setInterval(async () => {
      const [response] = await getGame(initialGame.id)
      if (response) setGame(response.data)
    }, REFRESH_MS)
    return () => clearInterval(timer)
  }, [initialGame.id])

  async function copy(label: string, text: string) {
    await navigator.clipboard.writeText(text)
    setCopied(label)
  }

  async function leave() {
    await leaveGame(game.id)
    onLeft()
  }

  return (
    <section
      className={`${PANEL_CLASS} flex w-full max-w-md flex-col items-center gap-4 border-white p-5 text-white`}
    >
      <p className="font-display text-2xl tracking-wide text-white/70 uppercase">
        Code de la partie
      </p>
      <p className="font-mono text-3xl font-bold tracking-[0.2em] text-primary sm:text-4xl">
        {code}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" className={SMALL_BUTTON_CLASS} onClick={() => copy('code', code)}>
          {copied === 'code' ? 'Code copié !' : 'Copier le code'}
        </button>
        <button
          type="button"
          className={SMALL_BUTTON_CLASS}
          onClick={() => copy('lien', `${window.location.origin}/game?code=${code}`)}
        >
          {copied === 'lien' ? 'Lien copié !' : "Copier le lien d'invitation"}
        </button>
      </div>

      <ul className="flex w-full flex-col gap-2" aria-label="Joueurs">
        {players.map((player) => (
          <li
            key={player.id}
            className="flex items-center gap-3 border-l-4 border-primary bg-white/5 px-3 py-2"
          >
            <span className="grid size-9 place-items-center rounded-full bg-white/15 font-bold">
              {player.user?.initials}
            </span>
            <span className="font-display text-2xl uppercase">{player.user?.nickname}</span>
          </li>
        ))}
      </ul>

      <p className="font-display text-xl tracking-wide uppercase">
        {players.length}/{game.maxPlayers} joueurs ·{' '}
        {players.length < game.maxPlayers ? "En attente d'un adversaire…" : 'Au complet !'}
      </p>

      {/*

        //// ESPACE POUR SOCKET ////
        Lancement du match : quand le serveur annonce « partie lancée » (avec son seed), ouvrir la
        table de jeu en ligne.

      */}

      <button type="button" className={SMALL_BUTTON_CLASS} onClick={leave}>
        Quitter
      </button>
    </section>
  )
}
