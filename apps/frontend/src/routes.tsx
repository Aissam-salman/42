import Home from '@/pages/home'
import { RootErrorBoundary } from '@/error'
import AuthLayout from '@layouts/auth-layout'
import RootLayout from '@layouts/root-layout'
import Chat from '@/pages/chat'
import Game from '@/pages/game'
import OnlineGame from '@/pages/online-game'
import Login from '@/pages/auth/login'
import Signup from '@/pages/auth/signup'
import Rules from '@/pages/rules'
import Profil from '@/pages/auth/profil/profil'
import Language from '@/pages/language'
import Cgu from '@/pages/cgu'
import Contact from '@/pages/contact'
import Security from '@/pages/auth/profil/security'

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
        path: '/language',
        element: <Language />,
      },
      {
        path: '/cgu',
        element: <Cgu />,
      },
      {
        path: '/contact',
        element: <Contact />,
      },
      {
        element: <AuthLayout />,
        children: [
          {
            path: '/game',
            element: <Game />,
          },
          {
            path: '/game/:id',
            element: <OnlineGame />,
          },
          {
            path: '/account',
            children: [
              { index: true, element: <Profil /> },
              { path: 'security', element: <Security /> },
            ],
          },
          {
            path: '/ws',
            element: <Chat />,
          },
        ],
      },
    ],
  },
]
