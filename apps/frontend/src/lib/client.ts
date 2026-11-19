import { createTuyau } from '@tuyau/core/client'
import { registry } from '@api-starter-kit/backend/registry'
import { useUserStore } from '../stores/auth_store'

export const client = createTuyau({
  baseUrl: import.meta.env.VITE_API_URL || 'http://localhost:3333',
  registry,
  headers: { Accept: 'application/json' },
  hooks: {
    beforeRequest: [
      (request) => {
        // const token = localStorage.getItem('auth_token')
        const token = useUserStore.getState().token
        if (token) {
          request.headers.set('Authorization', `Bearer ${token}`)
        }
      }
    ]
  }
})
