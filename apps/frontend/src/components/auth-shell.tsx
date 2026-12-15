import type { ReactNode } from 'react'
import card1 from '@assets/card_home1.png'
import card2 from '@assets/card_home2.png'
import { Panel } from '@components/ui/panel'
import { FloatingSuits } from '@components/floating-suits'
import LegalFooter from '@components/legal-footer'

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
            {/* Fanned cards: decoration, wide screens only */}
            <div aria-hidden="true" className="relative mt-6 hidden h-64 lg:block">
              <img
                src={card1}
                alt=""
                className="absolute left-6 h-60 -rotate-12 drop-shadow-[6px_6px_0_#000] motion-safe:animate-float"
              />
              <img
                src={card2}
                alt=""
                className="absolute left-40 h-60 rotate-8 drop-shadow-[6px_6px_0_#000] motion-safe:animate-float [animation-delay:-2s]"
              />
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
