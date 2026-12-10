import { CardFace } from './card-face'
import { fullCardName } from './labels'
import type { CardProps } from './models'

/** Une carte de la main : un clic la sélectionne (elle monte, liseré jaune) ou la relâche. */
export function Card({ card, selected, onClick }: CardProps) {
  // `ring` et `shadow` se cumulent (deux variables CSS distinctes) : le liseré jaune s'ajoute à l'ombre.
  const className = [
    'relative h-[140px] w-[84px] flex-none cursor-pointer rounded-[7px] p-0 shadow-[5px_5px_0_#000] transition duration-150',
    'max-sm:h-[84px] max-sm:w-[50px] max-sm:rounded-[4px] max-sm:shadow-[3px_3px_0_#000]',
    'short:h-[92px] short:w-[55px] short:rounded-[5px] short:shadow-[3px_3px_0_#000]',
    selected ? '-translate-y-4 ring-3 ring-primary short:-translate-y-2' : 'hover:-translate-y-1',
  ].join(' ')
  return (
    <button
      type="button"
      className={className}
      onClick={onClick}
      aria-pressed={selected}
      aria-label={fullCardName(card)}
    >
      <CardFace card={card} />
    </button>
  )
}
