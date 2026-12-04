import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Janela } from '../types'

const janelas = atom({ plugin: 'consumo', key: 'janelas' } as const, [], { shape: 'janelas-1' })
const isHidden = atom({ plugin: 'consumo', key: 'isHidden' } as const, false)

const NOMES: Record<string, string> = {
  five_hour: '5 horas',
  seven_day: 'Semanal',
  spend_limit: 'Gasto',
}
const ORDEM = ['five_hour', 'seven_day', 'spend_limit']

function nome(kind: string): string {
  return NOMES[kind] ?? kind
}

function ordenar(lista: readonly Janela[]): Janela[] {
  const pos = (k: string) => (ORDEM.indexOf(k) === -1 ? 99 : ORDEM.indexOf(k))
  return [...lista].sort((a, b) => pos(a.kind) - pos(b.kind))
}

function barra(pct: number, largura = 20): string {
  const cheio = Math.max(0, Math.min(largura, Math.round((pct / 100) * largura)))
  return '█'.repeat(cheio) + '░'.repeat(largura - cheio)
}

function faltam(resetsAt: string | undefined, agora: number): string {
  if (!resetsAt) return ''
  const alvo = Date.parse(resetsAt)
  if (!Number.isFinite(alvo)) return ''
  const min = Math.max(0, Math.round((alvo - agora) / 60000))
  const d = Math.floor(min / 1440)
  const h = Math.floor((min % 1440) / 60)
  const m = min % 60
  if (d > 0) return `renova em ${d}d ${h}h`
  if (h > 0) return `renova em ${h}h ${m}min`
  return `renova em ${m}min`
}

function cor(pct: number): string | undefined {
  if (pct >= 90) return 'red'
  if (pct >= 70) return 'yellow'
  return 'green'
}

function linhaStatus(lista: readonly Janela[]): string | undefined {
  if (lista.length === 0) return undefined
  return ordenar(lista)
    .map(j => `${nome(j.kind)}: ${j.percentUsed}%`)
    .join(' · ')
}

function texto(lista: readonly Janela[], agora: number): string {
  if (lista.length === 0) {
    return 'Ainda sem leitura de limite. Os números chegam com a próxima resposta do Claude (só aparecem em plano de assinatura).'
  }
  return ordenar(lista)
    .map(j => `${nome(j.kind)}: ${j.percentUsed}% usado ${faltam(j.resetsAt, agora)}`.trim())
    .join('\n')
}

async function guardar($: EngineInterface, lista: readonly Janela[]): Promise<void> {
  const copia = lista.map(j => ({ kind: j.kind, percentUsed: j.percentUsed, resetsAt: j.resetsAt }))
  await update($, janelas, () => copia)
  $.ui.status(linhaStatus(copia))
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'consumo',
      description: 'Mostra quanto do limite de 5 horas e semanal já foi usado',
    })
    await $.tool.register({
      name: 'consumo',
      description:
        'Mostra quanto do limite de uso da assinatura do Claude já foi gasto na janela de 5 horas e na semanal, e quando cada uma renova. Use quando o usuário perguntar quanto já gastou ou consumiu.',
      inputSchema: { type: 'object', properties: {} },
      isReadOnly: true,
      isDeferred: false,
    })
    const uso = await $.session.usage()
    if (uso.rateLimits.length > 0) await guardar($, uso.rateLimits)
    return next(e)
  })

  on('tool.run', { tool: 'mcp__consumo__consumo' }, async $ => {
    const uso = await $.session.usage()
    if (uso.rateLimits.length > 0) await guardar($, uso.rateLimits)
    const lista = await read($, janelas)
    return { result: { janelas: lista }, content: [{ type: 'text', text: texto(lista, await $.clock.now()) }] }
  })

  on('session.measure', async ($, e, next) => {
    await guardar($, e.rateLimits)
    if (e.changed.includes('rateLimits')) {
      for (const j of e.rateLimits) {
        if (j.percentUsed >= 90) $.ui.toast(`Atenção: ${nome(j.kind)} em ${j.percentUsed}%`)
      }
    }
    return next(e)
  })

  on('command.run', { command: 'consumo' }, async $ => {
    const uso = await $.session.usage()
    if (uso.rateLimits.length > 0) await guardar($, uso.rateLimits)
    await update($, isHidden, () => false)
    return { text: texto(await read($, janelas), await $.clock.now()) }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const lista = await read($, janelas)
    if (e.props.hasSurvey || lista.length === 0 || (await read($, isHidden))) {
      return next(e)
    }
    const agora = await $.clock.now()
    const { Box, Button, Text } = $.ui.resolve(e)

    return (
      <Box flexDirection="column">
        {ordenar(lista).map(j => (
          <Box key={j.kind}>
            <Text>{nome(j.kind).padEnd(8)} </Text>
            <Text color={cor(j.percentUsed)}>{barra(j.percentUsed)}</Text>
            <Text bold> {j.percentUsed}%</Text>
            <Text dimColor> {faltam(j.resetsAt, agora)}</Text>
          </Box>
        ))}
        <Button key="ocultar" label="Ocultar" onPress={() => update($, isHidden, () => true)} />
      </Box>
    )
  })
}
