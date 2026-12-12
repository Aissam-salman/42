import { useState } from 'react'
import { LocalMatch } from '@components/game/local-match'
import { UserHome } from '@/components/lobby/user-home'

const UserHomePage = () => {
  const [isLocal, setIsLocal] = useState(false)

  return isLocal ? (
    <LocalMatch onQuit={() => setIsLocal(false)} />
  ) : (
    <UserHome onPlayLocal={() => setIsLocal(true)} />
  )
}

export default UserHomePage
