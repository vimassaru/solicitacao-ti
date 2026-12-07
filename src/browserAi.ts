// IA local: roda no navegador (WebGPU ou WASM) via Transformers.js. Nada sai da máquina.
// A biblioteca e o modelo só são baixados quando o usuário pede (import dinâmico + cache do navegador).

// Desligado por enquanto: o modelo de 0.5B erra o essencial (ex.: inverteu o resultado esperado).
// Religar quando houver modelo treinado/melhor.
export const LOCAL_AI_ENABLED = false

export interface ModelOption {
  id: string
  label: string
  repo: string
}

// Só o 0.5B foi validado. O 1.5B (q4, ~1,8 GB) falhou com bad_alloc ao criar a sessão.
export const MODELS: ModelOption[] = [
  { id: 'fast', label: 'Qwen2.5 0.5B (~0,8 GB, baixa só na 1ª vez)', repo: 'onnx-community/Qwen2.5-0.5B-Instruct' },
]

export const hasWebGpu = (): boolean => typeof navigator !== 'undefined' && 'gpu' in navigator

type Generator = (msgs: { role: string; content: string }[], o: Record<string, unknown>) => Promise<{ generated_text: { content: string }[] }[]>
const cache = new Map<string, Promise<Generator>>()

export interface Progress { pct: number; file: string }

async function load(m: ModelOption, onProgress: (p: Progress) => void): Promise<Generator> {
  const hit = cache.get(m.id)
  if (hit) return hit
  const p = (async () => {
    const { pipeline } = await import('@huggingface/transformers')
    const files = new Map<string, { loaded: number; total: number }>()
    // q4 (e não q4f16): q4f16 gerava só "!!!!" por erro numérico em fp16 na GPU testada.
    const gpu = hasWebGpu()
    const g = await pipeline('text-generation', m.repo, {
      dtype: gpu ? 'q4' : 'int8',
      device: gpu ? 'webgpu' : 'wasm',
      progress_callback: (e: { status: string; file?: string; loaded?: number; total?: number }) => {
        if (e.status !== 'progress' || !e.file || !e.total) return
        files.set(e.file, { loaded: e.loaded ?? 0, total: e.total })
        let l = 0, t = 0
        for (const f of files.values()) { l += f.loaded; t += f.total }
        onProgress({ pct: t ? Math.round((l / t) * 100) : 0, file: e.file })
      },
    })
    return g as unknown as Generator
  })()
  cache.set(m.id, p)
  p.catch(() => cache.delete(m.id)) // permite tentar de novo se falhar
  return p
}

export async function runLocalModel(m: ModelOption, prompt: string, onProgress: (p: Progress) => void): Promise<string> {
  const gen = await load(m, onProgress)
  const out = await gen([{ role: 'user', content: prompt }], { max_new_tokens: 800, do_sample: false })
  return out[0].generated_text.at(-1)?.content ?? ''
}
