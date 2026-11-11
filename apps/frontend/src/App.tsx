import { api } from './lib/api'

function App() {
  console.log("DEBUG", api);
  return (
    <>
      <section className="bg-olive-400 h-screen">
        <h1>Welcome to transcendance, this is the homepage</h1>
        <p> Yes Ci/CD it's crazy!!!</p>
      </section>
    </>
  )
}

export default App
