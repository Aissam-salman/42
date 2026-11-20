import App from './App.tsx'
import { RootErrorBoundary } from './error.tsx'
import AuthLayout from './layouts/AuthLayout.tsx'
import RootLayout from './layouts/RootLayout.tsx'
import Chat from './pages/Chat.tsx'
import Game from './pages/Game.tsx'
import Login from './pages/auth/Login.tsx'
import Signup from './pages/auth/Signup.tsx'
import Rules from './pages/Rules.tsx'
import Profil from './pages/auth/Profil.tsx'

export const routes = [
  {
    element: <RootLayout />,
    ErrorBoundary: RootErrorBoundary,
    children: [
      {
        path: '/',
        element: <App />,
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
