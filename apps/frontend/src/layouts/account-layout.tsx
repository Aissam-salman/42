import { NavLink, Outlet } from 'react-router'
import { cx } from 'class-variance-authority'
import { Panel } from '@components/ui/panel'

const TABS = [
  { to: '/account', label: 'Profil', end: true },
  { to: '/account/security', label: 'Sécurité', end: false },
]

/** Account pages: title, Profil / Sécurité tabs, and the page in a game panel. */
const AccountLayout = () => {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-8 sm:py-12">
      <div className="flex w-full max-w-2xl flex-col items-center gap-5">
        <h1 className="text-center font-display text-5xl tracking-wide text-white uppercase text-shadow-hard sm:text-6xl">
          Mon compte
        </h1>
        <nav aria-label="Compte" className="flex gap-3">
          {TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                cx(
                  'rounded-md border-2 border-black px-4 py-1.5 font-display text-xl tracking-wider uppercase shadow-[3px_3px_0_#000] transition-colors',
                  isActive
                    ? 'bg-yellow-custom text-dark-custom'
                    : 'bg-dark-custom/75 text-white hover:bg-dark-custom'
                )
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
        <Panel className="w-full border-white p-5 text-white sm:p-8 motion-safe:animate-pop-in">
          <Outlet />
        </Panel>
      </div>
    </main>
  )
}

export default AccountLayout
