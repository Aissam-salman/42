import { createTuyau } from '@tuyau/core/client'
import { registry } from '@api-starter-kit/backend/registry'
import { useUserStore } from '@stores/auth-store'

export const client = createTuyau({
  // In production the API is served on the same origin (Caddy proxies /api to the backend)
  baseUrl: import.meta.env.PROD
    ? window.location.origin
    : import.meta.env.VITE_API_URL || 'http://localhost:3333',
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
