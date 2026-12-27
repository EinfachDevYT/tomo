import { expect, test } from 'claude-code/testing'
import type { On } from 'claude-code'
import type { Engine } from 'claude-code/testing'

import { BOX, boxes, CELL, fur, FUR, has, lay, SLOW, STAR, until } from './stage'

/** With much more room above the box, as in the app. */
const TALL = { ...CELL, props: { ...CELL.props, floatRows: 40 } } as const
const EDGE = { ...BOX, y: 40.3 }
/** Its fur reaches 1.7 rows up as it stands, and 0.7 as it lies flat. */
const LOW = 1.1

/** A chat with so many prompts as it opens, and as it is first drawn. */
const opened = async ($: Engine, on: On, before: number, now: number) => {
  let turns = before
  on('prompt.read', () => ({ value: { text: '', cursor: 0 } }))
  on('session.turns', () => ({ value: turns }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  turns = now
  const ui = await $.ui.mount(TALL)
  await ui.resize({ columns: 110, rows: 41 })
  await ui.setBeneath([EDGE])
  return ui
}

type Ui = Awaited<ReturnType<typeof opened>>
const height = async (ui: Ui) => EDGE.y - (await fur(ui)).top
const foot = async (ui: Ui) => {
  const all = (await boxes(ui)).filter(b => b.backgroundColor === FUR)
  return EDGE.y - Math.max(...all.map(b => b.top + b.height))
}
const room = async (ui: Ui) =>
  Math.max(...(await ui.findAll({ type: 'Box' })).map(n => (n.props as { height?: unknown }).height).filter(x => typeof x === 'number'))

test('in a new chat it drops from the sky, lies flat, and gets up with a bang', async ($, on) => {
  const ui = await opened($, on, 0, 1)
  let top = 0
  let last = Infinity
  // Down it comes, never up again on its way.
  await until(ui, 3000, async () => {
    const at = await foot(ui)
    if (!Number.isFinite(at)) return false
    top = Math.max(top, at)
    expect(at <= last + 0.4).toBe(true)
    last = at
    return at < 0.5
  })
  expect(top > 15).toBe(true)

  let flat = Infinity
  let hasStars = false
  await until(ui, 1600, async () => {
    flat = Math.min(flat, await height(ui))
    hasStars ||= await has(ui, STAR)
    return false
  })
  expect(flat < LOW).toBe(true)
  expect(hasStars).toBe(true)

  // Up again: a somersault in the air, then it stands.
  let high = 0
  await until(ui, 2400, async () => {
    high = Math.max(high, await foot(ui))
    return false
  })
  expect(high > 2).toBe(true)
  expect(await until(ui, 4000, async () => (await height(ui)) > LOW && (await foot(ui)) < 0.5) < Infinity).toBe(true)
  await ui.unmount()
})

test('once it is down it gives the sky back, and does not drop a second time', SLOW, async ($, on) => {
  const ui = await opened($, on, 0, 0)
  expect(await room(ui) > 50).toBe(true)
  expect(await until(ui, 5000, async () => (await room(ui)) < 40) < Infinity).toBe(true)
  await ui.advance(6000)
  for (let i = 0; i < 40; i++) {
    if (i % 10 === 0) await ui.redraw({ ...TALL.props, isWorking: i % 20 === 0 })
    await ui.advance(320)
    expect((await foot(ui)) < 6).toBe(true)
  }
  await ui.unmount()
})

for (const [name, before, now] of [
  ['a chat with many prompts', 7, 7],
  ['one with a single prompt, opened again', 1, 1],
  ['one whose prompts are only read later', 0, 6],
] as const) {
  test(`it does not drop into ${name}`, async ($, on) => {
    const ui = await opened($, on, before, now)
    expect(await room(ui) < 40).toBe(true)
    for (let i = 0; i < 12; i++) {
      expect((await foot(ui)) < 6).toBe(true)
      expect((await height(ui)) > LOW).toBe(true)
      await ui.advance(160)
    }
    await ui.unmount()
  })
}

test('nothing gets in the way of its entrance', async ($, on) => {
  const ui = await opened($, on, 0, 1)
  await ui.redraw({ ...TALL.props, isWorking: true })
  await ui.advance(480)
  await ui.redraw({ ...TALL.props, isWorking: false })
  let flat = Infinity
  await until(ui, 3200, async () => {
    flat = Math.min(flat, await height(ui))
    return flat < LOW
  })
  expect(flat < LOW).toBe(true)
  // Both a stroke and the wardrobe have to wait.
  const { middle } = await fur(ui)
  await ui.pointer({ type: 'down', button: 'right', x: middle, y: EDGE.y - 0.4 })
  await ui.pointer({ type: 'up', button: 'right', x: middle, y: EDGE.y - 0.4 })
  let high = 0
  await until(ui, 3200, async () => {
    high = Math.max(high, await foot(ui))
    return high > 2
  })
  expect(high > 2).toBe(true)
  await ui.unmount()
})

test('without motion it just stands there', async ($, on) => {
  on('prompt.read', () => ({ value: { text: '', cursor: 0 } }))
  on('session.turns', () => ({ value: 0 }))
  const ui = await $.ui.mount(CELL)
  await ui.setMotionReduced(true)
  await lay(ui)
  const before = JSON.stringify(await boxes(ui))
  await ui.advance(4000)
  expect(JSON.stringify(await boxes(ui))).toBe(before)
  await ui.unmount()
})
