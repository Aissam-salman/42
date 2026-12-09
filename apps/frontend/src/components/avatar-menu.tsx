import type { Data } from '@api-starter-kit/backend/data'
import { useNavigate } from 'react-router'
import { Menu } from '@base-ui/react/menu'
import { useUserStore } from '@stores/auth-store'
import { assetUrl } from '@lib/client'

interface AvatarMenuProps {
  user: Data.User
}

const ITEM_CLASS =
  'flex cursor-pointer items-center px-4 py-2 text-lg uppercase outline-none select-none data-highlighted:bg-white/10 data-highlighted:text-yellow-custom'

/** Le menu du compte, ouvert au clic sur l'avatar : « Mon compte » et « Déconnexion ». */
const AvatarMenu = ({ user }: AvatarMenuProps) => {
  const navigate = useNavigate()
  const logout = useUserStore((state) => state.logout)

  const onLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label="Menu du compte"
        className="cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-yellow-custom data-popup-open:ring-2 data-popup-open:ring-yellow-custom"
      >
        {user.avatarUrl ? (
          <img src={assetUrl(user.avatarUrl)} alt="" className="h-10 w-10 rounded-full object-cover" />
        ) : (
          <span className="grid h-10 w-10 place-items-center rounded-full bg-white/15 font-bold text-white uppercase">
            {user.nickname.slice(0, 2)}
          </span>
        )}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={10} align="end" className="z-50">
          <Menu.Popup className="min-w-48 border-2 border-yellow-custom bg-dark-custom py-2 text-white shadow-[6px_6px_0_#000] outline-none">
            <div className="truncate border-b border-white/15 px-4 pb-2 text-sm text-white/60">
              {user.nickname}
            </div>
            <Menu.Item className={ITEM_CLASS} onClick={() => navigate('/account')}>
              Mon compte
            </Menu.Item>
            <Menu.Item className={ITEM_CLASS} onClick={onLogout}>
              Déconnexion
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}

export default AvatarMenu
