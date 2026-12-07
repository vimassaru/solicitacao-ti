import { useStore } from '../store'
import type { ThemeMode } from '../types'

const OPTS: { v: ThemeMode; l: string }[] = [
  { v: 'system', l: 'Auto' },
  { v: 'light', l: 'Claro' },
  { v: 'dark', l: 'Escuro' },
]

export function ThemeToggle() {
  const mode = useStore((s) => s.themeMode)
  const set = useStore((s) => s.setThemeMode)
  return (
    <div role="group" aria-label="Tema" className="inline-flex overflow-hidden rounded-lg border border-line bg-surface text-[13px]">
      {OPTS.map((o) => (
        <button
          key={o.v}
          type="button"
          aria-pressed={mode === o.v}
          onClick={() => set(o.v)}
          className={`px-3 py-1.5 font-semibold cursor-pointer transition-colors ${
            mode === o.v ? 'bg-primary text-primary-fg' : 'text-muted hover:bg-soft'
          }`}
        >
          {o.l}
        </button>
      ))}
    </div>
  )
}
