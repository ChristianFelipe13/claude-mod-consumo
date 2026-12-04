export type Janela = { kind: string; percentUsed: number; resetsAt?: string }

declare module 'claude-code' {
  interface PluginState {
    consumo: { janelas: Shaped<Janela[]>; isHidden: boolean }
  }
}
