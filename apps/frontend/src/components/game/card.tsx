import type { ReactNode } from 'react';
import { RANK_LABEL } from '@api-starter-kit/engine';
import type { Card as CardT, Rank, SuitId, SuitRule } from '@api-starter-kit/engine';

/** `hand` : carte en main ; `played` : carte posée, plus petite, dans le panneau de score. */
type Size = 'hand' | 'played';

interface Props {
  card: CardT;
  suit: SuitRule;
  size?: Size;
  selected?: boolean;
  scoring?: boolean;
  dimmed?: boolean;
  order?: number;
  onClick?: () => void;
}

/* DA tarot (cf. « Two of Fucks » du moodboard Miro) : bordure à la couleur de la famille, cadre noir épais, cartouche numéral en haut,
   ciel pastel, bandeau titre en bas. Familles et valeurs classiques : cœur, carreau, pique, trèfle ; A, 2–10, V, D, R.
   SVG plat, sans <defs> : pas d'id à dédoublonner entre 8+ cartes. */

const RANK_NAME: Record<Rank, string> = {
  2: 'Deux', 3: 'Trois', 4: 'Quatre', 5: 'Cinq', 6: 'Six', 7: 'Sept', 8: 'Huit', 9: 'Neuf', 10: 'Dix',
  11: 'Valet', 12: 'Dame', 13: 'Roi', 14: 'As',
};

/** « de Cœur » ; élision devant voyelle ou h muet si le labo renomme une famille (« d’Épées »). */
function ofSuit(name: string): string {
  return /^[aeiouyéèêàâîôûh]/i.test(name) ? `d’${name}` : `de ${name}`;
}

const INK = '#111';
const CREAM = '#f4e9cf';
const SKY = '#9fd4e4';
const SEA = '#5fa9c9';

/** Centres des trois ronds du trèfle. */
const CLUB_LOBES = [[0, -8.5], [-8.5, 2], [8.5, 2]] as const;

const W = 120;
const H = 200;
const CX = 60;
const CY = 84;

function Emblem({ id, color, x, y, s }: { id: SuitId; color: string; x: number; y: number; s: number }) {
  const sw = 2.6 / s; // trait constant à l'écran, quelle que soit la taille du pip
  const common = { stroke: INK, strokeWidth: sw, strokeLinejoin: 'round' as const };
  let body: ReactNode;
  switch (id) {
    case 'coeur':
      body = (
        <path
          d="M0,18 C-7,11 -18,4 -18,-6 C-18,-13 -13,-18 -7,-18 C-3,-18 -1,-15 0,-12 C1,-15 3,-18 7,-18 C13,-18 18,-13 18,-6 C18,4 7,11 0,18 Z"
          fill={color}
          {...common}
        />
      );
      break;
    case 'carreau':
      body = <path d="M0,-20 L14,0 L0,20 L-14,0 Z" fill={color} {...common} />;
      break;
    case 'pique':
      body = (
        <path
          d="M0,-19 C-7,-12 -18,-5 -18,4 C-18,10 -13,13 -8,13 C-5,13 -3,12 -1.5,10 L-5,19 H5 L1.5,10 C3,12 5,13 8,13 C13,13 18,10 18,4 C18,-5 7,-12 0,-19 Z"
          fill={color}
          {...common}
        />
      );
      break;
    case 'trefle':
      // Trois ronds et une tige. On trace les contours, puis on repeint l'intérieur par-dessus :
      // les traits disparaissent là où les ronds se chevauchent, seul le contour extérieur reste.
      body = (
        <>
          <path d="M-1.5,0 L-5,19 H5 L1.5,0 Z" fill={color} {...common} />
          {CLUB_LOBES.map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r={8} fill={color} {...common} />)}
          {CLUB_LOBES.map(([cx, cy], i) => <circle key={`f${i}`} cx={cx} cy={cy} r={8 - sw / 2} fill={color} />)}
          <circle cy={1} r={4.5} fill={color} />
        </>
      );
      break;
  }
  return <g transform={`translate(${x} ${y}) scale(${s})`}>{body}</g>;
}

/** Positions des pips (cartes numérotées), relatives au centre du ciel. */
function pips(n: number): [number, number][] {
  const c = (dx: number) => [[-dx, -30], [dx, -30], [-dx, 0], [dx, 0], [-dx, 30], [dx, 30]] as [number, number][];
  switch (n) {
    case 2: return [[0, -24], [0, 24]];
    case 3: return [[0, -26], [-22, 22], [22, 22]];
    case 4: return [[-20, -22], [20, -22], [-20, 22], [20, 22]];
    case 5: return [[-22, -26], [22, -26], [0, 0], [-22, 26], [22, 26]];
    case 6: return c(20);
    case 7: return [...c(24), [0, -15]];
    case 8: return [...c(24), [0, -15], [0, 15]];
    case 9: return [[-24, -36], [24, -36], [-24, -12], [24, -12], [-24, 12], [24, 12], [-24, 36], [24, 36], [0, 0]];
    default: return [[-24, -36], [24, -36], [-24, -12], [24, -12], [-24, 12], [24, 12], [-24, 36], [24, 36], [0, -24], [0, 24]];
  }
}

function pipScale(n: number): number {
  if (n <= 3) return 0.72;
  if (n <= 6) return 0.6;
  if (n <= 8) return 0.48;
  return 0.44;
}

function Crown({ rank }: { rank: Rank }) {
  const props = { fill: '#ffd23f', stroke: INK, strokeWidth: 2.4, strokeLinejoin: 'round' as const };
  if (rank === 13) return <path d="M44,58 V42 L52,50 L60,36 L68,50 L76,42 V58 Z" {...props} />;
  if (rank === 12) return <path d="M46,58 Q46,46 50,44 L53,50 L57,41 L60,48 L63,41 L67,50 L70,44 Q74,46 74,58 Z" {...props} />;
  return <path d="M60,38 L63.5,46 L72,46.5 L65.5,52 L67.5,60 L60,55.5 L52.5,60 L54.5,52 L48,46.5 L56.5,46 Z" {...props} />;
}

function Sun() {
  const rays = Array.from({ length: 12 }, (_, i) => {
    const a = (i * Math.PI) / 6;
    const r1 = 30;
    const r2 = i % 2 ? 40 : 46;
    return `M${CX + Math.cos(a) * r1},${CY + Math.sin(a) * r1} L${CX + Math.cos(a) * r2},${CY + Math.sin(a) * r2}`;
  }).join(' ');
  return (
    <>
      <path d={rays} stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
      <circle cx={CX} cy={CY} r={30} fill="#ffe9a3" stroke={INK} strokeWidth={2.4} />
    </>
  );
}

function Art({ card, color }: { card: CardT; color: string }) {
  const { rank, suit } = card;
  if (rank === 14) {
    return (
      <>
        <Sun />
        <Emblem id={suit} color={color} x={CX} y={CY} s={1.15} />
      </>
    );
  }
  if (rank >= 11) {
    return (
      <>
        <Crown rank={rank} />
        <Emblem id={suit} color={color} x={CX} y={CY + 22} s={1.1} />
      </>
    );
  }
  const s = pipScale(rank);
  return <>{pips(rank).map(([dx, dy], i) => <Emblem key={i} id={suit} color={color} x={CX + dx} y={CY + dy} s={s} />)}</>;
}

function TarotFace({ card, suit }: { card: CardT; suit: SuitRule }) {
  const numeral = RANK_LABEL[card.rank];
  const title = `${RANK_NAME[card.rank]} ${ofSuit(suit.name)}`.toUpperCase();
  const stroke = { stroke: INK, strokeWidth: 3, strokeLinejoin: 'round' as const };
  return (
    <svg className="block size-full" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
      {/* bordure à la couleur de la famille (réglable dans le labo) */}
      <rect x={0} y={0} width={W} height={H} rx={9} fill={suit.color} />
      {/* ciel */}
      <rect x={8} y={14} width={104} height={146} fill={SKY} {...stroke} />
      {/* lune */}
      <path d="M99,30 A9,9 0 1 0 105,44 A7,7 0 1 1 99,30 Z" fill="#fff6d6" stroke={INK} strokeWidth={1.8} />
      {/* mer + nuages */}
      <path d="M9.5,146 Q20,140 30,146 T50,146 T70,146 T90,146 T110.5,146 V158.5 H9.5 Z" fill={SEA} stroke={INK} strokeWidth={2} />
      <path d="M10,144 Q12,134 22,137 Q27,129 35,136 Q42,134 41,144 Z" fill="#fff" stroke={INK} strokeWidth={2} />
      <path d="M110,142 Q104,133 96,138 Q90,132 84,139 Q78,139 80,146 H110 Z" fill="#fff" stroke={INK} strokeWidth={2} />
      <Art card={card} color={suit.color} />
      {/* cartouche */}
      <rect x={32} y={4} width={56} height={28} rx={3} fill={CREAM} {...stroke} />
      <text
        x={CX}
        y={26}
        textAnchor="middle"
        className="fill-[#111] font-tarot text-[22px] font-black"
      >
        {numeral}
      </text>
      {/* bandeau */}
      <rect x={8} y={163} width={104} height={30} fill={CREAM} {...stroke} />
      <text
        x={CX}
        y={182.5}
        textAnchor="middle"
        className="fill-[#111] font-tarot text-[11.5px] font-black"
        {...(title.length * 8.4 > 94 ? { textLength: 94, lengthAdjust: 'spacingAndGlyphs' } : {})}
      >
        {title}
      </text>
    </svg>
  );
}

// Taille et ombre portée selon l'endroit où la carte est affichée.
const SIZE: Record<Size, string> = {
  hand: 'h-[140px] w-[84px] rounded-[7px] shadow-[5px_5px_0_#000] max-sm:h-[84px] max-sm:w-[50px] max-sm:rounded-[4px] max-sm:shadow-[3px_3px_0_#000]',
  played: 'h-[90px] w-[54px] rounded-[5px] shadow-[3px_3px_0_#000]',
};

export function Card({ card, suit, size = 'hand', selected, scoring, dimmed, order, onClick }: Props) {
  // `ring` et `shadow` se cumulent (deux variables CSS distinctes) : le liseré jaune s'ajoute à l'ombre.
  const base = 'relative flex-none cursor-pointer p-0 transition duration-150 disabled:cursor-default';
  const cls = [
    base,
    SIZE[size],
    selected && '-translate-y-4 ring-3 ring-primary',
    scoring && 'ring-3 ring-primary',
    dimmed && 'opacity-40',
    onClick && !selected && 'hover:-translate-y-1',
  ].filter(Boolean).join(' ');
  return (
    <button
      type="button"
      className={cls}
      onClick={onClick}
      disabled={!onClick}
      aria-pressed={onClick ? !!selected : undefined}
      aria-label={`${RANK_NAME[card.rank]} ${ofSuit(suit.name)}`}
    >
      <TarotFace card={card} suit={suit} />
      {order !== undefined && (
        <span className="absolute -top-2.5 -right-2.5 grid size-6 max-sm:right-auto max-sm:-left-1.5 place-items-center rounded-full border-2 border-black bg-primary font-display text-base leading-none text-primary-foreground">
          {order}
        </span>
      )}
    </button>
  );
}
