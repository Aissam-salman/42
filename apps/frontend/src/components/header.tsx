import type { Data } from '@api-starter-kit/backend/data'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import { Button } from '@components/ui/button'
import { useUserStore } from '@stores/auth-store'
import { MenuIcon } from 'lucide-react'
import { Menu } from '@base-ui/react/menu'
import { cx } from 'class-variance-authority'

interface HeaderProps {
  isLogin: string
  user: Data.User | null
  className?: string
}

const Header = ({ isLogin, user, className }: HeaderProps) => {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const isLandingPage = pathname === '/'
  const isGamePage = pathname === '/game'
  const isRulesPage = pathname === '/rules'
  const isUserHomePage = pathname === '/user-home'
  const isAuthFormPage = pathname === '/login' || pathname === '/signup'
  const isGuestRulesPage = isRulesPage && !(isLogin === 'connected' && user)
  const logout = useUserStore((state) => state.logout)

  const onLogout = () => {
    navigate('/', { flushSync: true })
    logout()
    return
  }

  return (
    <header
      className={cx(
        'bg-dark-custom px-8 py-5 flex justify-between items-center border-b-4 border-yellow-custom',
        className
      )}
    >
      <Link
        className="text-yellow-custom text-xl font-bold"
        to={isLogin === 'connected' && user ? '/user-home' : ''}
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
                {isLandingPage && isLogin === 'connected' && user && (
                  <Menu.Item className={''}>
                    <NavLink to="/user-home" className="hover:cursor-pointer hover:underline">
                      Accueil
                    </NavLink>
                  </Menu.Item>
                )}
                {!isLandingPage &&
                  !isUserHomePage &&
                  !isAuthFormPage &&
                  !isGuestRulesPage &&
                  isLogin === 'connected' &&
                  user &&
                  !isGamePage && (
                  <Menu.Item className={''}>
                    <NavLink
                      to="/game"
                      className="text-white text-xl hover:cursor-pointer uppercase hover:underline"
                    >
                      Jouer
                    </NavLink>
                  </Menu.Item>
                )}
                {!isLandingPage && !isRulesPage && !isGuestRulesPage && (
                  <Menu.Item className={''}>
                    <NavLink to="/rules" className="hover:cursor-pointer hover:underline">
                      Regles du jeu
                    </NavLink>
                  </Menu.Item>
                )}
                {isLogin === 'connected' && user ? null : (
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
        {isLogin === 'connected' && user ? (
          <div className="flex gap-1 item-center justify-center">
            {user.avatarUrl && (
              <Menu.Root>
                <Menu.Trigger className={''}>
                  <img src={user.avatarUrl} alt="avatar" className="w-10 h-10 rounded-full" />
                </Menu.Trigger>
                <Menu.Portal>
                  <Menu.Positioner
                    className={'bg-dark-custom text-white text-xl uppercase'}
                    sideOffset={8}
                    align="start"
                  >
                    <Menu.Popup className={'p-5'}>
                      <Menu.Item className={''}>
                        <NavLink to="/account" className="hover:cursor-pointer hover:underline">
                          profil
                        </NavLink>
                      </Menu.Item>
                      <Menu.Item className={''} onClick={onLogout}>
                          logout
                      </Menu.Item>
                    </Menu.Popup>
                  </Menu.Positioner>
                </Menu.Portal>
              </Menu.Root>
            )}
          </div>
        ) : null}
      </div>
      {/*tablet, laptop*/}

      <div className="hidden sm:flex sm:items-center sm:gap-4">
        <div className="flex items-center gap-6">
          {/* {isLandingPage && isLogin === 'connected' && user && (
            <NavLink
              to="/user-home"
              className="text-white text-xl hover:cursor-pointer uppercase hover:underline"
            >
              Accueil
            </NavLink>
          )} */}
          {!isLandingPage &&
            !isUserHomePage &&
            !isAuthFormPage &&
            !isGuestRulesPage &&
            isLogin === 'connected' &&
            user &&
            !isGamePage && (
            <NavLink
              to="/game"
              className="text-white text-xl hover:cursor-pointer uppercase hover:underline"
            >
              Jouer
            </NavLink>
          )}
          {!isLandingPage && !isRulesPage && !isGuestRulesPage && (
            <NavLink
              to="/rules"
              className="text-white text-xl hover:cursor-pointer uppercase hover:underline"
            >
              Regles du jeu
            </NavLink>
          )}
        </div>
        <div className="flex items-center justify-between gap-6">
          {isLogin === 'connected' && user ? (
            <div className="flex gap-1 item-center justify-center">
              {user.avatarUrl && (
                <Link to="/account">
                  <img src={user.avatarUrl} alt="avatar" className="w-10 h-10 rounded-full" />
                </Link>
              )}
              <Button variant="link" className="uppercase text-xl" onClick={onLogout}>
                Logout
              </Button>
            </div>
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
