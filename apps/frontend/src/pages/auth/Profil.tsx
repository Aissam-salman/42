import { useUserStore } from '../../stores/auth_store'
import { useNavigate } from 'react-router'

const Profil = () => {
  const user = useUserStore((state) => state.user)
  const navigate = useNavigate()

  if (!user) {
    navigate('/login')
    return
  }
  return (
    <>
      <h1 className="text-2xl font-bold">Profil</h1>
      <p>Nickname: {user.nickname}</p>
      <p>email: {user.email}</p>
      {user.avatarUrl &&
        <img src={user.avatarUrl} alt="avatar" className='w-14 h-14 rounded-full'/>
      }
    </>
  )
}

export default Profil
