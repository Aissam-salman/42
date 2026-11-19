import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import './index.css'
import { routes } from './routes'

const router = createBrowserRouter(routes)
const root = document.getElementById('root')
if (!root) throw new Error('#root no found un App.tsx!')

createRoot(root).render(<RouterProvider router={router} />)
