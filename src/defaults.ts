import type { Field, FieldType, FormConfig } from './types'
import { uid } from './uid'

type Opts = Partial<Pick<Field, 'required' | 'half' | 'hint' | 'options' | 'example'>>
const f = (label: string, type: FieldType, o: Opts = {}): Field => ({
  id: uid(),
  label,
  type,
  required: false,
  half: false,
  hint: '',
  options: [],
  example: '',
  ...o,
})

export function defaultConfig(): FormConfig {
  return {
    title: 'Solicitação ao time de TI',
    intro:
      'Um único lugar para pedir automação, integração, ajuste, relatório ou correção. Quanto mais completo o pedido, menos perguntas de volta.',
    summaryTitle: 'SOLICITAÇÃO AO TI',
    sections: [
      {
        id: uid(),
        title: 'Quem está pedindo',
        fields: [
          f('Seu nome', 'text', { required: true, half: true, example: 'Mariana Souza' }),
          f('Área / time', 'text', { required: true, half: true, example: 'Jurídico' }),
        ],
      },
      {
        id: uid(),
        title: 'O pedido',
        fields: [
          f('Título', 'text', {
            required: true,
            hint: 'Resuma em uma linha.',
            example: 'Automação de contratos entre NetSuite, Zeev e Autentique',
          }),
          f('Tipo de solicitação', 'select', {
            required: true,
            half: true,
            options: ['Automação', 'Integração entre sistemas', 'Ajuste em sistema existente', 'Relatório ou dado', 'Bug', 'Acesso ou permissão', 'Outro'],
            example: 'Automação',
          }),
          f('Prioridade', 'select', { required: true, half: true, options: ['Urgente', 'Alta', 'Normal', 'Baixa'], example: 'Alta' }),
          f('Sistemas envolvidos', 'multi', {
            options: ['NetSuite', 'Zeev', 'Autentique', 'SuperApp', 'WMS', 'Asana', 'Movidesk', 'Outro'],
            example: 'NetSuite\nZeev\nAutentique',
          }),
          f('Descrição técnica', 'textarea', {
            required: true,
            hint: 'Conte com suas palavras o que você precisa, incluindo gatilho, regras e exceções que você já conhece.',
            example:
              'Queremos uma automação entre NetSuite, Zeev e Autentique. Quando o contrato for aprovado no Zeev, o documento deve ser gerado e enviado para assinatura no Autentique. Quando todos assinarem, o status do contrato no NetSuite deve ser atualizado e o PDF assinado anexado ao registro.',
          }),
          f('Qual problema isso resolve hoje?', 'textarea', {
            required: true,
            hint: 'O que acontece hoje (manual, demorado, com erro).',
            example:
              'Hoje o jurídico baixa o contrato do Zeev, sobe manualmente no Autentique e depois atualiza o NetSuite à mão. Leva em média 2 dias e já houve contrato assinado que ficou como pendente no NetSuite.',
          }),
          f('Resultado esperado', 'textarea', {
            required: true,
            hint: 'O que deve passar a acontecer quando estiver pronto.',
            example: 'O contrato aprovado segue sozinho até a assinatura e o NetSuite reflete o status real sem digitação.',
          }),
          f('Como saberemos que está certo?', 'textarea', {
            hint: 'Critério de aceite.',
            example: 'Contrato assinado aparece como Assinado no NetSuite em até 5 minutos, com o PDF anexado. Se a assinatura falhar, o jurídico recebe um aviso.',
          }),
          f('Exemplo real', 'textarea', {
            hint: 'Número de registro, contrato, pedido ou tela.',
            example: 'Contrato CT-2026-0417 (fornecedor Alfa Equipamentos), aprovado no Zeev em 12/11.',
          }),
        ],
      },
      {
        id: uid(),
        title: 'Contexto',
        fields: [
          f('Quem ou o que é afetado', 'text', { half: true, example: 'Jurídico, Financeiro e Compras' }),
          f('Prazo desejado e motivo', 'text', { half: true, example: '30/11, por causa do fechamento do mês' }),
          f('Links e anexos', 'text', { hint: 'Tickets, prints, e-mails, planilhas.', example: 'Chamado Zeev 4821; fluxo atual em PDF anexado' }),
          f('Algo mais que a gente deva saber?', 'textarea', { example: 'Contratos acima de R$ 100 mil exigem duas assinaturas.' }),
        ],
      },
    ],
    internal: [
      'Responsável pela análise',
      'Status: Nova, Em análise, Aguardando informação, Aprovada, Em andamento, Concluída, Recusada',
      'Estimativa e data prevista de retorno',
      'Dúvidas enviadas ao solicitante e data da resposta',
    ],
  }
}
