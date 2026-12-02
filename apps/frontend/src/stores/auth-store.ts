import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Data } from '@api-starter-kit/backend/data'

// state connection: connected, stanby-2fa-validation, disconnected
// tokenAuth store to localStorage auth_token key
type StatusType = 'connected' | 'standby' | 'disconnected' | 'loading'

interface UserState {
  status: StatusType
  token: string | null
  user: Data.User | null
  setUser: (user: Data.User) => void
  setToken: (token: string) => void
  setStatus: (status: StatusType) => void
  logout: () => void
  login: (user: Data.User, token: string) => void
}

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      status: 'loading',
      token: null,
      user: null,
      setUser: (user) => set({ user }),
      setToken: (token) => set({ token }),
      setStatus: (status) => set({ status }),
      logout: () => set({ user: null, token: null, status: 'disconnected' }),
      login: (user, token) => set({ user: user, token: token, status: 'connected' }),
    }),
    {
      name: 'auth_token',
      partialize: (state) => ({ token: state.token }),
    }
  )
)
