import { createRoot } from 'react-dom/client'
import { createBrowserRouter, } from "react-router"
import {RouterProvider  } from "react-router/dom"
import './index.css'
import App from './App.tsx'
import Chat from './pages/Chat.tsx'

const router = createBrowserRouter([
  {
    path: "/",
    element: <App />
  },
  {
    path: "/ws",
    element: <Chat />
  }
])

const root = document.getElementById("root");
if (!root)
  throw new Error("#root no found un App.tsx!");

createRoot(root).render(
  <RouterProvider router={router} />,
);
