import { useId } from 'react'

interface LogoProps {
  className?: string
}

/**
 * The Aura logo: a tilted ace on a yellow aura burst, split blue / yellow / red like the game
 * background, with halftone texture and an extruded "A". The card spins slowly on itself
 * (not with reduced motion). Same drawing as public/favicon.svg.
 */
export function Logo({ className = 'size-16' }: LogoProps) {
  return (
    <span
      role="img"
      aria-label="Aura"
      className={`relative inline-block perspective-[240px] ${className}`}
    >
      <Burst />
      <span className="absolute inset-0 transform-3d motion-safe:animate-logo-spin">
        <Card />
        {/* Back face: turned around so the "A" still reads the right way */}
        <Card className="rotate-y-180" />
      </span>
    </span>
  )
}

function Burst() {
  const id = useId()
  return (
    <svg viewBox="0 0 64 64" className="absolute inset-0 size-full" aria-hidden>
      <defs>
        <linearGradient id={`${id}-gy`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffe9c" />
          <stop offset="1" stopColor="#f5d000" />
        </linearGradient>
      </defs>
      <polygon
        points="35.2,1.2 39.1,11.2 48.3,5.6 47.4,16.3 58.1,15.3 52.7,24.6 62.8,28.3 53.9,34.3 61.3,42.0 50.7,43.6 54.1,53.8 43.8,50.5 42.5,61.2 34.6,53.8 28.8,62.8 24.9,52.8 15.7,58.4 16.6,47.7 5.9,48.7 11.3,39.4 1.2,35.7 10.1,29.7 2.7,22.0 13.3,20.4 9.9,10.2 20.2,13.5 21.5,2.8 29.4,10.2"
        fill={`url(#${id}-gy)`}
        stroke="#000"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function Card({ className = '' }: { className?: string }) {
  // Unique ids: each face has its own gradients and patterns
  const id = useId()
  return (
    <svg
      viewBox="0 0 64 64"
      className={`absolute inset-0 size-full backface-hidden ${className}`}
      aria-hidden
    >
      <defs>
        <clipPath id={`${id}-c`}>
          <rect x="15" y="9" width="34" height="46" rx="5" />
        </clipPath>
        <linearGradient id={`${id}-gb`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9ae6ff" />
          <stop offset=".6" stopColor="#4ccdf8" />
          <stop offset="1" stopColor="#1f8fc4" />
        </linearGradient>
        <linearGradient id={`${id}-gr`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff9bd9" />
          <stop offset=".5" stopColor="#fc65c3" />
          <stop offset="1" stopColor="#c2338c" />
        </linearGradient>
        <linearGradient id={`${id}-gy`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffe9c" />
          <stop offset="1" stopColor="#f5d000" />
        </linearGradient>
        <linearGradient id={`${id}-ga`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#fff6b0" />
        </linearGradient>
        <pattern
          id={`${id}-dots`}
          width="2.4"
          height="2.4"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(30)"
        >
          <circle cx="1.2" cy="1.2" r=".55" fill="#000" fillOpacity=".22" />
        </pattern>
        <linearGradient id={`${id}-gloss`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g transform="rotate(-10 32 32)">
        <rect x="20" y="13" width="34" height="46" rx="5" fill="#000" />
        <rect
          x="18"
          y="11"
          width="34"
          height="46"
          rx="5"
          fill="#c2338c"
          stroke="#000"
          strokeWidth="2"
        />
        <g clipPath={`url(#${id}-c)`}>
          <rect width="64" height="64" fill={`url(#${id}-gr)`} />
          <polygon points="0,0 64,0 0,64" fill={`url(#${id}-gb)`} />
          <polygon points="64,0 68.5,0 0,68.5 0,64" fill={`url(#${id}-gy)`} />
          <rect width="64" height="64" fill={`url(#${id}-dots)`} />
          <polygon points="15,9 49,9 15,27" fill={`url(#${id}-gloss)`} />
        </g>
        <rect
          x="15"
          y="9"
          width="34"
          height="46"
          rx="5"
          fill="none"
          stroke="#000"
          strokeWidth="2.6"
        />
        <g transform="translate(-0.5 -1)">
          <path
            transform="translate(3.30 3.30)"
            fill="#000"
            fillRule="evenodd"
            d="M21.5 47 L28.6 17 H35.4 L42.5 47 H36.6 L35.3 41 H28.7 L27.4 47 Z M29.8 35.6 H34.2 L32 25 Z"
          />
          <path
            transform="translate(2.75 2.75)"
            fill="#7a2a5c"
            fillRule="evenodd"
            d="M21.5 47 L28.6 17 H35.4 L42.5 47 H36.6 L35.3 41 H28.7 L27.4 47 Z M29.8 35.6 H34.2 L32 25 Z"
          />
          <path
            transform="translate(2.20 2.20)"
            fill="#7a2a5c"
            fillRule="evenodd"
            d="M21.5 47 L28.6 17 H35.4 L42.5 47 H36.6 L35.3 41 H28.7 L27.4 47 Z M29.8 35.6 H34.2 L32 25 Z"
          />
          <path
            transform="translate(1.65 1.65)"
            fill="#7a2a5c"
            fillRule="evenodd"
            d="M21.5 47 L28.6 17 H35.4 L42.5 47 H36.6 L35.3 41 H28.7 L27.4 47 Z M29.8 35.6 H34.2 L32 25 Z"
          />
          <path
            transform="translate(1.10 1.10)"
            fill="#7a2a5c"
            fillRule="evenodd"
            d="M21.5 47 L28.6 17 H35.4 L42.5 47 H36.6 L35.3 41 H28.7 L27.4 47 Z M29.8 35.6 H34.2 L32 25 Z"
          />
          <path
            transform="translate(0.55 0.55)"
            fill="#7a2a5c"
            fillRule="evenodd"
            d="M21.5 47 L28.6 17 H35.4 L42.5 47 H36.6 L35.3 41 H28.7 L27.4 47 Z M29.8 35.6 H34.2 L32 25 Z"
          />
          <path
            fill={`url(#${id}-ga)`}
            stroke="#000"
            strokeWidth="1.8"
            strokeLinejoin="round"
            fillRule="evenodd"
            d="M21.5 47 L28.6 17 H35.4 L42.5 47 H36.6 L35.3 41 H28.7 L27.4 47 Z M29.8 35.6 H34.2 L32 25 Z"
          />
        </g>
      </g>
    </svg>
  )
}
