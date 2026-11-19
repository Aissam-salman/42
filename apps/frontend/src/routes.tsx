import App from './App.tsx'
import { RootErrorBoundary } from './error.tsx'
import Chat from './pages/Chat.tsx'
import Login from './pages/auth/Login.tsx'
import Signup from './pages/auth/Signup.tsx'

export const routes = [
  {
    path: '/',
    element: <App />,
    ErrorBoundary: RootErrorBoundary,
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
    path: '/game',
    element: <div>Game</div>,
  },
  {
    path: '/rules',
    element: <div>Rules</div>,
  },
  {
    path: '/account',
    element: <div>compte</div>,
  },
  {
    path: '/ws',
    element: <Chat />,
  },
]
