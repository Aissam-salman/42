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
    <header className="bg-dark-custom px-8 py-5 flex justify-between items-center border-b-4 border-yellow-custom">
      <Link className="text-yellow-custom text-xl font-bold" to="/">AURA</Link>
      <div className="flex items-center gap-6">
        <NavLink to="/game" className="text-white text-xl hover:cursor-pointer uppercase hover:underline">
          Jouer
        </NavLink>
        <NavLink to="/rules" className="text-white text-xl hover:cursor-pointer uppercase hover:underline">
          Regle du jeu
        </NavLink>
      </div>
        <div className="flex items-center justify-between gap-6">
        {isLogin === 'connected' && user ? (
          <div className="flex gap-1 item-center justify-center">
            {user.avatarUrl &&
              <Link to='/account'>
                <img src={user.avatarUrl} alt="avatar" className='w-10 h-10 rounded-full'/>
              </Link>
            }
            <Button variant='link' onClick={onLogout}>Logout</Button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Button  variant='link' className="uppercase text-xl" onClick={() => navigate('/login')}>
              Connexion
            </Button>
            <Button size='lg' className="uppercase text-xl" onClick={() => navigate('/signup')}>S'inscrire</Button>
          </div>
        )}
      </div>
    </header>
  )
}

export default Header
