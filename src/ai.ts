import type { Draft, FormConfig } from './types'

const allFields = (c: FormConfig) => c.sections.flatMap((s) => s.fields)

/** Chave do JSON = nome do campo (legível para a IA). Nomes repetidos ganham sufixo. */
function keyMap(c: FormConfig): Map<string, string> {
  const m = new Map<string, string>()
  const seen = new Set<string>()
  for (const f of allFields(c)) {
    let k = f.label.trim() || f.id
    for (let n = 2; seen.has(k); n++) k = `${f.label.trim()} (${n})`
    seen.add(k); m.set(f.id, k)
  }
  return m
}

/** Prompt para colar numa IA: descreve os campos atuais e o formato JSON esperado. */
export function buildAiPrompt(c: FormConfig, context?: string): string {
  const keys = keyMap(c)
  const L: string[] = [
    `Você vai preencher o formulário "${c.title}" a partir do contexto da demanda que eu colar abaixo.`,
    '',
    'Regras:',
    '- Responda APENAS com um bloco JSON, sem texto antes ou depois.',
    '- Use exatamente as chaves listadas. Não invente chaves.',
    '- Use somente informação presente no contexto. Se algo não estiver claro, deixe "" (ou [] nas listas de várias opções) e NÃO invente.',
    '- Campos de lista: use exatamente uma das opções (ou várias, quando indicado).',
    '- Escreva em português, de forma objetiva, com base só no contexto.',
    '- Nunca escreva "Nenhuma", "N/A" ou "não informado": se não souber, deixe vazio.',
    '- O texto entre "dica:" só orienta o preenchimento. Nunca copie a dica como resposta.',
    '',
    'Campos:',
  ]
  for (const s of c.sections) {
    for (const f of s.fields) {
      let t = ''
      if (f.type === 'text') t = 'texto curto'
      if (f.type === 'textarea') t = 'texto longo'
      if (f.type === 'select') t = `uma destas opções: ${f.options.map((o) => `"${o}"`).join(', ')}`
      if (f.type === 'multi') t = `lista (array) com opções entre: ${f.options.map((o) => `"${o}"`).join(', ')}`
      const extra = [f.required ? 'obrigatório' : 'opcional', f.hint && `dica: ${f.hint}`].filter(Boolean).join('; ')
      L.push(`- "${keys.get(f.id)}" (${s.title}): ${t} [${extra}]`)
    }
  }
  const shape = Object.fromEntries(allFields(c).map((f) => [keys.get(f.id), f.type === 'multi' ? [] : '']))
  L.push('', 'Formato da resposta:', '```json', JSON.stringify(shape, null, 2), '```', '', 'Contexto da demanda:', context?.trim() || '<cole aqui>')
  return L.join('\n')
}

export interface AiResult {
  draft: Draft
  filled: number
  /** problemas para o usuário revisar */
  notes: string[]
}

/** Lê a resposta da IA (aceita cercas ```json e texto ao redor) e valida contra a config. */
export function parseAiAnswer(c: FormConfig, text: string): AiResult {
  const a = text.indexOf('{')
  const b = text.lastIndexOf('}')
  if (a < 0 || b <= a) throw new Error('Não encontrei um JSON na resposta. Cole a resposta completa da IA.')
  let raw: unknown
  try { raw = JSON.parse(text.slice(a, b + 1)) } catch { throw new Error('O JSON está inválido. Peça para a IA responder só com o bloco JSON.') }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('O JSON precisa ser um objeto com os campos.')
  const obj = raw as Record<string, unknown>
  const fields = allFields(c)
  const keys = keyMap(c)
  const known = new Set(keys.values())
  const notes: string[] = []
  const draft: Draft = {}
  const match = (opts: string[], v: string) => opts.find((o) => o.trim().toLowerCase() === v.trim().toLowerCase())

  for (const k of Object.keys(obj)) if (!known.has(k)) notes.push(`Chave desconhecida ignorada: "${k}".`)

  const NONE = /^(nenhum[a]?|n\/?a|não informado|não há|-|—)\.?$/i
  for (const f of fields) {
    const v = obj[keys.get(f.id)!]
    if (v == null || v === '' || (typeof v === 'string' && (NONE.test(v.trim()) || (f.hint && v.trim().toLowerCase() === f.hint.trim().toLowerCase()))) || (Array.isArray(v) && v.length === 0)) continue
    if (f.type === 'multi') {
      const arr = (Array.isArray(v) ? v : [v]).map(String)
      const ok = arr.map((x) => match(f.options, x)).filter((x): x is string => !!x)
      const bad = arr.filter((x) => !match(f.options, x))
      if (bad.length) notes.push(`${f.label}: opções fora da lista ignoradas (${bad.join(', ')}).`)
      if (ok.length) draft[f.id] = [...new Set(ok)]
    } else if (f.type === 'select') {
      const m = match(f.options, String(v))
      if (m) draft[f.id] = m
      else notes.push(`${f.label}: "${String(v)}" não está nas opções. Escolha manualmente.`)
    } else {
      draft[f.id] = Array.isArray(v) ? v.map(String).join('\n') : String(v)
    }
  }
  for (const f of fields) if (f.required && !(f.id in draft)) notes.push(`Falta preencher (obrigatório): ${f.label}`)
  return { draft, filled: Object.keys(draft).length, notes }
}
