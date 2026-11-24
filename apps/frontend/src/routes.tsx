import Home from '@/pages/home'
import { RootErrorBoundary } from '@/error'
import AuthLayout from '@layouts/auth-layout'
import RootLayout from '@layouts/root-layout'
import Chat from '@/pages/chat'
import Game from '@/pages/game'
import Login from '@/pages/auth/login'
import Signup from '@/pages/auth/signup'
import Rules from '@/pages/rules'
import Profil from '@/pages/auth/profil'

export const routes = [
  {
    element: <RootLayout />,
    ErrorBoundary: RootErrorBoundary,
    children: [
      {
        path: '/',
        element: <Home />,
      },
      {
        path: '/rules',
        element: <Rules />,
      },
      {
        path: '/login',
        element: <Login />,
      },
      {
        path: '/signup',
        element: <Signup />,
      },
      {
        element: <AuthLayout />,
        children: [
          {
            path: '/game',
            element: <Game />,
          },
          {
            path: '/account',
            element: <Profil />,
          },
          {
            path: '/ws',
            element: <Chat />,
          },
        ]
      }
    ]
  },
]
