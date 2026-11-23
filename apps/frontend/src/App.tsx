import { Link } from 'react-router'

function App() {
  return (
    <>
      <section className="hero flex flex-col items-center justify-center h-svh gap-4 background_home">
          <Link to="/game">Play</Link>
          <Link to="/ws">WebSocket mini chat</Link>
      </section>
    </>
  )
}

export default App
