import type { Data } from '@api-starter-kit/backend/data'
import { Link, NavLink, useNavigate } from 'react-router'
import { Button } from '@components/ui/button'
import { useUserStore } from '@stores/auth_store'
import { MenuIcon } from 'lucide-react'
import { Menu } from '@base-ui/react/menu'

interface HeaderProps {
  isLogin: string
  user: Data.User | null
}

const Header = ({ isLogin, user }: HeaderProps) => {
  const navigate = useNavigate()
  const logout = useUserStore((state) => state.logout)

  const onLogout = () => {
    logout()
    navigate('/')
    return
  }

  return (
    <header className="bg-dark-custom px-8 py-5 flex justify-between items-center border-b-4 border-yellow-custom">
      <Link className="text-yellow-custom text-xl font-bold" to="/">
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
              <Menu.Popup className={'p-5'}>
                <Menu.Item className={''}>
                  <NavLink
                    to="/game"
                    className="text-white text-xl hover:cursor-pointer uppercase hover:underline"
                  >
                    Jouer
                  </NavLink>
                </Menu.Item>
                <Menu.Item className={''}>
                  <NavLink to="/rules" className="hover:cursor-pointer hover:underline">
                    Regle du jeu
                  </NavLink>
                </Menu.Item>
                <Menu.Item className={''}>
                  {isLogin === 'connected' && user ? null : (
                    <div className="flex items-center gap-2">
                      <Button
                        variant="link"
                        className="uppercase text-xl"
                        onClick={() => navigate('/login')}
                      >
                        Connexion
                      </Button>
                      <Button
                        size="lg"
                        className="uppercase text-xl"
                        onClick={() => navigate('/signup')}
                      >
                        S'inscrire
                      </Button>
                    </div>
                  )}
                </Menu.Item>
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
                          profile
                        </NavLink>
                      </Menu.Item>
                      <Menu.Item className={''}>
                        <NavLink
                          to="/logout"
                          className=" text-red-custom hover:cursor-pointer hover:underline"
                        >
                          logout
                        </NavLink>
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
          <NavLink
            to="/game"
            className="text-white text-xl hover:cursor-pointer uppercase hover:underline"
          >
            Jouer
          </NavLink>
          <NavLink
            to="/rules"
            className="text-white text-xl hover:cursor-pointer uppercase hover:underline"
          >
            Regle du jeu
          </NavLink>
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
