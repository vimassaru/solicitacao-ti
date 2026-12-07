import { useState } from 'react'
import { buildAiPrompt, parseAiAnswer } from '../ai'
import { MODELS, runLocalModel } from '../browserAi'
import { useStore } from '../store'
import type { Draft, Field, FormConfig } from '../types'
import { btnCls, btnGhostCls, btnSmCls, cardCls, eyebrowCls, hintCls, inputCls, labelCls } from '../ui'

function buildSummary(c: FormConfig, d: Draft): string {
  const lines = [c.summaryTitle]
  for (const s of c.sections) {
    const part: string[] = []
    for (const f of s.fields) {
      const raw = d[f.id]
      const v = (Array.isArray(raw) ? raw.join(', ') : raw ?? '').trim()
      if (!v) continue
      part.push(f.type === 'textarea' ? `${f.label}:\n${v}` : `${f.label}: ${v}`)
    }
    if (part.length) lines.push('', `— ${s.title} —`, ...part)
  }
  return lines.join('\n')
}

const isEmpty = (v: Draft[string] | undefined) => (Array.isArray(v) ? v.length === 0 : !v || !v.trim())

function FieldInput({ f, bad }: { f: Field; bad: boolean }) {
  const value = useStore((s) => s.draft[f.id])
  const setAnswer = useStore((s) => s.setAnswer)
  const id = `in-${f.id}`
  const badCls = bad ? 'border-warn!' : ''
  const head = (
    <>
      {f.label}
      {f.required && <span className="text-accent"> *</span>}
      {f.hint && <span className={hintCls}>{f.hint}</span>}
    </>
  )
  if (f.type === 'multi') {
    const sel = Array.isArray(value) ? value : []
    return (
      <div role="group" aria-labelledby={`${id}-l`}>
        <span id={`${id}-l`} className={labelCls}>{head}</span>
        <div className="flex flex-wrap gap-2">
          {f.options.map((o) => {
            const on = sel.includes(o)
            return (
              <label key={o} className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium transition-colors ${on ? 'border-primary bg-soft text-primary' : 'border-line bg-bg'} ${badCls}`}>
                <input type="checkbox" className="accent-[var(--primary)]" checked={on} onChange={() => setAnswer(f.id, on ? sel.filter((x) => x !== o) : [...sel, o])} />
                {o}
              </label>
            )
          })}
        </div>
      </div>
    )
  }
  const v = typeof value === 'string' ? value : ''
  return (
    <div>
      <label htmlFor={id} className={labelCls}>{head}</label>
      {f.type === 'text' && <input id={id} type="text" className={`${inputCls} ${badCls}`} value={v} onChange={(e) => setAnswer(f.id, e.target.value)} />}
      {f.type === 'textarea' && <textarea id={id} className={`${inputCls} min-h-24 resize-y ${badCls}`} value={v} onChange={(e) => setAnswer(f.id, e.target.value)} />}
      {f.type === 'select' && (
        <select id={id} className={`${inputCls} ${badCls}`} value={v} onChange={(e) => setAnswer(f.id, e.target.value)}>
          <option value="">Selecione</option>
          {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      )}
    </div>
  )
}

export function FormView() {
  const config = useStore((s) => s.config)
  const draft = useStore((s) => s.draft)
  const setDraft = useStore((s) => s.setDraft)
  const clearDraft = useStore((s) => s.clearDraft)
  const [missing, setMissing] = useState<string[]>([])
  const [summary, setSummary] = useState<string | null>(null)
  const [copyMsg, setCopyMsg] = useState('')
  const [aiText, setAiText] = useState('')
  const [aiMsg, setAiMsg] = useState<{ ok: boolean; lines: string[] } | null>(null)

  const [ctx, setCtx] = useState('')
  const [modelId, setModelId] = useState(MODELS[0].id)
  const [busy, setBusy] = useState<string | null>(null)

  const runLocal = async () => {
    const m = MODELS.find((x) => x.id === modelId)!
    setBusy('Preparando o modelo...'); setAiMsg(null)
    try {
      const text = await runLocalModel(m, buildAiPrompt(config, ctx), (p) =>
        setBusy(`Baixando o modelo: ${p.pct}% (só na primeira vez)`))
      setBusy('Lendo o contexto e preenchendo...')
      const r = parseAiAnswer(config, text)
      setDraft({ ...draft, ...r.draft }); setSummary(null); setMissing([])
      setAiMsg({ ok: true, lines: [`${r.filled} campo(s) preenchido(s). Revise tudo antes de gerar o resumo.`, ...r.notes] })
    } catch (e) {
      setAiMsg({ ok: false, lines: [`Não consegui rodar a IA neste navegador (${(e as Error).message}). Use a opção de copiar e colar abaixo.`] })
    } finally { setBusy(null) }
  }

  const copyPrompt = async () => {
    try { await navigator.clipboard.writeText(buildAiPrompt(config)); setAiMsg({ ok: true, lines: ['Instruções copiadas. Cole na IA, junto com o contexto da demanda.'] }) }
    catch { setAiMsg({ ok: false, lines: ['Não consegui copiar automaticamente.'] }) }
  }
  const applyAi = () => {
    try {
      const r = parseAiAnswer(config, aiText)
      setDraft({ ...draft, ...r.draft }); setSummary(null); setMissing([])
      setAiMsg({ ok: true, lines: [`${r.filled} campo(s) preenchido(s). Revise antes de gerar o resumo.`, ...r.notes] })
    } catch (e) { setAiMsg({ ok: false, lines: [(e as Error).message] }) }
  }

  const fillExample = () => {
    const d: Draft = {}
    for (const s of config.sections) for (const f of s.fields) {
      if (!f.example) continue
      d[f.id] = f.type === 'multi' ? f.example.split('\n').map((x) => x.trim()).filter(Boolean) : f.example
    }
    setDraft(d); setSummary(null); setMissing([])
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const bad = config.sections.flatMap((s) => s.fields).filter((f) => f.required && isEmpty(draft[f.id]))
    setMissing(bad.map((f) => f.id))
    if (bad.length) { setSummary(null); return }
    setSummary(buildSummary(config, draft)); setCopyMsg('')
  }

  const copy = async () => {
    try { await navigator.clipboard.writeText(summary ?? ''); setCopyMsg('Copiado.') }
    catch { setCopyMsg('Não consegui copiar. Selecione o texto e use Ctrl+C.') }
  }

  const missingLabels = config.sections.flatMap((s) => s.fields).filter((f) => missing.includes(f.id)).map((f) => f.label)

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={`${btnGhostCls} ${btnSmCls}`} onClick={fillExample}>Preencher exemplo</button>
        <button type="button" className={`${btnGhostCls} ${btnSmCls}`} onClick={() => { clearDraft(); setSummary(null); setMissing([]) }}>Limpar formulário</button>
      </div>
      <details className={cardCls}>
        <summary className="cursor-pointer font-semibold">Preencher com IA</summary>
        <div className="mt-3 flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            <label htmlFor="ai-ctx" className={labelCls}>Contexto da demanda<span className={hintCls}>Cole o e-mail, a conversa ou suas anotações. A IA roda no seu navegador e nada sai do seu computador.</span></label>
            <textarea id="ai-ctx" className={`${inputCls} min-h-28 resize-y`} value={ctx} onChange={(e) => setCtx(e.target.value)} />
            {MODELS.length > 1 && (
              <select aria-label="Modelo de IA" className={inputCls} value={modelId} onChange={(e) => setModelId(e.target.value)} disabled={!!busy}>
                {MODELS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
              </select>
            )}
            <p className="text-[13px] text-warn">Experimental: o modelo local é pequeno e erra. Confira todos os campos. Para melhor qualidade, use a IA de sua preferência pelo copiar e colar abaixo.</p>
            <div className="flex items-center gap-3">
              <button type="button" className={btnCls} onClick={runLocal} disabled={!!busy || !ctx.trim()}>Preencher com IA no navegador (experimental)</button>
              {busy && <span role="status" className="text-[13px] text-muted">{busy}</span>}
            </div>
          </div>
          <p className="text-[13px] text-muted">Ou, com outra IA: 1) Copie as instruções e cole na sua IA com o contexto da demanda. 2) Cole aqui a resposta (JSON) e aplique. Depois revise os campos.</p>
          <div><button type="button" className={`${btnGhostCls} ${btnSmCls}`} onClick={copyPrompt}>Copiar instruções para IA</button></div>
          <textarea aria-label="Resposta da IA" className={`${inputCls} min-h-28 resize-y font-mono text-[13px]`} placeholder="Cole aqui a resposta da IA" value={aiText} onChange={(e) => setAiText(e.target.value)} />
          <div><button type="button" className={`${btnGhostCls} ${btnSmCls}`} onClick={applyAi} disabled={!aiText.trim()}>Aplicar resposta da IA</button></div>
          {aiMsg && (
            <ul role="status" className={`list-disc pl-5 text-[13px] ${aiMsg.ok ? 'text-muted' : 'text-warn'}`}>
              {aiMsg.lines.map((l, i) => <li key={i}>{l}</li>)}
            </ul>
          )}
        </div>
      </details>
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        {config.sections.filter((s) => s.fields.length).map((s) => (
          <section key={s.id} className={cardCls}>
            <h2 className={eyebrowCls}>{s.title}</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {s.fields.map((f) => (
                <div key={f.id} className={`min-w-0 ${f.half ? '' : 'sm:col-span-2'}`}>
                  <FieldInput f={f} bad={missing.includes(f.id)} />
                </div>
              ))}
            </div>
          </section>
        ))}
        {config.internal.length > 0 && (
          <section className={`${cardCls} border-dashed`}>
            <h2 className={eyebrowCls}>Uso interno do TI (não aparece para quem solicita)</h2>
            <ul className="list-disc pl-5 text-muted">{config.internal.map((t, i) => <li key={i}>{t}</li>)}</ul>
          </section>
        )}
        <div className="flex flex-col gap-2">
          <div><button type="submit" className={btnCls}>Ver resumo do pedido</button></div>
          <p role="status" className="min-h-5 text-[13px] text-warn">{missingLabels.length ? `Faltam campos obrigatórios: ${missingLabels.join(', ')}.` : ''}</p>
        </div>
      </form>
      {summary !== null && (
        <section className={cardCls}>
          <h2 className={eyebrowCls}>Resumo para enviar</h2>
          <pre className="m-0 whitespace-pre-wrap break-words rounded-lg border border-line bg-bg p-4 font-mono text-[13px] leading-relaxed">{summary}</pre>
          <div className="flex items-center gap-3">
            <button type="button" className={btnGhostCls} onClick={copy}>Copiar resumo</button>
            <span role="status" className="text-[13px] text-muted">{copyMsg}</span>
          </div>
        </section>
      )}
    </div>
  )
}
