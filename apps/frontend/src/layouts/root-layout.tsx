import type { Data } from '@api-starter-kit/backend/data'
import { useEffect, useRef } from 'react'
import { getCurrentUserWithToken } from '@lib/api'
import { useUserStore } from '@stores/auth-store'
import { Outlet, useLocation } from 'react-router'
import Header from '@components/header'

const RootLayout = () => {
  const user: Data.User | null = useUserStore((state) => state.user)
  const isLogin = useUserStore((state) => state.status)
  const page = useRef<HTMLDivElement>(null)
  const { pathname } = useLocation()

  // Page change: the new page slides up into place. Animated with the Web Animations API, so the
  // page is not remounted (a remount would reopen the socket). Skipped in a match and with
  // reduced motion; the transform is gone once the animation ends.
  useEffect(() => {
    if (pathname.startsWith('/game/')) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    page.current?.animate(
      [
        { opacity: 0, transform: 'translateY(16px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 350, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
    )
  }, [pathname])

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
      <div ref={page} className="flex flex-1 flex-col">
        <Outlet />
      </div>
    </div>
  )
}

export default RootLayout
