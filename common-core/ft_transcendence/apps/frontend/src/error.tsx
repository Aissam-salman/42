import { isRouteErrorResponse, Link, useRouteError } from 'react-router'

export function RootErrorBoundary() {
  const error = useRouteError()
  if (isRouteErrorResponse(error)) {
    return (
      <div className="background_home flex flex-1 flex-col gap-2 items-center min-h-dvh p-3 xl:p-10 2xl:p-32 sm:flex-row sm:justify-center">
        <h1>
          {error.status} -{'>'} {error.statusText}
        </h1>
        <p>{error.data}</p>
        <Link to={'/'} className="underline text-blue-500">
          Home
        </Link>
      </div>
    )
  } else if (error instanceof Error) {
    return (
      <div className="background_home flex flex-1 flex-col gap-2 items-center min-h-dvh p-3 xl:p-10 2xl:p-32 sm:flex-row sm:justify-center">
        <h1>Error</h1>
        <p>{error.message}</p>
        <p>The stack trace is:</p>
        <pre>{error.stack}</pre>
      </div>
    )
  } else {
    return <h1>Unknown Error</h1>
  }
}
