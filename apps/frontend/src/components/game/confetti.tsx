// Fixed layout, not random: the same render every time (no Math.random in render)
const PIECES = [
  { left: 0, delay: 0.0, duration: 2.2, w: 6, h: 10, color: 'bg-yellow-custom' },
  { left: 37, delay: 0.13, duration: 2.9, w: 9, h: 13, color: 'bg-blue-custom' },
  { left: 74, delay: 0.26, duration: 2.6, w: 12, h: 16, color: 'bg-red-custom' },
  { left: 11, delay: 0.39, duration: 2.3, w: 6, h: 19, color: 'bg-white' },
  { left: 48, delay: 0.52, duration: 3.0, w: 9, h: 10, color: 'bg-yellow-custom' },
  { left: 85, delay: 0.65, duration: 2.7, w: 12, h: 13, color: 'bg-blue-custom' },
  { left: 22, delay: 0.78, duration: 2.4, w: 6, h: 16, color: 'bg-red-custom' },
  { left: 59, delay: 0.91, duration: 3.1, w: 9, h: 19, color: 'bg-white' },
  { left: 96, delay: 1.04, duration: 2.8, w: 12, h: 10, color: 'bg-yellow-custom' },
  { left: 33, delay: 1.17, duration: 2.5, w: 6, h: 13, color: 'bg-blue-custom' },
  { left: 70, delay: 1.3, duration: 2.2, w: 9, h: 16, color: 'bg-red-custom' },
  { left: 7, delay: 1.43, duration: 2.9, w: 12, h: 19, color: 'bg-white' },
  { left: 44, delay: 1.56, duration: 2.6, w: 6, h: 10, color: 'bg-yellow-custom' },
  { left: 81, delay: 0.09, duration: 2.3, w: 9, h: 13, color: 'bg-blue-custom' },
  { left: 18, delay: 0.22, duration: 3.0, w: 12, h: 16, color: 'bg-red-custom' },
  { left: 55, delay: 0.35, duration: 2.7, w: 6, h: 19, color: 'bg-white' },
  { left: 92, delay: 0.48, duration: 2.4, w: 9, h: 10, color: 'bg-yellow-custom' },
  { left: 29, delay: 0.61, duration: 3.1, w: 12, h: 13, color: 'bg-blue-custom' },
  { left: 66, delay: 0.74, duration: 2.8, w: 6, h: 16, color: 'bg-red-custom' },
  { left: 3, delay: 0.87, duration: 2.5, w: 9, h: 19, color: 'bg-white' },
  { left: 40, delay: 1.0, duration: 2.2, w: 12, h: 10, color: 'bg-yellow-custom' },
  { left: 77, delay: 1.13, duration: 2.9, w: 6, h: 13, color: 'bg-blue-custom' },
  { left: 14, delay: 1.26, duration: 2.6, w: 9, h: 16, color: 'bg-red-custom' },
  { left: 51, delay: 1.39, duration: 2.3, w: 12, h: 19, color: 'bg-white' },
  { left: 88, delay: 1.52, duration: 3.0, w: 6, h: 10, color: 'bg-yellow-custom' },
  { left: 25, delay: 0.05, duration: 2.7, w: 9, h: 13, color: 'bg-blue-custom' },
  { left: 62, delay: 0.18, duration: 2.4, w: 12, h: 16, color: 'bg-red-custom' },
  { left: 99, delay: 0.31, duration: 3.1, w: 6, h: 19, color: 'bg-white' },
  { left: 36, delay: 0.44, duration: 2.8, w: 9, h: 10, color: 'bg-yellow-custom' },
  { left: 73, delay: 0.57, duration: 2.5, w: 12, h: 13, color: 'bg-blue-custom' },
  { left: 10, delay: 0.7, duration: 2.2, w: 6, h: 16, color: 'bg-red-custom' },
  { left: 47, delay: 0.83, duration: 2.9, w: 9, h: 19, color: 'bg-white' },
  { left: 84, delay: 0.96, duration: 2.6, w: 12, h: 10, color: 'bg-yellow-custom' },
  { left: 21, delay: 1.09, duration: 2.3, w: 6, h: 13, color: 'bg-blue-custom' },
  { left: 58, delay: 1.22, duration: 3.0, w: 9, h: 16, color: 'bg-red-custom' },
  { left: 95, delay: 1.35, duration: 2.7, w: 12, h: 19, color: 'bg-white' },
]

/** Confetti falling once over the screen, for a win. Decorative, gone with reduced motion. */
export function Confetti() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden motion-reduce:hidden"
    >
      {PIECES.map(({ left, delay, duration, w, h, color }, i) => (
        <span
          key={i}
          className={`absolute top-0 rounded-[2px] border border-black motion-safe:animate-confetti ${color}`}
          style={{
            left: `${left}%`,
            width: w,
            height: h,
            animationDelay: `${delay}s`,
            animationDuration: `${duration}s`,
          }}
        />
      ))}
    </div>
  )
}
