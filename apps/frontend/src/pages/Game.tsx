import { useNavigate } from 'react-router'
import { useUserStore } from '../stores/auth_store'

const Game = () => {
  const navigate = useNavigate()
  const user = useUserStore((state) => state.user)

  if (!user) {
    navigate('/login')
    return
  }

  return (
    <>
      <div className="flex min-h-screen flex-col bg-amber-100 background_home">
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
          <section>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Game page</h1>
            <p>Nickname: {user.nickname}</p>
            <p>email: {user.email}</p>
            {user.avatarUrl &&
              <img src={user.avatarUrl} alt="avatar" className='w-14 h-14 rounded-full'/>
            }
          </section>
        </main>
      </div>
    </>
  )
}

export default Game
