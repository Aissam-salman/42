import type { Data } from '@api-starter-kit/backend/data'
import { useEffect } from 'react'
import { getCurrentUserWithToken } from '@lib/api'
import { useUserStore } from '@stores/auth-store'
import { Outlet } from 'react-router'
import Header from '@components/header'

const RootLayout = () => {
  const user: Data.User | null = useUserStore((state) => state.user)
  const setUser = useUserStore((state) => state.setUser)
  const isLogin = useUserStore((state) => state.status)
  const logout = useUserStore((state) => state.logout)
  const setStatus = useUserStore((state) => state.setStatus)
  const token = useUserStore((state) => state.token)

  useEffect(() => {
    async function loadUser() {
      if (token) {
        const [res, error] = await getCurrentUserWithToken()
        if (error) {
          console.log(error.cause)
          console.log(error.message)
          logout()
          return
        }
        setUser(res.data)
        setStatus('connected')
        return
      }
      console.log('No token dispo')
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
