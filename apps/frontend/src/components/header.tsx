import type { Data } from '@api-starter-kit/backend/data'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import { Button } from '@components/ui/button'
import AvatarMenu from '@components/avatar-menu'
import { useLogout } from '@lib/use-logout'
import { Avatar } from '@components/ui/avatar'
import { Logo } from '@components/ui/logo'
import { MenuIcon } from 'lucide-react'
import { Menu } from '@base-ui/react/menu'
import { cx } from 'class-variance-authority'

interface HeaderProps {
  isLogin: string
  user: Data.User | null
  className?: string
}

// Same links on every page: only the current one changes style
const CONNECTED_LINKS = [
  { to: '/user-home', label: 'Accueil' },
  { to: '/game', label: 'Jouer' },
  { to: '/score', label: 'Score' },
  { to: '/rules', label: 'Regles du jeu' },
]
const GUEST_LINKS = [{ to: '/rules', label: 'Regles du jeu' }]

const Header = ({ isLogin, user, className }: HeaderProps) => {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const onLogout = useLogout()
  const isConnected = isLogin === 'connected' && user !== null

  // Nav links, shared by the mobile menu and the desktop bar
  const links = isConnected ? CONNECTED_LINKS : GUEST_LINKS

  return (
    <header
      className={cx(
        // caché pendant une partie en plein écran (data-immersive posé par game-stage.tsx)
        'bg-dark-custom px-8 py-5 flex justify-between items-center border-b-4 border-yellow-custom [[data-immersive]_&]:hidden',
        className
      )}
    >
      <Link to="/" aria-label="Aura, accueil" className="-my-4">
        <Logo />
      </Link>
      {/* Phone: one burger menu with the links, then the account (or login / signup) */}
      <Menu.Root>
        <Menu.Trigger
          aria-label="Menu"
          className="grid size-10 cursor-pointer place-items-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-yellow-custom data-popup-open:ring-2 data-popup-open:ring-yellow-custom sm:hidden"
        >
          <MenuIcon className="text-yellow-custom" />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner sideOffset={10} align="end" className="z-50">
            <Menu.Popup className="min-w-60 border-2 border-yellow-custom bg-dark-custom py-2 text-white shadow-[6px_6px_0_#000] outline-none">
              {isConnected && (
                // The avatar row is the link to the account page
                <Menu.Item
                  className={cx(
                    'menu-item gap-3 border-b border-white/15 pb-3 normal-case',
                    pathname.startsWith('/account') && 'text-yellow-custom'
                  )}
                  onClick={() => navigate('/account')}
                >
                  <Avatar src={user.avatarUrl} name={user.nickname} />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-bold">{user.nickname}</span>
                    <span className="text-sm text-white/60">Voir mon compte</span>
                  </span>
                </Menu.Item>
              )}
              {links.map((link) => (
                <Menu.Item
                  key={link.to}
                  className={cx('menu-item', pathname === link.to && 'text-yellow-custom')}
                  onClick={() => navigate(link.to)}
                >
                  {link.label}
                </Menu.Item>
              ))}
              <div className="my-1 border-t border-white/15" />
              {isConnected ? (
                <>
                  <Menu.Item className="menu-item" onClick={onLogout}>
                    Déconnexion
                  </Menu.Item>
                </>
              ) : (
                <>
                  <Menu.Item className="menu-item" onClick={() => navigate('/login')}>
                    Connexion
                  </Menu.Item>
                  <Menu.Item
                    className="menu-item text-yellow-custom"
                    onClick={() => navigate('/signup')}
                  >
                    S'inscrire
                  </Menu.Item>
                </>
              )}
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      {/*tablet, laptop*/}

      <div className="hidden sm:flex sm:items-center sm:gap-4">
        <div className="flex items-center gap-6">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                cx(
                  'text-xl uppercase underline-offset-4',
                  isActive ? 'text-yellow-custom underline' : 'text-white hover:underline'
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
        </div>
        <div className="flex items-center justify-between gap-6">
          {isConnected ? (
            <AvatarMenu user={user} />
          ) : (
            <div className="flex items-center gap-2">
              <Button
                variant="link"
                className="uppercase text-xl"
                onClick={() => navigate('/login')}
              >
                Connexion
              </Button>
              <Button size="lg" className="uppercase text-xl" onClick={() => navigate('/signup')}>
                S'inscrire
              </Button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

export default Header
