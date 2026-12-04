import { expect, test } from 'claude-code/testing'

const BAND = {
  plugin: 'consumo',
  component: 'AbovePrompt',
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 6 },
} as const

test('a faixa mostra 5 horas e semanal', async ($, on) => {
  on('session.measure', (_, e) => ({ changed: e.changed }))
  on('ui.status', () => ({ value: undefined }))
  on('clock.now', () => ({ value: Date.parse('2098-12-31T21:30:00Z') }))

  await $.session.measure({
    context: { window: 200000 },
    rateLimits: [
      { kind: 'seven_day', percentUsed: 12.5, resetsAt: '2099-01-01T00:00:00Z' },
      { kind: 'five_hour', percentUsed: 47, resetsAt: '2099-01-01T00:00:00Z' },
    ],
    changed: ['rateLimits'],
  })

  for (const surface of ['terminal', 'desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect((await ui.find({ type: 'Text', text: /47%/ }))?.text).toBe(' 47%')
    expect((await ui.find({ type: 'Text', text: /12\.5%/ }))?.text).toBe(' 12.5%')
    expect((await ui.find({ type: 'Text', text: /Semanal/ }))?.text).toContain('Semanal')
    expect((await ui.find({ type: 'Text', text: /renova/ }))?.text).toBe(' renova em 2h 30min')
    await ui.unmount()
  }
})
