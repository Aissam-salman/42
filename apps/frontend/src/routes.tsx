import Home from '@/pages/home'
import { RootErrorBoundary } from '@/error'
import AuthLayout from '@layouts/auth-layout'
import RootLayout from '@layouts/root-layout'
import AccountLayout from '@layouts/account-layout'
import Game from '@/pages/game'
import OnlineGame from '@/pages/online-game'
import Login from '@/pages/auth/login'
import Signup from '@/pages/auth/signup'
import Rules from '@/pages/rules'
import Profil from '@/pages/auth/profil/profil'
import Cgu from '@/pages/cgu'
import Privacy from '@/pages/privacy'
import Contact from '@/pages/contact'
import Security from '@/pages/auth/profil/security'
import Friends from '@/pages/friends'
import Score from '@/pages/score'
import UserHomePage from '@/pages/user-home'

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
        path: '/cgu',
        element: <Cgu />,
      },
      {
        path: '/privacy',
        element: <Privacy />,
      },
      {
        path: '/contact',
        element: <Contact />,
      },
      {
        element: <AuthLayout />,
        children: [
          {
            path: '/user-home',
            element: <UserHomePage />,
          },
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
            element: <AccountLayout />,
            children: [
              { index: true, element: <Profil /> },
              { path: 'security', element: <Security /> },
            ],
          },
          {
            path: '/friends',
            element: <Friends />,
          },
          {
            path: '/score',
            element: <Score />,
          },
        ],
      },
    ],
  },
]
