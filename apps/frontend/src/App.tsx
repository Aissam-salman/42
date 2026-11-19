import { Button } from './components/ui/Button'
import { NavLink, Link, useNavigate } from 'react-router'
import { useUserStore } from './stores/auth_store'
import type { Data } from '@api-starter-kit/backend/data'
import { getCurrentUserWithToken } from './lib/api'
import { useEffect } from 'react'

function App() {
  const user: Data.User | null = useUserStore((state) => state.user)
  const setUser = useUserStore((state) => state.setUser)
  const isLogin = useUserStore((state) => state.status)
  const token = useUserStore((state) => state.token)
  const navigate = useNavigate()

  useEffect(() => {
    async function loadUser() {
      if (token) {
        const [data, error] = await getCurrentUserWithToken()
        if (error) {
          console.log(error.cause)
          console.log(error.message)
          return
        }
        console.log(data)
        setUser(data.data)
        return
      }
      console.log('No token dispo')
      return
    }
    loadUser()
  }, [])

  return (
    <>
      <div className="background_home min-h-screen">
        <header className="bg-dark-custom px-8 py-5 justify-between flex items-center border-b-2 border-yellow-custom">
          <div className="text-yellow-custom text-xl font-bold">LOGO</div>
          <div className="flex gap-6">
            <NavLink to="" className="text-white hover:cursor-pointer hover:underline">
              Play
            </NavLink>
            <NavLink to="/rules" className="text-white hover:cursor-pointer hover:underline">
              Rules
            </NavLink>
          </div>
          {isLogin === 'connected' ? (
            <div>
              {user && <div>user?.nickname</div>}
              <Button onClick={() => navigate('/account')}>Compte</Button>
            </div>
          ) : (
            <div className="flex gap-2">
              <Button onClick={() => navigate('/login')}>Login</Button>
              <Button variant={'secondary'} onClick={() => navigate('/signup')}>
                Signup
              </Button>
            </div>
          )}
        </header>
        <section className="hero flex flex-col items-center justify-center h-svh gap-4">
          <Button size={'xxl'} onClick={() => navigate('/game')}>
            Play
          </Button>
          <Link to="/ws">WebSocket mini chat</Link>
        </section>
      </div>
    </>
  )
}

export default App
