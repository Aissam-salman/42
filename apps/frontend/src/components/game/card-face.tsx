import './card-face.css'
import { RANK_LABEL, fullCardName } from './labels'
import type { CardArtProps, CardFaceProps, FitTextProps, Point, Rank, SuitId } from './models'

/* DA « Néo-brutal » (modèle 42 de l'artefact Cartes d'Aura) : fond fluo de la famille, blocs blancs
   à bord épais et ombre portée dure, étiquettes posées de travers, emblèmes fluo cernés d'encre.
   SVG plat, sans <defs> : pas d'id à dédoublonner entre les cartes. */

const INK = '#1d1433'
const WHITE = '#fff'
const FONT = "'Archivo Black', Impact, sans-serif"

/** Une couleur fluo par famille. */
const FLUO: Record<SuitId, string> = {
  pique: '#4DCDF8',
  coeur: '#FC65C3',
  trefle: '#5BF326',
  carreau: '#FFFC00',
}

/** Fluo voisin, pour la pastille de l'As (rose → jaune → bleu → vert → rose). */
const NEXT_FLUO: Record<SuitId, string> = {
  coeur: FLUO.carreau,
  carreau: FLUO.pique,
  pique: FLUO.trefle,
  trefle: FLUO.coeur,
}

/** Centre de l'illustration. */
const ART_X = 58
const ART_Y = 97

/** Emblèmes d'un seul tracé, centrés sur 0,0 (environ ±20) : on peut les empiler sans traits intérieurs. */
const SUIT_PATHS: Record<SuitId, string> = {
  coeur:
    'M0,18 C-5,12.5 -20,5 -20,-6 C-20,-14 -14.5,-19 -8.5,-19 C-4.5,-19 -1.5,-16.5 0,-13 C1.5,-16.5 4.5,-19 8.5,-19 C14.5,-19 20,-14 20,-6 C20,5 5,12.5 0,18 Z',
  carreau: 'M0,-21 Q7,-8 15,0 Q7,8 0,21 Q-7,8 -15,0 Q-7,-8 0,-21 Z',
  pique:
    'M0,-20 C-5,-13 -19,-6 -19,3 C-19,9 -14.5,13 -9,13 C-5.5,13 -2.5,11 -1.2,8.5 C-1.6,13 -3.5,17 -6.5,20 H6.5 C3.5,17 1.6,13 1.2,8.5 C2.5,11 5.5,13 9,13 C14.5,13 19,9 19,3 C19,-6 5,-13 0,-20 Z',
  trefle:
    'M-2.36,8.53 A8.6,8.6 0 1 1 -7.36,-4.76 A8.6,8.6 0 1 1 7.36,-4.76 A8.6,8.6 0 1 1 2.36,8.53 C2.4,13 4,17.5 7,20 H-7 C-4,17.5 -2.4,13 -2.36,8.53 Z',
}

/** Ornement des figures, centré sur 0,0 : étoile du Valet, diadème de la Dame, couronne du Roi. */
const CROWN_PATHS: Partial<Record<Rank, string>> = {
  11: 'M0,-11 L3.5,-3 L12,-2.5 L5.5,3 L7.5,11 L0,6.5 L-7.5,11 L-5.5,3 L-12,-2.5 L-3.5,-3 Z',
  12: 'M-14,9 Q-14,-3 -10,-5 L-7,1 L-3,-8 L0,-1 L3,-8 L7,1 L10,-5 Q14,-3 14,9 Z',
  13: 'M-16,11 V-5 L-8,3 L0,-11 L8,3 L16,-5 V11 Z',
}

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

/** Texte centré verticalement sur y ; la taille baisse si la chaîne dépasse maxWidth. */
function FitText({ x, y, text, size, charWidth, maxWidth, fill }: FitTextProps) {
  const fitted = Math.min(size, maxWidth / (text.length * charWidth))
  return (
    <text
      x={x}
      y={y + fitted * 0.35}
      textAnchor="middle"
      fontFamily={FONT}
      fontSize={fitted}
      fill={fill}
    >
      {text}
    </text>
  )
}

/** Étincelle à quatre branches, centrée en (x, y), de rayon r. */
function sparkle(x: number, y: number, r: number) {
  const q = r * 0.22
  return `M${x},${y - r} Q${x + q},${y - q} ${x + r},${y} Q${x + q},${y + q} ${x},${y + r} Q${x - q},${y + q} ${x - r},${y} Q${x - q},${y - q} ${x},${y - r} Z`
}

/** Bloc blanc à bord épais, avec son ombre dure décalée de `shadow` vers le bas à droite. */
function box(x: number, y: number, width: number, height: number, shadow: number) {
  return (
    <>
      <rect x={x + shadow} y={y + shadow} width={width} height={height} fill={INK} />
      <rect x={x} y={y} width={width} height={height} fill={WHITE} stroke={INK} strokeWidth={2.6} />
    </>
  )
}

/** Une forme (emblème ou ornement) en (x, y), échelle s : ombre encre décalée, puis la forme fluo cernée. */
function brutal(d: string, x: number, y: number, s: number, color: string, shadow = 2.8 * s) {
  return (
    <>
      <path d={d} transform={`translate(${x + shadow} ${y + shadow}) scale(${s})`} fill={INK} />
      <path
        d={d}
        transform={`translate(${x} ${y}) scale(${s})`}
        fill={color}
        stroke={INK}
        strokeWidth={2 / s}
        strokeLinejoin="round"
      />
    </>
  )
}

function CardArt({ card, color }: CardArtProps) {
  const emblem = SUIT_PATHS[card.suit]
  if (card.rank === 14) {
    return (
      <>
        {brutal(emblem, ART_X, ART_Y, 1.55, color)}
        {/* pastille posée de travers, au fluo voisin */}
        <g transform="rotate(14 90 58)">
          <circle cx={90} cy={58} r={10} fill={NEXT_FLUO[card.suit]} stroke={INK} strokeWidth={2} />
          <path d={sparkle(90, 58, 6)} fill={INK} />
        </g>
      </>
    )
  }
  const crown = CROWN_PATHS[card.rank]
  if (crown) {
    return (
      <>
        {brutal(crown, ART_X, 64, 1, color)}
        {brutal(emblem, ART_X, 108, 1.05, color)}
      </>
    )
  }
  const scale = pipScale(card.rank)
  return PIP_POSITIONS[card.rank].map(([dx, dy], i) => (
    <g key={i}>{brutal(emblem, ART_X + dx, ART_Y + dy, scale, color)}</g>
  ))
}

export function CardFace({ card }: CardFaceProps) {
  const color = FLUO[card.suit]
  return (
    <svg className="block size-full" viewBox="0 0 120 200" aria-hidden="true" focusable="false">
      <rect width={120} height={200} rx={9} fill={color} />
      <path
        d={`${sparkle(108, 20, 6)} ${sparkle(12, 24, 4)} ${sparkle(110, 188, 3.5)}`}
        fill={INK}
      />
      {box(9, 38, 98, 118, 5)}
      <CardArt card={card} color={color} />
      {/* étiquette du numéral en haut, bandeau du titre en bas, chacun légèrement de travers */}
      <g transform="rotate(-4 58 18)">
        {box(31, 6, 54, 24, 3.5)}
        <FitText
          x={58}
          y={18}
          text={RANK_LABEL[card.rank]}
          size={17}
          charWidth={0.74}
          maxWidth={44}
          fill={INK}
        />
      </g>
      <g transform="rotate(1.5 59 177)">
        {box(7, 165, 102, 25, 4)}
        <FitText
          x={58}
          y={177.5}
          text={fullCardName(card).toUpperCase()}
          size={10.5}
          charWidth={0.74}
          maxWidth={92}
          fill={INK}
        />
      </g>
    </svg>
  )
}
