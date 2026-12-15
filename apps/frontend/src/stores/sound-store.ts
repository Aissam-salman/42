import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface SoundState {
  muted: boolean
  toggleMuted: () => void
}

/** Sound on or off, remembered between visits. */
export const useSoundStore = create<SoundState>()(
  persist(
    (set) => ({
      muted: false,
      toggleMuted: () => set((state) => ({ muted: !state.muted })),
    }),
    { name: 'sound' }
  )
)
