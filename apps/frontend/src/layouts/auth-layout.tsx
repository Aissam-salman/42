import { useEffect } from 'react'
import { Navigate, Outlet } from 'react-router'
import { useUserStore } from '@stores/auth-store'
import { connectSocket, disconnectSocket } from '@lib/socket'

const AuthLayout = () => {
  const status = useUserStore((state) => state.status)
  const token = useUserStore((state) => state.token)

  // One socket per session: opened once logged in, closed on logout (status change) or when leaving
  useEffect(() => {
    if (status !== 'connected' || !token) return
    connectSocket(token)
    return () => disconnectSocket()
  }, [status, token])

  if (status === 'loading') return <div>Loading...</div>
  if (status !== 'connected') return <Navigate to="/login" replace />
  return <Outlet />
}

export default AuthLayout
