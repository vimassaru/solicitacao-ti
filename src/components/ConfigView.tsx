import { useState } from 'react'
import { defaultConfig } from '../defaults'
import { parseConfig } from '../schema'
import { useStore } from '../store'
import { FIELD_TYPES, type Field, type FieldType, type Section } from '../types'
import { btnCls, btnGhostCls, btnSmCls, cardCls, eyebrowCls, hintCls, inputCls, labelCls } from '../ui'
import { uid } from '../uid'
import { ConfirmButton } from './ConfirmButton'

function move<T>(arr: T[], i: number, d: number) {
  const j = i + d
  if (j < 0 || j >= arr.length) return
  ;[arr[i], arr[j]] = [arr[j], arr[i]]
}
const newField = (): Field => ({ id: uid(), label: 'Novo campo', type: 'text', required: false, half: false, hint: '', options: [], example: '' })
const lines = (v: string) => v.split('\n').map((x) => x.trim()).filter(Boolean)
const small = `${btnGhostCls} ${btnSmCls}`

function FieldEditor({ sec, f, fi }: { sec: Section; f: Field; fi: number }) {
  const patch = useStore((s) => s.patchConfig)
  const edit = (fn: (x: Field) => void) =>
    patch((c) => { const t = c.sections.find((s) => s.id === sec.id)?.fields.find((x) => x.id === f.id); if (t) fn(t) })
  const reorder = (d: number) => patch((c) => { const t = c.sections.find((s) => s.id === sec.id); if (t) move(t.fields, fi, d) })
  const idp = `fe-${f.id}`
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line bg-bg p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[2fr_1fr]">
        <div>
          <label htmlFor={`${idp}-l`} className={labelCls}>Nome do campo</label>
          <input id={`${idp}-l`} className={inputCls} value={f.label} onChange={(e) => edit((x) => { x.label = e.target.value })} />
        </div>
        <div>
          <label htmlFor={`${idp}-t`} className={labelCls}>Tipo</label>
          <select id={`${idp}-t`} className={inputCls} value={f.type} onChange={(e) => edit((x) => { x.type = e.target.value as FieldType })}>
            {Object.entries(FIELD_TYPES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </div>
      </div>
      {(f.type === 'select' || f.type === 'multi') && (
        <div>
          <label htmlFor={`${idp}-o`} className={labelCls}>Opções (uma por linha)</label>
          <textarea id={`${idp}-o`} className={`${inputCls} min-h-20`} defaultValue={f.options.join('\n')}
            onChange={(e) => edit((x) => { x.options = lines(e.target.value) })} />
        </div>
      )}
      <div className="flex flex-wrap gap-5 text-sm font-medium">
        <label className="inline-flex items-center gap-2"><input type="checkbox" className="accent-[var(--primary)]" checked={f.required} onChange={(e) => edit((x) => { x.required = e.target.checked })} />Obrigatório</label>
        <label className="inline-flex items-center gap-2"><input type="checkbox" className="accent-[var(--primary)]" checked={f.half} onChange={(e) => edit((x) => { x.half = e.target.checked })} />Metade da largura</label>
      </div>
      <div>
        <label htmlFor={`${idp}-h`} className={labelCls}>Texto de ajuda (opcional)</label>
        <input id={`${idp}-h`} className={inputCls} value={f.hint} onChange={(e) => edit((x) => { x.hint = e.target.value })} />
      </div>
      <div>
        <label htmlFor={`${idp}-e`} className={labelCls}>Exemplo<span className={hintCls}>Usado em Preencher exemplo. Em listas de várias opções, separe as escolhas por linha.</span></label>
        <input id={`${idp}-e`} className={inputCls} value={f.example} onChange={(e) => edit((x) => { x.example = e.target.value })} />
      </div>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" className={small} aria-label="Subir campo" onClick={() => reorder(-1)}>↑</button>
        <button type="button" className={small} aria-label="Descer campo" onClick={() => reorder(1)}>↓</button>
        <ConfirmButton label="Remover campo" onConfirm={() => patch((c) => { const t = c.sections.find((s) => s.id === sec.id); if (t) t.fields.splice(fi, 1) })} />
      </div>
    </div>
  )
}

function ImportExport() {
  const config = useStore((s) => s.config)
  const setConfig = useStore((s) => s.setConfig)
  const [text, setText] = useState('')
  const [msg, setMsg] = useState('')
  const exported = () => JSON.stringify({ formato: 'solicitacao-ti', versao: 1, exportadoEm: new Date().toISOString(), config }, null, 2)

  const apply = (raw: string) => {
    try {
      const c = parseConfig(JSON.parse(raw))
      setConfig(c)
      setMsg(`Importado: ${c.sections.length} seções e ${c.sections.reduce((a, s) => a + s.fields.length, 0)} campos.`)
    } catch (e) {
      setMsg(`Não foi possível importar: ${e instanceof SyntaxError ? 'o texto não é um JSON válido.' : (e as Error).message}`)
    }
  }
  const download = () => {
    try {
      const url = URL.createObjectURL(new Blob([exported()], { type: 'application/json' }))
      const a = Object.assign(document.createElement('a'), { href: url, download: 'solicitacao-ti-campos.json' })
      document.body.appendChild(a); a.click(); a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      setMsg('Arquivo gerado.')
    } catch { setMsg('Download indisponível aqui. Use Copiar JSON.') }
  }
  const copy = async () => {
    try { await navigator.clipboard.writeText(exported()); setMsg('JSON copiado.') }
    catch { setText(exported()); setMsg('Não consegui copiar. O JSON foi colocado na caixa abaixo.') }
  }
  return (
    <div className={cardCls}>
      <h2 className={eyebrowCls}>Importar e exportar</h2>
      <p className="text-[13px] text-muted">Exporte para mandar seus campos a outra pessoa. Quem receber importa o arquivo e edita do jeito dela, sem afetar a sua versão.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btnCls} onClick={download}>Baixar arquivo .json</button>
        <button type="button" className={btnGhostCls} onClick={copy}>Copiar JSON</button>
      </div>
      <div>
        <label htmlFor="imp-file" className={labelCls}>Importar arquivo</label>
        <input id="imp-file" type="file" accept=".json,application/json" className="text-sm"
          onChange={async (e) => { const f = e.target.files?.[0]; if (f) apply(await f.text()); e.target.value = '' }} />
      </div>
      <div>
        <label htmlFor="imp-text" className={labelCls}>Ou cole o JSON aqui<span className={hintCls}>A importação substitui os campos atuais deste navegador.</span></label>
        <textarea id="imp-text" className={`${inputCls} min-h-32 font-mono text-[12.5px]`} value={text} onChange={(e) => setText(e.target.value)} />
        <div className="mt-2"><button type="button" className={btnGhostCls} onClick={() => apply(text)} disabled={!text.trim()}>Importar texto</button></div>
      </div>
      <p role="status" className="min-h-5 text-[13px] text-muted">{msg}</p>
    </div>
  )
}

export function ConfigView() {
  const config = useStore((s) => s.config)
  const patch = useStore((s) => s.patchConfig)
  const setConfig = useStore((s) => s.setConfig)
  const resetAll = useStore((s) => s.resetAll)
  return (
    <div className="flex flex-col gap-5">
      <div className={cardCls}>
        <h2 className={eyebrowCls}>Geral</h2>
        <div><label htmlFor="g-t" className={labelCls}>Título da página</label><input id="g-t" className={inputCls} value={config.title} onChange={(e) => patch((c) => { c.title = e.target.value })} /></div>
        <div><label htmlFor="g-i" className={labelCls}>Texto de apresentação</label><textarea id="g-i" className={`${inputCls} min-h-20`} value={config.intro} onChange={(e) => patch((c) => { c.intro = e.target.value })} /></div>
        <div><label htmlFor="g-s" className={labelCls}>Título do resumo copiado<span className={hintCls}>Primeira linha do texto gerado em Ver resumo.</span></label><input id="g-s" className={inputCls} value={config.summaryTitle} onChange={(e) => patch((c) => { c.summaryTitle = e.target.value })} /></div>
      </div>

      {config.sections.map((s, si) => (
        <div key={s.id} className={cardCls}>
          <div className="flex flex-wrap items-center gap-2">
            <input aria-label="Nome da seção" className={`${inputCls} flex-1 basis-56 font-semibold`} value={s.title}
              onChange={(e) => patch((c) => { c.sections[si].title = e.target.value })} />
            <button type="button" className={small} aria-label="Subir seção" onClick={() => patch((c) => move(c.sections, si, -1))}>↑</button>
            <button type="button" className={small} aria-label="Descer seção" onClick={() => patch((c) => move(c.sections, si, 1))}>↓</button>
            <ConfirmButton label="Remover seção" onConfirm={() => patch((c) => { c.sections.splice(si, 1) })} />
          </div>
          {s.fields.map((f, fi) => <FieldEditor key={f.id} sec={s} f={f} fi={fi} />)}
          <div><button type="button" className={small} onClick={() => patch((c) => { c.sections[si].fields.push(newField()) })}>+ Adicionar campo</button></div>
        </div>
      ))}
      <div><button type="button" className={btnGhostCls} onClick={() => patch((c) => { c.sections.push({ id: uid(), title: 'Nova seção', fields: [newField()] }) })}>+ Adicionar seção</button></div>

      <div className={cardCls}>
        <h2 className={eyebrowCls}>Uso interno do TI</h2>
        <div>
          <label htmlFor="g-int" className={labelCls}>Itens (um por linha)<span className={hintCls}>Aparece no fim do formulário como lembrete. Deixe vazio para esconder.</span></label>
          <textarea id="g-int" className={`${inputCls} min-h-24`} defaultValue={config.internal.join('\n')} onChange={(e) => patch((c) => { c.internal = lines(e.target.value) })} />
        </div>
      </div>

      <ImportExport />

      <div className={cardCls}>
        <h2 className={eyebrowCls}>Restaurar padrão</h2>
        <p className="text-[13px] text-muted">Volta aos campos originais e apaga o que foi preenchido neste navegador.</p>
        <div className="flex gap-2">
          <ConfirmButton label="Restaurar padrão" onConfirm={() => { setConfig(defaultConfig()); resetAll() }} />
        </div>
      </div>
    </div>
  )
}
