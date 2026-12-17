// Fixed layout, not random: the same render every time (no Math.random in render)
const SUITS = [
  { suit: '♠', left: 4, size: 3, duration: 26, delay: -3, tone: 'text-dark-custom/25' },
  { suit: '♥', left: 12, size: 2, duration: 21, delay: -14, tone: 'text-white/25' },
  { suit: '♦', left: 21, size: 4, duration: 31, delay: -9, tone: 'text-yellow-custom/30' },
  { suit: '♣', left: 29, size: 2.5, duration: 24, delay: -19, tone: 'text-white/20' },
  { suit: '♥', left: 37, size: 3.5, duration: 28, delay: -1, tone: 'text-dark-custom/20' },
  { suit: '♠', left: 46, size: 2, duration: 22, delay: -11, tone: 'text-yellow-custom/25' },
  { suit: '♦', left: 54, size: 3, duration: 27, delay: -24, tone: 'text-white/25' },
  { suit: '♣', left: 62, size: 4.5, duration: 33, delay: -6, tone: 'text-dark-custom/20' },
  { suit: '♥', left: 70, size: 2.5, duration: 23, delay: -17, tone: 'text-yellow-custom/30' },
  { suit: '♠', left: 78, size: 3.5, duration: 29, delay: -26, tone: 'text-white/20' },
  { suit: '♦', left: 86, size: 2, duration: 20, delay: -8, tone: 'text-dark-custom/25' },
  { suit: '♣', left: 94, size: 3, duration: 25, delay: -21, tone: 'text-white/25' },
]

/**
 * Card suits drifting slowly up the background. Place it after the page background (same z-index,
 * later in the DOM wins). Decorative: behind the content, ignores clicks,
 * hidden from screen readers, and gone with reduced motion.
 */
export function FloatingSuits() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-1 overflow-hidden motion-reduce:hidden"
    >
      {SUITS.map(({ suit, left, size, duration, delay, tone }) => (
        <span
          key={`${suit}-${left}`}
          className={`absolute top-0 animate-drift leading-none ${tone}`}
          style={{
            left: `${left}%`,
            fontSize: `${size}rem`,
            animationDuration: `${duration}s`,
            animationDelay: `${delay}s`,
          }}
        >
          {suit}
        </span>
      ))}
    </div>
  )
}
