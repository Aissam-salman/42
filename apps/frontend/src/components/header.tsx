import type { Data } from '@api-starter-kit/backend/data'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import { Button } from '@components/ui/button'
import AvatarMenu from '@components/avatar-menu'
import { MenuIcon } from 'lucide-react'
import { Menu } from '@base-ui/react/menu'
import { cx } from 'class-variance-authority'

interface HeaderProps {
  isLogin: string
  user: Data.User | null
  className?: string
}

// Pages that already lead to a game, or where the player is not logged in yet
const PAGES_WITHOUT_PLAY = ['/', '/user-home', '/game', '/login', '/signup']

const Header = ({ isLogin, user, className }: HeaderProps) => {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const isConnected = isLogin === 'connected' && user !== null

  // Nav links, shared by the mobile menu and the desktop bar
  const links = [
    { to: '/user-home', label: 'Accueil', show: isConnected && pathname === '/' },
    { to: '/game', label: 'Jouer', show: isConnected && !PAGES_WITHOUT_PLAY.includes(pathname) },
    { to: '/rules', label: 'Regles du jeu', show: pathname !== '/' && pathname !== '/rules' },
  ].filter((link) => link.show)

  return (
    <header
      className={cx(
        // caché pendant une partie en plein écran (data-immersive posé par game-stage.tsx)
        'bg-dark-custom px-8 py-5 flex justify-between items-center border-b-4 border-yellow-custom [[data-immersive]_&]:hidden',
        className
      )}
    >
      <Link
        className="text-yellow-custom text-xl font-bold"
        to={isConnected ? '/user-home' : '/'}
      >
        AURA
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
                    <NavLink to={link.to} className="hover:underline">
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
          {links
            .filter((link) => link.to !== '/user-home')
            .map((link) => (
              <NavLink key={link.to} to={link.to} className="text-xl text-white uppercase hover:underline">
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
