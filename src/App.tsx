import { useEffect, useState } from 'react'
import { ConfigView } from './components/ConfigView'
import { FormView } from './components/FormView'
import { LeafMark } from './components/LeafMark'
import { ThemeToggle } from './components/ThemeToggle'
import { applyTheme, useStore } from './store'

const route = () => (location.hash === '#configuracoes' ? 'config' : 'form')

export default function App() {
  const [view, setView] = useState(route)
  const { title, intro } = useStore((s) => s.config)
  const mode = useStore((s) => s.themeMode)

  useEffect(() => {
    const on = () => { setView(route()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  useEffect(() => applyTheme(mode), [mode])
  useEffect(() => { document.title = title || 'Solicitação ao TI' }, [title])

  const isConfig = view === 'config'
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 gap-3">
          <LeafMark className="mt-1 size-9 shrink-0" />
          <div className="min-w-0">
            <h1 className="font-display text-[28px] font-semibold leading-tight text-balance">{isConfig ? 'Configurações' : title}</h1>
            <p className="mt-1.5 max-w-[62ch] whitespace-pre-line text-muted">
              {isConfig
                ? 'Edite os campos do formulário. As mudanças ficam salvas neste navegador e valem só para esta máquina. Para levar para outra pessoa, use Exportar.'
                : intro}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          {isConfig
            ? <a className="font-semibold text-primary hover:underline" href="#">← Formulário</a>
            : <a className="font-semibold text-primary hover:underline" href="#configuracoes">Configurações</a>}
        </div>
      </header>
      {isConfig ? <ConfigView /> : <FormView />}
    </main>
  )
}
