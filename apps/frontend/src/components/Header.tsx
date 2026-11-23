import type { Data } from "@api-starter-kit/backend/data"
import { Link, NavLink, useNavigate } from "react-router"
import { Button } from "./ui/Button"
import { useUserStore } from "../stores/auth_store"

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
    <header className="bg-dark-custom px-8 py-5 justify-between flex items-center border-b-2 border-yellow-custom">
      <Link className="text-yellow-custom text-xl font-bold" to="/">LOGO</Link>
      <div className="flex gap-6">
        <NavLink to="/game" className="text-white hover:cursor-pointer hover:underline">
          Play
        </NavLink>
        <NavLink to="/rules" className="text-white hover:cursor-pointer hover:underline">
          Rules
        </NavLink>
        {isLogin === 'connected' ? (
          <div className="flex gap-1">
            {user && <div>user?.nickname</div>}
            <Button onClick={() => navigate('/account')}>Compte</Button>
            <Button onClick={onLogout}>Logout</Button>
          </div>
        ) : (
          <div className="flex gap-2">
            <Button onClick={() => navigate('/login')}>Login</Button>
            <Button variant={'secondary'} onClick={() => navigate('/signup')}>
              Signup
            </Button>
          </div>
        )}
      </div>
    </header>
  )
}

export default Header
