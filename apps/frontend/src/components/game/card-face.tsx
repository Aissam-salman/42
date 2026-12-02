import type { Card, Rank, SuitId } from '@api-starter-kit/engine'
import { RANK_LABEL, SUITS, fullCardName } from './labels'

/* DA tarot (cf. « Two of Fucks » du moodboard Miro) : bordure à la couleur de la famille, cadre noir épais, cartouche numéral en haut,
   ciel pastel, bandeau titre en bas. Familles et valeurs classiques : cœur, carreau, pique, trèfle ; A, 2–10, V, D, R.
   SVG plat, sans <defs> : pas d'id à dédoublonner entre 8+ cartes. */

const INK = '#111'
const CREAM = '#f4e9cf'
const SKY = '#9fd4e4'
const SEA = '#5fa9c9'

const CARD_WIDTH = 120
const CARD_HEIGHT = 200
const VIEW_BOX = `0 0 ${CARD_WIDTH} ${CARD_HEIGHT}`
/** Centre de l'illustration, dans le ciel. */
const ART_X = 60
const ART_Y = 84

/** Tracé des symboles, centrés sur 0,0. Le trèfle, fait de ronds, est dessiné à part. */
const SUIT_PATHS: Record<Exclude<SuitId, 'trefle'>, string> = {
  coeur:
    'M0,18 C-7,11 -18,4 -18,-6 C-18,-13 -13,-18 -7,-18 C-3,-18 -1,-15 0,-12 C1,-15 3,-18 7,-18 C13,-18 18,-13 18,-6 C18,4 7,11 0,18 Z',
  carreau: 'M0,-20 L14,0 L0,20 L-14,0 Z',
  pique:
    'M0,-19 C-7,-12 -18,-5 -18,4 C-18,10 -13,13 -8,13 C-5,13 -3,12 -1.5,10 L-5,19 H5 L1.5,10 C3,12 5,13 8,13 C13,13 18,10 18,4 C18,-5 7,-12 0,-19 Z',
}
/** Centres des trois ronds du trèfle. */
// prettier-ignore
const CLUB_LOBES = [[0, -8.5], [-8.5, 2], [8.5, 2]] as const

interface SuitSymbolProps {
  suit: SuitId
  color: string
  x: number
  y: number
  scale: number
}

function SuitSymbol({ suit, color, x, y, scale }: SuitSymbolProps) {
  const strokeWidth = 2.6 / scale // trait constant à l'écran, quelle que soit la taille du symbole
  const outlined = { fill: color, stroke: INK, strokeWidth, strokeLinejoin: 'round' as const }
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {suit === 'trefle' ? (
        // Trois ronds et une tige. On trace les contours, puis on repeint l'intérieur par-dessus :
        // les traits disparaissent là où les ronds se chevauchent, seul le contour extérieur reste.
        <>
          <path d="M-1.5,0 L-5,19 H5 L1.5,0 Z" {...outlined} />
          {CLUB_LOBES.map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r={8} {...outlined} />
          ))}
          {CLUB_LOBES.map(([cx, cy], i) => (
            <circle key={`fill${i}`} cx={cx} cy={cy} r={8 - strokeWidth / 2} fill={color} />
          ))}
          <circle cy={1} r={4.5} fill={color} />
        </>
      ) : (
        <path d={SUIT_PATHS[suit]} {...outlined} />
      )}
    </g>
  )
}

type Point = [number, number]

/** Symboles rangés en deux colonnes (-dx et +dx), une paire par rangée. */
// prettier-ignore
const twoColumns = (dx: number, rows: number[]) => rows.flatMap((dy): Point[] => [[-dx, dy], [dx, dy]])

/** Position des symboles des cartes numérotées, par rapport au centre de l'illustration. */
// prettier-ignore
const PIP_POSITIONS: Record<number, Point[]> = {
  2: [[0, -24], [0, 24]],
  3: [[0, -26], [-22, 22], [22, 22]],
  4: twoColumns(20, [-22, 22]),
  5: [...twoColumns(22, [-26, 26]), [0, 0]],
  6: twoColumns(20, [-30, 0, 30]),
  7: [...twoColumns(24, [-30, 0, 30]), [0, -15]],
  8: [...twoColumns(24, [-30, 0, 30]), [0, -15], [0, 15]],
  9: [...twoColumns(24, [-36, -12, 12, 36]), [0, 0]],
  10: [...twoColumns(24, [-36, -12, 12, 36]), [0, -24], [0, 24]],
}

function pipScale(rank: number): number {
  if (rank <= 3) return 0.72
  if (rank <= 6) return 0.6
  if (rank <= 8) return 0.48
  return 0.44
}

/** Ornement des figures : étoile du Valet, diadème de la Dame, couronne du Roi. */
const CROWN_PATHS: Partial<Record<Rank, string>> = {
  11: 'M60,38 L63.5,46 L72,46.5 L65.5,52 L67.5,60 L60,55.5 L52.5,60 L54.5,52 L48,46.5 L56.5,46 Z',
  12: 'M46,58 Q46,46 50,44 L53,50 L57,41 L60,48 L63,41 L67,50 L70,44 Q74,46 74,58 Z',
  13: 'M44,58 V42 L52,50 L60,36 L68,50 L76,42 V58 Z',
}
const CROWN_STYLE = {
  fill: '#ffd23f',
  stroke: INK,
  strokeWidth: 2.4,
  strokeLinejoin: 'round' as const,
}

/** Le soleil de l'As : douze rayons, longs et courts en alternance. */
function Sun() {
  const pointAt = (angle: number, radius: number) =>
    `${ART_X + Math.cos(angle) * radius},${ART_Y + Math.sin(angle) * radius}`
  const rays = Array.from({ length: 12 }, (_, i) => {
    const angle = (i * Math.PI) / 6
    return `M${pointAt(angle, 30)} L${pointAt(angle, i % 2 ? 40 : 46)}`
  }).join(' ')
  return (
    <>
      <path d={rays} stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
      <circle cx={ART_X} cy={ART_Y} r={30} fill="#ffe9a3" stroke={INK} strokeWidth={2.4} />
    </>
  )
}

function CardIllustration({ card, color }: { card: Card; color: string }) {
  const symbol = { suit: card.suit, color }
  if (card.rank === 14) {
    return (
      <>
        <Sun />
        <SuitSymbol {...symbol} x={ART_X} y={ART_Y} scale={1.15} />
      </>
    )
  }
  if (card.rank >= 11) {
    return (
      <>
        <path d={CROWN_PATHS[card.rank]} {...CROWN_STYLE} />
        <SuitSymbol {...symbol} x={ART_X} y={ART_Y + 22} scale={1.1} />
      </>
    )
  }
  return PIP_POSITIONS[card.rank].map(([dx, dy], i) => (
    <SuitSymbol key={i} {...symbol} x={ART_X + dx} y={ART_Y + dy} scale={pipScale(card.rank)} />
  ))
}

export function CardFace({ card }: { card: Card }) {
  const { color } = SUITS[card.suit]
  const title = fullCardName(card).toUpperCase()
  const frame = { stroke: INK, strokeWidth: 3, strokeLinejoin: 'round' as const }
  // Un titre trop long pour le bandeau (94 de large) est resserré plutôt que coupé.
  const squeezeTitle =
    title.length * 8.4 > 94 ? { textLength: 94, lengthAdjust: 'spacingAndGlyphs' } : {}
  return (
    <svg className="block size-full" viewBox={VIEW_BOX} aria-hidden="true" focusable="false">
      {/* bordure à la couleur de la famille, puis le ciel */}
      <rect x={0} y={0} width={CARD_WIDTH} height={CARD_HEIGHT} rx={9} fill={color} />
      <rect x={8} y={14} width={104} height={146} fill={SKY} {...frame} />
      {/* lune, mer, nuages */}
      <g stroke={INK} strokeWidth={2}>
        <path d="M99,30 A9,9 0 1 0 105,44 A7,7 0 1 1 99,30 Z" fill="#fff6d6" strokeWidth={1.8} />
        <path
          d="M9.5,146 Q20,140 30,146 T50,146 T70,146 T90,146 T110.5,146 V158.5 H9.5 Z"
          fill={SEA}
        />
        <path d="M10,144 Q12,134 22,137 Q27,129 35,136 Q42,134 41,144 Z" fill="#fff" />
        <path d="M110,142 Q104,133 96,138 Q90,132 84,139 Q78,139 80,146 H110 Z" fill="#fff" />
      </g>
      <CardIllustration card={card} color={color} />
      {/* cartouche du numéral en haut, bandeau du titre en bas */}
      <rect x={32} y={4} width={56} height={28} rx={3} fill={CREAM} {...frame} />
      <rect x={8} y={163} width={104} height={30} fill={CREAM} {...frame} />
      <g textAnchor="middle" className="fill-[#111] font-tarot font-black">
        <text x={ART_X} y={26} className="text-[22px]">
          {RANK_LABEL[card.rank]}
        </text>
        <text x={ART_X} y={182.5} className="text-[11.5px]" {...squeezeTitle}>
          {title}
        </text>
      </g>
    </svg>
  )
}
