import type { Data } from '@api-starter-kit/backend/data'
import { useEffect } from 'react'
import { getCurrentUserWithToken } from '@lib/api'
import { useUserStore } from '@stores/auth-store'
import { Outlet } from 'react-router'
import Header from '@components/header'

const RootLayout = () => {
  const user: Data.User | null = useUserStore((state) => state.user)
  const isLogin = useUserStore((state) => state.status)

  // Once at startup: check the stored token. Read the store directly, the effect must not rerun
  useEffect(() => {
    const { token, setUser, setStatus, logout } = useUserStore.getState()
    async function loadUser() {
      if (token) {
        const [res, error] = await getCurrentUserWithToken()
        if (error) {
          logout()
          return
        }
        setUser(res.data)
        setStatus('connected')
        return
      }
      setStatus('disconnected')
      return
    }
    loadUser()
  }, [])

  return (
    <div className="flex flex-col min-h-dvh antialiased overflow-hidden background_home">
      <Header isLogin={isLogin} user={user} />
      <Outlet />
    </div>
  )
}

export default RootLayout
