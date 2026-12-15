import type { Data } from '@api-starter-kit/backend/data'
import { Link, NavLink, useNavigate } from 'react-router'
import { Button } from '@components/ui/button'
import AvatarMenu from '@components/avatar-menu'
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
      {/*mobile*/}
      <div className="sm:hidden flex gap-6">
        <Menu.Root>
          <Menu.Trigger className={''}>
            <MenuIcon className="text-yellow-custom" />
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner
              className={'bg-dark-custom text-white text-xl uppercase'}
              sideOffset={8}
              align="start"
            >
              <Menu.Popup className={'p-5 text-left'}>
                {links.map((link) => (
                  <Menu.Item key={link.to}>
                    <NavLink
                      to={link.to}
                      className={({ isActive }) =>
                        isActive
                          ? 'text-yellow-custom underline underline-offset-4'
                          : 'hover:underline'
                      }
                    >
                      {link.label}
                    </NavLink>
                  </Menu.Item>
                ))}
                {isConnected ? null : (
                  <>
                    <Menu.Item>
                      <NavLink to="/login" className="hover:cursor-pointer hover:underline">
                        Connexion
                      </NavLink>
                    </Menu.Item>
                    <Menu.Item className={'mt-2'}>
                      <Button className="uppercase text-xl" onClick={() => navigate('/signup')}>
                        S'inscrire
                      </Button>
                    </Menu.Item>
                  </>
                )}
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
        {isConnected && <AvatarMenu user={user} />}
      </div>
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
