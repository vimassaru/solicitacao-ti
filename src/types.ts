export const FIELD_TYPES = {
  text: 'Texto curto',
  textarea: 'Texto longo',
  select: 'Lista (uma opção)',
  multi: 'Lista (várias opções)',
} as const

export type FieldType = keyof typeof FIELD_TYPES

export interface Field {
  id: string
  label: string
  type: FieldType
  required: boolean
  half: boolean
  hint: string
  options: string[]
  example: string
}

export interface Section {
  id: string
  title: string
  fields: Field[]
}

export interface FormConfig {
  title: string
  intro: string
  summaryTitle: string
  sections: Section[]
  internal: string[]
}

export type Answer = string | string[]
export type Draft = Record<string, Answer>
export type ThemeMode = 'system' | 'light' | 'dark'
