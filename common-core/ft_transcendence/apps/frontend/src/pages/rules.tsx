import { GAME, HAND_POINTS } from '@api-starter-kit/engine'
import { HAND_LABELS } from '@components/game/labels'
import { LegalPage, LegalSection } from '@components/legal-page'

const HAND_ORDER = Object.keys(HAND_POINTS) as (keyof typeof HAND_POINTS)[]

const Rules = () => {
  return (
    <LegalPage title="Règles du jeu">
      <LegalSection title="1. Le principe">
        <p>
          Aura se joue avec les règles du poker : chaque combinaison de {GAME.maxSelected} cartes au
          maximum te fait marquer des points, de la carte haute jusqu'à la quinte flush royale.
        </p>
      </LegalSection>

      <LegalSection title="2. Ton matériel">
        <ul className="list-disc space-y-1 pl-6">
          <li>Chaque joueur a son propre deck.</li>
          <li>Tu pioches une main de {GAME.handSize} cartes.</li>
          <li>
            Tu disposes de {GAME.maxDiscards} défausses pour tout le match, de quoi changer le
            cours de la partie.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="3. Déroulement d'une manche">
        <ul className="list-disc space-y-1 pl-6">
          <li>
            La manche se termine quand les deux joueurs ont choisi une combinaison, ou au bout de{' '}
            {GAME.turnSeconds} secondes.
          </li>
          <li>La danse correspondante se lance, et on assiste à un vrai battle.</li>
          <li>
            Après {GAME.rounds} manches, le vainqueur est connu : celui qui cumule le plus d'aura.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="4. Détail des points">
        <p>
          Chaque combinaison rapporte des points de base, auxquels s'ajoutent les points de chaque
          carte qui compte.
        </p>
        <ul className="grid grid-cols-1 gap-x-8 gap-y-1 sm:grid-cols-2">
          {HAND_ORDER.map((hand) => (
            <li key={hand} className="flex justify-between border-b border-white/20 py-1">
              <span>{HAND_LABELS[hand]}</span>
              <span className="text-yellow-custom">{HAND_POINTS[hand]} pts</span>
            </li>
          ))}
        </ul>
      </LegalSection>

      <p className="text-center font-display text-2xl text-yellow-custom uppercase lg:text-3xl">
        Cumuleras-tu le maximum d'aura ?
      </p>
    </LegalPage>
  )
}

export default Rules
