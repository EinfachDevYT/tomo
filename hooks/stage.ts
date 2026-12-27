/** What the tests share: the region, the message box in it, and how to look. */
import type { On } from 'claude-code'
import type { Engine, Mounted } from 'claude-code/testing'

export const CELL = {
  plugin: 'tomo',
  component: 'BesidePrompt',
  requestId: 'tomo',
  surface: 'desktop',
  props: { maxColumns: 0, floatRows: 14, floatColumns: 110, isWorking: false, view: {} },
} as const

/** The message box's edge, 0.7 rows above the region's foot. */
export const BOX = { x: 12, y: 14.3, columns: 98, rows: 0.7, kind: 'interface' } as const
export const FUR = '#8f7fd6'
export const STAR = '#f2c14e'
export const BALL = '#e0506a'

export type Drawn = { left: number; top: number; width: number; height: number; backgroundColor: string }
export type Ui = {
  findAll: (q: { type: 'Box'; in: 'pet' }) => Promise<readonly { props: unknown }[]>
  resize: (size: { columns: number; rows: number }) => Promise<void>
  setBeneath: (beneath: readonly (typeof BOX)[]) => Promise<void>
}

export const boxes = async (ui: Ui) =>
  (await ui.findAll({ type: 'Box', in: 'pet' }))
    .map(n => n.props as Partial<Drawn>)
    .filter((p): p is Drawn => typeof p.backgroundColor === 'string')

/** By its fur, which is always drawn: where the figure is. */
export const fur = async (ui: Ui) => {
  const all = (await boxes(ui)).filter(b => b.backgroundColor === FUR)
  const left = Math.min(...all.map(b => b.left))
  const right = Math.max(...all.map(b => b.left + b.width))
  return { left, right, middle: (left + right) / 2, top: Math.min(...all.map(b => b.top)) }
}

export const lay = async (ui: Ui) => {
  await ui.resize({ columns: 110, rows: 15 })
  await ui.setBeneath([BOX])
}

/** The lowest thing drawn. */
export const feet = async (ui: Ui) => Math.max(...(await boxes(ui)).map(b => b.top + b.height))

/** The chat has been going on for a while: no entrance out of the sky. */
export const underway = (on: On) => on('session.turns', () => ({ value: 5 }))

export const mounted = async ($: Engine, on: On) => {
  on('prompt.read', () => ({ value: { text: '', cursor: 0 } }))
  underway(on)
  const ui = await $.ui.mount(CELL)
  await lay(ui)
  return ui
}

export const has = async (ui: Ui, colour: string) => (await boxes(ui)).some(b => b.backgroundColor === colour)

/** Lets time pass until something holds; how long it took, in ms. */
export const until = async (ui: Mounted<'desktop', 'BesidePrompt'>, limit: number, holds: () => Promise<boolean>) => {
  for (let at = 0; at < limit; at += 160) {
    if (await holds()) return at
    await ui.advance(160)
  }
  return Infinity
}

/** For tests that let minutes go by: more than the usual five seconds. */
export const SLOW = { timeoutMs: 30_000 }
