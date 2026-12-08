

import ImmersiveScrollExperience from './components/ImmersiveScrollExperience'

function App() {
  return (
    <main className="min-h-screen overflow-x-clip bg-[#0a0a0a] text-[#f3f0e9]">
      <div className="mx-auto max-w-[1600px] px-6 md:px-12 xl:px-20">
        <header className="flex h-24 items-center justify-between border-b border-white/10">
          <a
            href="#"
            className="text-xl font-black tracking-[-0.08em]"
          >
            FORM<span className="text-[#d5a071]">/</span>01
          </a>

          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-10 text-xs font-semibold uppercase tracking-[0.2em] text-white/60 md:flex"
          >
            <a
              href="#experience"
              className="transition hover:text-white"
            >
              Experience
            </a>
            <a
              href="#specifications"
              className="transition hover:text-white"
            >
              Specifications
            </a>
          </nav>

          <a
            href="#experience"
            className="rounded-full border border-white/30 px-5 py-3 text-[10px] font-bold uppercase tracking-[0.16em] transition hover:bg-white hover:text-black"
          >
            Discover FORM/01
          </a>
        </header>

        <ImmersiveScrollExperience />


        <footer className="flex flex-wrap justify-between gap-4 border-t border-white/10 py-8 text-[10px] uppercase tracking-[0.18em] text-white/35">
          <span>
            Build By DevHon
          </span>
          <span>
            Designed to Be Heard.
          </span>
        </footer>
      </div>
    </main>
  )
}

export default App
