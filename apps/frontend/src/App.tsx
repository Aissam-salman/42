import { Button } from './components/ui/Button'
import { Link } from 'react-router'

function App() {
  return (
    <>
      <section className="hero flex flex-col items-center justify-center h-svh gap-4 background_home">
        <Button size={'xxl'} className=''>
          <Link to="/game">Play</Link>
        </Button>
        <Button>
          <Link to="/ws">WebSocket mini chat</Link>
        </Button>
      </section>
    </>
  )
}

export default App
