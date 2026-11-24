import { Navigate, Outlet } from "react-router"
import { useUserStore } from "@stores/auth-store"

const AuthLayout = () => {
  const status = useUserStore((state) => state.status)
  if (status === 'loading') return <div>Loading...</div>
    if (status !== 'connected') return <Navigate to='/login' replace />
    return <Outlet />
}

  export default AuthLayout
