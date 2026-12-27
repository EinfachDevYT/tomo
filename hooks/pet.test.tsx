import { expect, test } from 'claude-code/testing'
import type { Mounted } from 'claude-code/testing'

import { isAsk, newsFor } from './answer'
import { caretColumn } from './caret'
import { BALL, BOX, boxes, CELL, feet, fur, FUR, has, lay, mounted, SLOW, STAR, underway, until } from './stage'
import type { Ui } from './stage'

test('it stands on the box, stays on it, and moves', SLOW, async ($, on) => {
  underway(on)
  on('prompt.read', () => ({ value: { text: '', cursor: 0 } }))
  const ui = await $.ui.mount(CELL)
  await lay(ui)
  const places = new Set<number>()
  for (let i = 0; i < 100; i++) {
    await ui.advance(800)
    const at = await fur(ui)
    expect(at.left >= BOX.x).toBe(true)
    expect(at.right <= BOX.x + BOX.columns).toBe(true)
    places.add(Math.round(at.left))
  }
  expect(places.size > 5).toBe(true)
  await ui.unmount()
})

test('its feet touch the edge of the box', async ($, on) => {
  underway(on)
  on('prompt.read', () => ({ value: { text: '', cursor: 0 } }))
  const ui = await $.ui.mount(CELL)
  await lay(ui)
  const foot = Math.max(...(await boxes(ui)).map(b => b.top + b.height))
  expect(Math.abs(foot - BOX.y) < 0.001).toBe(true)
  await ui.unmount()
})

test('it rests, and asks nothing, while the window is in the background', async ($, on) => {
  underway(on)
  let reads = 0
  on('prompt.read', () => ({ value: { text: '', cursor: (reads++, 0) } }))
  const ui = await $.ui.mount(CELL)
  await lay(ui)
  await ui.setWindowFocused(false)
  const before = JSON.stringify(await boxes(ui))
  expect((await boxes(ui)).length > 20).toBe(true)
  await ui.advance(20000)
  expect(JSON.stringify(await boxes(ui))).toBe(before)
  expect(reads).toBe(0)
  await ui.unmount()
})

test('it runs to the caret and follows the writing', async ($, on) => {
  underway(on)
  let text = ''
  on('prompt.read', () => ({ value: { text, cursor: text.length } }))
  const ui = await $.ui.mount(CELL)
  await lay(ui)
  await ui.advance(2000)
  for (const length of [6, 30, 60, 80]) {
    // Written bit by bit, then a look at where it got to.
    while (text.length < length) {
      text += text.length % 6 === 5 ? ' ' : 'a'
      await ui.advance(120)
    }
    await ui.advance(2500)
    const caret = BOX.x + caretColumn(text, text.length, BOX.columns)
    // At the very start of the line the box's round corner keeps it off.
    expect(Math.abs((await fur(ui)).middle - Math.max(caret, BOX.x + 4.6)) < 2).toBe(true)
  }
  await ui.unmount()
})

test('a draft that was there before does not call it', async ($, on) => {
  underway(on)
  on('prompt.read', () => ({ value: { text: 'an old draft', cursor: 12 } }))
  const ui = await $.ui.mount(CELL)
  await lay(ui)
  for (let i = 0; i < 30; i++) {
    await ui.advance(200)
    // Neither "!" nor stars: nothing yellow.
    expect((await boxes(ui)).some(b => b.backgroundColor === STAR)).toBe(false)
  }
  await ui.unmount()
})


test('pulled at, it stays where it is, and no "up" is waited for', SLOW, async ($, on) => {
  const ui = await mounted($, on)
  await ui.advance(400)
  const { middle } = await fur(ui)
  const way = middle > BOX.x + BOX.columns / 2 ? -1 : 1
  await ui.pointer({ type: 'down', x: middle, y: BOX.y - 1, button: 'left' })
  for (let i = 1; i <= 12; i++) {
    await ui.pointer({ type: 'move', x: middle + way * i * 3, y: BOX.y - 1 - i / 2, button: 'left' })
    await ui.advance(40)
    // It may hop, but it hangs on nothing.
    expect(Math.abs((await fur(ui)).middle - middle) < 1.5).toBe(true)
    expect((await feet(ui)) > BOX.y - 1.2).toBe(true)
  }
  // The button never came up. It goes on living all the same.
  const places = new Set<number>()
  for (let i = 0; i < 60; i++) {
    await ui.advance(800)
    places.add(Math.round((await fur(ui)).left))
  }
  expect(places.size > 3).toBe(true)
  await ui.unmount()
})

test('two quick clicks bring the ball, a click on that makes it hop, and it plays with it', SLOW, async ($, on) => {
  const ui = await mounted($, on)
  await ui.advance(400)
  const { middle } = await fur(ui)
  for (let i = 0; i < 2; i++) {
    await ui.pointer({ type: 'down', x: middle, y: BOX.y - 1, button: 'left' })
    await ui.pointer({ type: 'up', x: middle, y: BOX.y - 1, button: 'left' })
    await ui.advance(120)
  }
  // Hearts are as red, but never on the ground.
  const ball = async () => {
    const low = (await boxes(ui)).filter(b => b.backgroundColor === BALL && b.top > BOX.y - 0.7)
    return low.length ? Math.min(...low.map(b => b.left)) : null
  }
  let lies: number | null = null
  for (let i = 0; i < 40 && lies === null; i++) {
    await ui.advance(80)
    lies = await ball()
  }
  expect(lies !== null).toBe(true)

  // Not after its hops: its place is the one it was last seen at.
  await ui.advance(1200)
  const x = (await ball()) ?? lies!
  await ui.pointer({ type: 'down', x: x + 0.7, y: BOX.y - 0.3, button: 'left' })
  let top: number = BOX.y
  for (let i = 0; i < 12; i++) {
    await ui.advance(40)
    const red = (await boxes(ui)).filter(b => b.backgroundColor === BALL)
    top = Math.min(top, ...red.map(b => b.top))
  }
  expect(top < BOX.y - 2).toBe(true)

  const home = (await fur(ui)).middle
  let far = 0
  for (let i = 0; i < 300; i++) {
    await ui.advance(80)
    far = Math.max(far, Math.abs((await fur(ui)).middle - home))
  }
  expect(far > 3).toBe(true)
  await ui.unmount()
})

test('the caret is found on the line it stands on', () => {
  expect(caretColumn('', 0, 98)).toBe(2)
  const one = caretColumn('hallo', 5, 98)
  expect(one > 5 && one < 8).toBe(true)
  expect(caretColumn('eine Zeile\nhallo', 16, 98)).toBe(one)
  // Too long for one line, it starts again at the left.
  const long = 'wort '.repeat(40)
  for (let i = 0; i < long.length; i += 7) {
    const at = caretColumn(long, i, 98)
    expect(at >= 2 && at <= 96).toBe(true)
  }
})

/** The box under what is stacked on it: the region's anchor lies higher. */
const LOW = { x: 12, y: 15.6, columns: 88, rows: 6, kind: 'interface' } as const
const CHIP = { x: 88, y: 14, columns: 12, rows: 1.2, kind: 'interface' } as const

test('a chip above the box neither lifts it nor hides it', SLOW, async ($, on) => {
  underway(on)
  on('prompt.read', () => ({ value: { text: '', cursor: 0 } }))
  const ui = await $.ui.mount(CELL)
  await ui.resize({ columns: 110, rows: 34 })
  await ui.setBeneath([CHIP, LOW])
  let standing = 0
  for (let i = 0; i < 60; i++) {
    await ui.advance(400)
    const at = await fur(ui)
    expect(at.left >= LOW.x && at.right <= CHIP.x + 0.01).toBe(true)
    const foot = await feet(ui)
    expect(foot < LOW.y + 0.001).toBe(true)
    standing += foot > LOW.y - 0.01 ? 1 : 0
  }
  expect(standing > 30).toBe(true)
  await ui.unmount()
})

test('it does not leap when something comes and goes above the box', async ($, on) => {
  underway(on)
  on('prompt.read', () => ({ value: { text: '', cursor: 0 } }))
  const ui = await $.ui.mount(CELL)
  await ui.resize({ columns: 110, rows: 34 })
  await ui.setBeneath([LOW])
  let last = (await fur(ui)).middle
  for (let i = 0; i < 160; i++) {
    if (i % 20 === 10) {
      const line = { x: 14, y: 14, columns: 20 + (i % 3) * 14, rows: 1, kind: 'interface' } as const
      await ui.setBeneath(i % 40 === 10 ? [line, LOW] : [LOW])
    }
    await ui.advance(80)
    const { middle } = await fur(ui)
    expect(Math.abs(middle - last) < 4.5).toBe(true)
    last = middle
  }
  await ui.unmount()
})

test('a draft out of sight for a moment is no reason to cheer', async ($, on) => {
  underway(on)
  let text = 'an old draft'
  on('prompt.read', () => ({ value: { text, cursor: text.length } }))
  const ui = await $.ui.mount(CELL)
  await lay(ui)
  await ui.advance(2000)
  for (let i = 0; i < 8; i++) {
    const kept = text
    text = ''
    await ui.advance(480)
    text = kept
    for (let k = 0; k < 8; k++) {
      await ui.advance(120)
      expect((await boxes(ui)).some(b => b.backgroundColor === STAR)).toBe(false)
    }
  }
  await ui.unmount()
})

const NIGHT = '#18203a'
/** A window with light in it; a star is far smaller. */
const isLit = async (ui: Ui) =>
  (await boxes(ui)).some(b => b.backgroundColor === STAR && b.width * b.height > 0.7)
/** By its roof: the dark of its windows is in an empty glass as well. */
const ROOF = '#96403a'
const isHouse = async (ui: Ui) => (await boxes(ui)).some(b => b.backgroundColor === ROOF)
/** The figure itself, not its small likeness in a window. */
const isOut = async (ui: Ui) => {
  const all = (await boxes(ui)).filter(b => b.backgroundColor === FUR)
  return all.length > 6
}
const asleep = async (ui: Mounted<'desktop', 'BesidePrompt'>) => {
  await ui.advance(119_000)
  expect(await isHouse(ui)).toBe(false)
  expect((await until(ui, 60_000, () => isLit(ui))) < 60_000).toBe(true)
  // The light goes out below, on above, and out again. Until then nobody snores.
  for (let i = 0; i < 60; i++) {
    await ui.advance(80)
    expect((await boxes(ui)).some(b => b.backgroundColor === '#b9d3f5')).toBe(false)
  }
  await ui.advance(3200)
  expect((await until(ui, 4000, async () => !(await isLit(ui)))) < 4000).toBe(true)
  expect(await isOut(ui)).toBe(false)
  expect(await isHouse(ui)).toBe(true)
}

test('it goes to bed after two minutes, and typing fetches it out', SLOW, async ($, on) => {
  underway(on)
  let text = ''
  on('prompt.read', () => ({ value: { text, cursor: text.length } }))
  const ui = await $.ui.mount(CELL)
  await lay(ui)
  await asleep(ui)
  for (const { left, top, width, height } of await boxes(ui)) {
    expect(left >= BOX.x && left + width <= BOX.x + BOX.columns && top + height < BOX.y + 0.001).toBe(true)
  }
  // Now and then a light in the night, maybe for a smoke outside, and it goes out by itself.
  expect((await until(ui, 80_000, () => isLit(ui))) < 80_000).toBe(true)
  await ui.advance(1000)
  expect((await until(ui, 30_000, async () => !(await isLit(ui)))) < 30_000).toBe(true)

  text = 'wieder da'
  expect((await until(ui, 3000, () => isOut(ui))) < 3000).toBe(true)
  await ui.advance(5000)
  expect(await isHouse(ui)).toBe(false)
  expect((await fur(ui)).middle < BOX.x + 20).toBe(true)
  await ui.unmount()
})

test('a pointer that lies still lets it sleep, a click on the house does not', SLOW, async ($, on) => {
  const ui = await mounted($, on)
  await asleep(ui)
  const wall = (await boxes(ui)).find(b => b.backgroundColor === NIGHT)!
  const at = { x: wall.left + 0.2, y: wall.top + 0.2 }
  for (let i = 0; i < 10; i++) {
    await ui.pointer({ type: 'move', ...at })
    await ui.advance(400)
    expect(await isOut(ui)).toBe(false)
  }
  await ui.pointer({ type: 'down', ...at, button: 'left' })
  await ui.pointer({ type: 'up', ...at, button: 'left' })
  expect((await until(ui, 4000, () => isOut(ui))) < 4000).toBe(true)
  await ui.unmount()
})

test('it goes to bed behind other windows too, and is up when the person is back', SLOW, async ($, on) => {
  const ui = await mounted($, on)
  await ui.setWindowFocused(false)
  await asleep(ui)
  await ui.setWindowFocused(true)
  expect((await until(ui, 4000, () => isOut(ui))) < 4000).toBe(true)
  await ui.unmount()
})

test('whoever scrolls is there', SLOW, async ($, on) => {
  const ui = await mounted($, on)
  for (let i = 0; i < 16; i++) {
    const lines = [0, 1.4, 2.9].map(y => (
      { x: 12, y: y + (i % 4) * 0.3, columns: 60, rows: 1, kind: 'conversation' } as const
    ))
    await (ui as { setBeneath: (b: readonly unknown[]) => Promise<void> }).setBeneath([BOX, ...lines])
    await ui.advance(10_000)
    expect(await isHouse(ui)).toBe(false)
  }
  await ui.unmount()
})

const PAPER = '#f3efe4'
const CHEESE = '#eab54a'
/** Clicks on it until it shows something of a colour. */
const clickFor = async (ui: Mounted<'desktop', 'BesidePrompt'>, colour: string) => {
  for (let i = 0; i < 120; i++) {
    if (await has(ui, colour)) return true
    const at = { x: (await fur(ui)).middle, y: BOX.y - 1, button: 'left' } as const
    await ui.pointer({ type: 'down', ...at })
    // Rare enough clicks not to annoy it.
    for (let k = 0; k < 3; k++) {
      await ui.advance(1500)
      if (await has(ui, colour)) return true
    }
  }
  return false
}

for (const [what, colour] of [['smoke', PAPER], ['coffee', '#7f2c2d'], ['beer', '#9db7b8'], ['bite', CHEESE]] as const) {
  test(`it has a ${what}, and puts it away again`, SLOW, async ($, on) => {
    const ui = await mounted($, on)
    expect(await clickFor(ui, colour)).toBe(true)
    expect(await isHouse(ui)).toBe(false)
    for (let i = 0; i < 10; i++) {
      await ui.advance(400)
      expect((await feet(ui)) < BOX.y + 0.001).toBe(true)
    }
    // At times it has another one right after.
    expect((await until(ui, 60_000, async () => !(await has(ui, colour)))) < 60_000).toBe(true)
    await ui.unmount()
  })
}

test('it drops the cigarette when somebody types', SLOW, async ($, on) => {
  underway(on)
  let text = ''
  on('prompt.read', () => ({ value: { text, cursor: text.length } }))
  const ui = await $.ui.mount(CELL)
  await lay(ui)
  await ui.advance(1000)
  expect(await clickFor(ui, PAPER)).toBe(true)
  text = 'hallo'
  await ui.advance(1200)
  expect(await has(ui, PAPER)).toBe(false)
  await ui.unmount()
})

const LAPTOP = '#aab4bd'
const SCREEN = '#4a83a8'
const at = (isWorking: boolean) => ({ ...CELL.props, isWorking })

test('it puts the ball away when Claude starts to work', SLOW, async ($, on) => {
  const ui = await mounted($, on)
  await ui.advance(1500)
  for (let k = 0; k < 2; k++) {
    await ui.pointer({ type: 'down', x: (await fur(ui)).middle, y: BOX.y - 1, button: 'left' })
  }
  await ui.advance(400)
  expect(await has(ui, BALL)).toBe(true)
  await ui.redraw(at(true))
  await ui.advance(200)
  expect(await has(ui, BALL)).toBe(false)
  expect((await until(ui, 3000, () => has(ui, LAPTOP))) < 3000).toBe(true)
  await ui.unmount()
})

test('while Claude works it codes, with many breaks, and stops with Claude', SLOW, async ($, on) => {
  const ui = await mounted($, on)
  await ui.advance(4000)
  expect(await has(ui, LAPTOP)).toBe(false)
  await ui.redraw(at(true))
  expect((await until(ui, 16_000, () => has(ui, LAPTOP))) < 16_000).toBe(true)
  let sessions = 1
  let wasCoding = true
  const seen = new Set<string>()
  for (let i = 0; i < 400; i++) {
    await ui.advance(400)
    const all = await boxes(ui)
    const isCoding = all.some(b => b.backgroundColor === LAPTOP)
    if (isCoding && !wasCoding) sessions++
    wasCoding = isCoding
    for (const colour of [PAPER, '#7f2c2d', '#9db7b8', CHEESE, '#e58aa5']) {
      if (all.some(b => b.backgroundColor === colour)) seen.add(colour)
    }
    expect(Math.max(...all.map(b => b.top + b.height)) < BOX.y + 0.001).toBe(true)
  }
  expect(sessions > 4).toBe(true)
  expect(seen.size > 1).toBe(true)
  expect((await until(ui, 40_000, () => has(ui, LAPTOP))) < 40_000).toBe(true)
  await ui.redraw(at(false))
  await ui.advance(1500)
  expect(await has(ui, LAPTOP)).toBe(false)
  await ui.advance(20_000)
  expect(await has(ui, LAPTOP)).toBe(false)
  await ui.unmount()
})

test('an answer brings what the figure has not heard of, and no words', () => {
  const box = { text: 'abc', cursor: 3 }
  const now = { isWorking: true, opens: 2 }
  const known = { columns: 98, length: 3, cursor: 3, ...now }
  expect(newsFor(known, box, now)).toBe(null)
  expect(newsFor({ ...known, isWorking: false }, box, now)).toEqual({ isWorking: true })
  expect(newsFor({ ...known, opens: -1 }, box, now)).toEqual({ opens: 2 })
  const typed = { length: 3, cursor: 3, column: caretColumn('abc', 3, 98) }
  expect(newsFor({ ...known, length: 2 }, box, now)).toEqual({ typed })
  expect(newsFor({ ...known, cursor: 1, opens: 1 }, box, now)).toEqual({ typed, opens: 2 })
  for (const junk of [null, 'x', {}, { ...known, length: '3' }]) expect(isAsk(junk)).toBe(false)
  expect(isAsk(known)).toBe(true)
})

test('it works on in the house while the person is away, and sleeps when Claude is done', SLOW, async ($, on) => {
  const ui = await mounted($, on)
  await ui.redraw(at(true))
  await ui.advance(170_000)
  expect(await isHouse(ui)).toBe(false)
  expect((await until(ui, 90_000, () => has(ui, SCREEN))) < 90_000).toBe(true)
  expect(await isHouse(ui)).toBe(true)
  await ui.redraw(at(false))
  await ui.advance(1000)
  expect(await isLit(ui)).toBe(true)
  await ui.advance(6000)
  expect(await isLit(ui)).toBe(false)
  expect(await isHouse(ui)).toBe(true)
  await ui.unmount()
})

test('it works behind other windows too, and rests there after it', SLOW, async ($, on) => {
  const ui = await mounted($, on)
  await ui.setWindowFocused(false)
  await ui.redraw(at(true))
  expect((await until(ui, 16_000, () => has(ui, LAPTOP))) < 16_000).toBe(true)
  await ui.redraw(at(false))
  await ui.advance(12_000)
  const before = JSON.stringify(await boxes(ui))
  await ui.advance(5000)
  expect(JSON.stringify(await boxes(ui))).toBe(before)
  expect(await has(ui, LAPTOP)).toBe(false)
  await ui.unmount()
})
