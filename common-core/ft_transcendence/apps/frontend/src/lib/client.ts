import { createTuyau } from '@tuyau/core/client'
import { registry } from '@api-starter-kit/backend/registry'
import { useUserStore } from '@stores/auth-store'

// In production the backend is served on the same origin (Caddy proxies /api and /uploads to it)
export const API_URL: string = import.meta.env.PROD
  ? window.location.origin
  : import.meta.env.VITE_API_URL || 'http://localhost:3333'

/** Full URL of a file served by the backend, such as an avatar path (`/uploads/...`). */
export function assetUrl(path: string): string {
  return new URL(path, API_URL).href
}

export const client = createTuyau({
  baseUrl: API_URL,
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
