import { useNavigate } from 'react-router'
import { useUserStore } from '@stores/auth-store'

/** Logs out. Leaves the protected page first: logging out on it would redirect to /login. */
export function useLogout() {
  const navigate = useNavigate()
  const logout = useUserStore((state) => state.logout)
  return () => {
    navigate('/', { flushSync: true })
    logout()
  }
}
