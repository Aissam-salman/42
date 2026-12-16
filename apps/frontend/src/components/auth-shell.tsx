import type { ReactNode } from 'react'
import { CardFace } from '@components/game/card-face'
import { Panel } from '@components/ui/panel'
import { FloatingSuits } from '@components/floating-suits'
import LegalFooter from '@components/legal-footer'

// Same cards as the landing page
const QUEEN_OF_HEARTS = { id: 'auth-queen', suit: 'coeur', rank: 12 } as const
const KING_OF_SPADES = { id: 'auth-king', suit: 'pique', rank: 13 } as const
const AUTH_CARD =
  'aspect-[3/5] h-64 rounded-[4%] overflow-hidden shadow-[8px_8px_0_#000] motion-safe:animate-float'

interface AuthShellProps {
  /** Big hook on the left (wide screens) and above the form (phones). */
  title: string
  tagline: string
  children: ReactNode
}

/** Login and signup frame: a hook with the two cards on the left, the form in a game panel. */
export function AuthShell({ title, tagline, children }: AuthShellProps) {
  return (
    // The footer sits inside the main: the diagonal background covers the whole page
    <main className="relative isolate flex flex-1 flex-col overflow-hidden">
      <div aria-hidden="true" className="background_split" />
      <FloatingSuits />
      <div className="flex flex-1 items-center justify-center px-4 py-8 sm:py-12">
        <div className="grid w-full max-w-5xl items-center gap-8 lg:grid-cols-2 lg:gap-14">
          <div className="flex flex-col gap-3 text-center lg:text-left motion-safe:animate-fade-up">
            <h1 className="font-display text-5xl leading-[0.95] text-white uppercase shadow_custom sm:text-6xl lg:text-8xl">
              {title}
            </h1>
            <p className="text-lg font-medium text-white sm:text-xl">{tagline}</p>
            {/* The landing page cards: wide screens only */}
            <div aria-hidden="true" className="mt-6 hidden items-center -space-x-10 lg:flex">
              <div className={`${AUTH_CARD} -rotate-6`}>
                <CardFace card={QUEEN_OF_HEARTS} />
              </div>
              <div className={`${AUTH_CARD} rotate-6 [animation-delay:-2s]`}>
                <CardFace card={KING_OF_SPADES} />
              </div>
            </div>
          </div>
          <Panel className="w-full max-w-md justify-self-center border-white p-6 text-white sm:p-8 motion-safe:animate-pop-in [animation-delay:150ms]">
            {children}
          </Panel>
        </div>
      </div>
      <LegalFooter />
    </main>
  )
}
