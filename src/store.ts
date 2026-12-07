import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { defaultConfig } from './defaults'
import { parseConfig } from './schema'
import type { Answer, Draft, FormConfig, ThemeMode } from './types'

interface State {
  config: FormConfig
  draft: Draft
  themeMode: ThemeMode
  setConfig: (c: FormConfig) => void
  patchConfig: (fn: (c: FormConfig) => void) => void
  setAnswer: (id: string, v: Answer) => void
  setDraft: (d: Draft) => void
  clearDraft: () => void
  setThemeMode: (m: ThemeMode) => void
  resetAll: () => void
}

const safeStorage = createJSONStorage<Pick<State, 'config' | 'draft' | 'themeMode'>>(() => ({
  getItem: (k) => { try { return localStorage.getItem(k) } catch { return null } },
  setItem: (k, v) => { try { localStorage.setItem(k, v) } catch { /* sem cache disponível */ } },
  removeItem: (k) => { try { localStorage.removeItem(k) } catch { /* idem */ } },
}))

export const useStore = create<State>()(
  persist(
    (set) => ({
      config: defaultConfig(),
      draft: {},
      themeMode: 'system',
      setConfig: (config) => set({ config }),
      patchConfig: (fn) =>
        set((s) => {
          const config = structuredClone(s.config)
          fn(config)
          return { config }
        }),
      setAnswer: (id, v) => set((s) => ({ draft: { ...s.draft, [id]: v } })),
      setDraft: (draft) => set({ draft }),
      clearDraft: () => set({ draft: {} }),
      setThemeMode: (themeMode) => set({ themeMode }),
      resetAll: () => set({ config: defaultConfig(), draft: {} }),
    }),
    {
      name: 'solicitacao-ti:v2',
      storage: safeStorage,
      partialize: (s) => ({ config: s.config, draft: s.draft, themeMode: s.themeMode }),
      // valida o que veio do cache; se estiver corrompido, cai no padrão
      merge: (persisted, current) => {
        const p = persisted as Partial<State> | undefined
        let config = current.config
        try { if (p?.config) config = parseConfig(p.config) } catch { /* mantém padrão */ }
        return { ...current, config, draft: p?.draft ?? {}, themeMode: p?.themeMode ?? 'system' }
      },
    },
  ),
)

export function applyTheme(mode: ThemeMode) {
  const el = document.documentElement
  if (mode === 'system') el.removeAttribute('data-theme')
  else el.setAttribute('data-theme', mode)
}
