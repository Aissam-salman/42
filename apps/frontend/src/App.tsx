function App() {
  return (
    <>
      <div className="background_home min-h-screen">
        <header className="bg-dark-custom px-8 py-5 justify-between flex items-center border-b-2 border-yellow-custom">
          <div className="text-yellow-custom text-xl font-bold">LOGO</div>
          <div className="flex gap-6">
            <a href="" className="text-white hover:cursor-pointer hover:underline">
              Play
            </a>
            <a href="" className="text-white hover:cursor-pointer hover:underline">
              Rules
            </a>
          </div>
          <button
            className="inline-flex items-center gap-2 rounded-md bg-yellow-custom
            px-3 py-1.5 font-semibold text-dark-custom border shadow-inner shadow-white/10 hover:cursor-pointer
            hover:bg-dark-custom hover:text-white hover:border-yellow-custom transition"
          >
            Login
          </button>
        </header>
        <section className="hero">

        </section>
      </div>
    </>
  )
}

export default App
