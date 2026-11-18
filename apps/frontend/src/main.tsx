import { createRoot } from 'react-dom/client'
import { createBrowserRouter, isRouteErrorResponse, useRouteError, } from "react-router"
import {RouterProvider  } from "react-router/dom"
import './index.css'
import App from './App.tsx'
import Chat from './pages/Chat.tsx'

const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    ErrorBoundary: RootErrorBoundary,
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

export function RootErrorBoundary() {
  const error = useRouteError();
  if (isRouteErrorResponse(error)) {
    return (
      <>
        <h1>
          {error.status} -{'>'} {error.statusText}
        </h1>
        <p>{error.data}</p>
      </>
    );
  } else if (error instanceof Error) {
    return (
      <div>
        <h1>Error</h1>
        <p>{error.message}</p>
        <p>The stack trace is:</p>
        <pre>{error.stack}</pre>
      </div>
    );
  } else {
    return <h1>Unknown Error</h1>;
  }
}
