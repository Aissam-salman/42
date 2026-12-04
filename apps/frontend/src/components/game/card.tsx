import type { Card as CardData } from '@api-starter-kit/engine'
import { CardFace } from './card-face'
import { fullCardName } from './labels'

/** `hand` : carte en main ; `played` : carte posée, plus petite, sur le tapis. */
type CardSize = 'hand' | 'played'

// Taille et ombre portée selon l'endroit où la carte est affichée.
const SIZE_CLASS: Record<CardSize, string> = {
  hand: 'h-[140px] w-[84px] rounded-[7px] shadow-[5px_5px_0_#000] max-sm:h-[84px] max-sm:w-[50px] max-sm:rounded-[4px] max-sm:shadow-[3px_3px_0_#000]',
  played: 'h-[90px] w-[54px] rounded-[5px] shadow-[3px_3px_0_#000]',
}

interface CardProps {
  card: CardData
  size?: CardSize
  selected?: boolean
  scoring?: boolean
  dimmed?: boolean
  /** Numéro de la pastille : rang dans la sélection. */
  order?: number
  onClick?: () => void
}

export function Card({
  card,
  size = 'hand',
  selected,
  scoring,
  dimmed,
  order,
  onClick,
}: CardProps) {
  // `ring` et `shadow` se cumulent (deux variables CSS distinctes) : le liseré jaune s'ajoute à l'ombre.
  const className = [
    'relative flex-none cursor-pointer p-0 transition duration-150 disabled:cursor-default',
    SIZE_CLASS[size],
    (selected || scoring) && 'ring-3 ring-primary',
    selected && '-translate-y-4',
    dimmed && 'opacity-40',
    onClick && !selected && 'hover:-translate-y-1',
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <button
      type="button"
      className={className}
      onClick={onClick}
      disabled={!onClick}
      aria-pressed={onClick ? !!selected : undefined}
      aria-label={fullCardName(card)}
    >
      <CardFace card={card} />
      {order !== undefined && (
        <span className="absolute -top-2.5 -right-2.5 grid size-6 place-items-center rounded-full border-2 border-black bg-primary font-display text-base leading-none text-primary-foreground max-sm:right-auto max-sm:-left-1.5">
          {order}
        </span>
      )}
    </button>
  )
}
