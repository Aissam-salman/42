import Home from '@/pages/home'
import { RootErrorBoundary } from '@/error'
import AuthLayout from '@layouts/auth-layout'
import RootLayout from '@layouts/root-layout'
import Chat from '@pages/Chat'
import Game from '@pages/Game'
import Login from '@pages/auth/Login'
import Signup from '@pages/auth/Signup'
import Rules from '@pages/Rules'
import Profil from '@pages/auth/Profil'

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
