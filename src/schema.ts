import { z } from 'zod'
import { FIELD_TYPES, type FormConfig } from './types'
import { uid } from './uid'

const fieldTypes = Object.keys(FIELD_TYPES) as [keyof typeof FIELD_TYPES, ...(keyof typeof FIELD_TYPES)[]]

const FieldSchema = z.object({
  id: z.string().max(40).optional(),
  label: z.string().max(160).default('Campo'),
  type: z.enum(fieldTypes),
  required: z.boolean().default(false),
  half: z.boolean().default(false),
  hint: z.string().max(300).default(''),
  options: z.array(z.string().max(80)).max(40).default([]),
  example: z.string().max(1500).default(''),
})

const SectionSchema = z.object({
  id: z.string().max(40).optional(),
  title: z.string().max(120).default('Seção'),
  fields: z.array(FieldSchema).max(60).default([]),
})

const ConfigSchema = z.object({
  title: z.string().max(120).default('Solicitação'),
  intro: z.string().max(600).default(''),
  summaryTitle: z.string().max(80).default('SOLICITAÇÃO'),
  sections: z.array(SectionSchema).min(1, 'O arquivo não tem nenhuma seção.').max(30),
  internal: z.array(z.string().max(200)).max(20).default([]),
})

/** Aceita {config: ...} (arquivo exportado) ou a config direta. Lança Error com mensagem em pt-BR. */
export function parseConfig(raw: unknown): FormConfig {
  const candidate =
    raw && typeof raw === 'object' && 'config' in raw ? (raw as { config: unknown }).config : raw
  const r = ConfigSchema.safeParse(candidate)
  if (!r.success) {
    const first = r.error.issues[0]
    const where = first?.path.length ? ` (em ${first.path.join('.')})` : ''
    throw new Error(`${first?.message ?? 'formato inválido'}${where}`)
  }
  const seen = new Set<string>()
  const fresh = (id?: string) => {
    let v = id || uid()
    while (seen.has(v)) v = uid()
    seen.add(v)
    return v
  }
  return {
    ...r.data,
    sections: r.data.sections.map((s) => ({
      ...s,
      id: fresh(s.id),
      fields: s.fields.map((f) => ({
        ...f,
        id: fresh(f.id),
        options: f.options.map((o) => o.trim()).filter(Boolean),
      })),
    })),
    internal: r.data.internal.map((x) => x.trim()).filter(Boolean),
  }
}
