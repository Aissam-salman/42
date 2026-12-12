import type { ReactNode } from 'react'
import { Surface } from '@components/ui/surface'
import LegalFooter from '@components/legal-footer'

interface LegalPageProps {
  title: string
  /** Date shown under the title, e.g. "12 décembre 2026" */
  updated?: string
  children: ReactNode
}

/** Layout of the text pages (CGU, privacy, contact): a title and readable sections. */
export function LegalPage({ title, updated, children }: LegalPageProps) {
  return (
    <>
      <main className="background_home flex flex-1 flex-col items-center p-3 xl:p-10">
        <Surface className="flex w-full max-w-3xl flex-col gap-6 text-white lg:text-lg">
          <header>
            <h1 className="text-4xl text-yellow-custom uppercase shadow_custom lg:text-6xl">
              {title}
            </h1>
            {updated && <p className="text-white/80">Dernière mise à jour : {updated}</p>}
          </header>
          {children}
        </Surface>
      </main>
      <LegalFooter />
    </>
  )
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-display text-2xl tracking-wide text-yellow-custom uppercase lg:text-3xl">
        {title}
      </h2>
      {children}
    </section>
  )
}
