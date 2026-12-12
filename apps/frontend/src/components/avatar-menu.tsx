import type { Data } from '@api-starter-kit/backend/data'
import { useNavigate } from 'react-router'
import { Menu } from '@base-ui/react/menu'
import { useUserStore } from '@stores/auth-store'
import { Avatar } from '@components/ui/avatar'

interface AvatarMenuProps {
  user: Data.User
}

/** Le menu du compte, ouvert au clic sur l'avatar : « Mon compte » et « Déconnexion ». */
const AvatarMenu = ({ user }: AvatarMenuProps) => {
  const navigate = useNavigate()
  const logout = useUserStore((state) => state.logout)

  // Leave the protected page first: logging out on it would redirect to /login
  const onLogout = () => {
    navigate('/', { flushSync: true })
    logout()
  }

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label="Menu du compte"
        className="cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-yellow-custom data-popup-open:ring-2 data-popup-open:ring-yellow-custom"
      >
        <Avatar src={user.avatarUrl} name={user.nickname} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={10} align="end" className="z-50">
          <Menu.Popup className="min-w-48 border-2 border-yellow-custom bg-dark-custom py-2 text-white shadow-[6px_6px_0_#000] outline-none">
            <div className="truncate border-b border-white/15 px-4 pb-2 text-sm text-white/60">
              {user.nickname}
            </div>
            <Menu.Item className="menu-item" onClick={() => navigate('/account')}>
              Mon compte
            </Menu.Item>
            <Menu.Item className="menu-item" onClick={onLogout}>
              Déconnexion
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}

export default AvatarMenu
