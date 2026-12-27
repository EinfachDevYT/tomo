import type { On } from 'claude-code'
import { expect, test } from 'claude-code/testing'
import type { Engine, Mounted } from 'claude-code/testing'

import { BOX, boxes, CELL, fur, has, lay, mounted, SLOW, underway, until } from './stage'
import type { Drawn, Ui } from './stage'
import { DEFAULT, FACES, HATS, NECKS, toOutfit } from './wardrobe'

const EDGE = '#5b6784'
const IN_USE = '#6d5fc0'
const GOLD = '#f7cf4d'
const WOOL = '#e2a336'
/** The compartments, line by line from the top, each with its middle. */
const compartments = async (ui: Ui) => {
  const all = (await boxes(ui)).filter(b => b.backgroundColor === '#364058' || b.backgroundColor === IN_USE)
  return all
    .map(b => ({ x: b.left + b.width / 2, y: b.top + b.height / 2, isInUse: b.backgroundColor === IN_USE }))
    .sort((a, b) => (Math.abs(a.y - b.y) > 0.3 ? a.y - b.y : a.x - b.x))
}
/** With a store that is there before the figure is, and keeps what it gets. */
const dressed = async ($: Engine, on: On, stored?: unknown) => {
  const store = { value: stored }
  on('store.get', () => ({ value: store.value }))
  on('store.set', ($, e) => {
    store.value = (e as { value: unknown }).value
    return { value: undefined }
  })
  const ui = await mounted($, on)
  await ui.advance(400)
  return { ui, store }
}
const rightClick = async (ui: Mounted<'desktop', 'BesidePrompt'>) => {
  await ui.pointer({ type: 'down', x: (await fur(ui)).middle, y: BOX.y - 1, button: 'right' })
}
const isOpen = (ui: Ui) => has(ui, EDGE)
/** The little button in the wardrobe's corner. */
const wayOut = async (ui: Ui) => {
  const { left, top, width, height } = (await boxes(ui)).find(b => b.backgroundColor === '#b8453f')!
  return { x: left + width / 2, y: top + height / 2 }
}
const TOMO = {
  command: 'tomo', args: '', origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 },
} as const

test('a right click opens the wardrobe, and what is picked is worn and kept', async ($, on) => {
  const { ui, store } = await dressed($, on)
  expect(await isOpen(ui)).toBe(false)
  expect(await has(ui, WOOL)).toBe(true)
  await rightClick(ui)
  const all = await compartments(ui)
  expect(all.length).toBe(HATS.length + FACES.length + NECKS.length)
  expect(all.filter(c => c.isInUse).length).toBe(3)

  // The crown, then the cape. It stays open for more.
  for (const [i, wants] of [[3, { hat: 'crown' }], [15, { hat: 'crown', neck: 'cape' }]] as const) {
    await ui.pointer({ type: 'down', x: all[i]!.x, y: all[i]!.y, button: 'left' })
    await ui.advance(200)
    expect((await compartments(ui))[i]!.isInUse).toBe(true)
    expect(store.value).toEqual({ face: 'none', neck: 'none', ...wants })
  }
  // The way out is above all compartments, at the right.
  const out = await wayOut(ui)
  expect(out.y < Math.min(...all.map(c => c.y)) && out.x > Math.max(...all.map(c => c.x))).toBe(true)
  await ui.pointer({ type: 'down', ...out, button: 'left' })
  await ui.advance(200)
  expect(await isOpen(ui)).toBe(false)
  expect(await has(ui, GOLD)).toBe(true)
  expect(await has(ui, WOOL)).toBe(false)
  await ui.unmount()
})

test('the hat comes off, and a redraw does not put it back on', async ($, on) => {
  const { ui, store } = await dressed($, on)
  await rightClick(ui)
  const none = (await compartments(ui))[0]!
  await ui.pointer({ type: 'down', x: none.x, y: none.y, button: 'left' })
  await rightClick(ui)
  expect(await isOpen(ui)).toBe(false)
  expect(await has(ui, WOOL)).toBe(false)
  await ui.advance(400)
  expect((store.value as { hat: string }).hat).toBe('none')
  for (const isWorking of [true, false]) {
    await ui.redraw({ ...CELL.props, isWorking })
    await ui.advance(400)
    expect(await has(ui, WOOL)).toBe(false)
  }
  await ui.unmount()
})

test('/tomo opens the wardrobe, once the command has left the box', SLOW, async ($, on) => {
  underway(on)
  let text = ''
  on('prompt.read', () => ({ value: { text, cursor: text.length } }))
  const ui = await $.ui.mount(CELL)
  await lay(ui)
  await ui.advance(1500)
  text = '/tomo'
  await ui.advance(700)
  await $.command.run(TOMO)
  await ui.advance(300)
  expect(await isOpen(ui)).toBe(false)
  text = ''
  expect((await until(ui, 3000, () => isOpen(ui))) < 3000).toBe(true)
  // Asked for once, it does not open again by itself.
  await rightClick(ui)
  expect(await isOpen(ui)).toBe(false)
  await ui.redraw({ ...CELL.props, isWorking: true })
  await ui.advance(4000)
  expect(await isOpen(ui)).toBe(false)
  await ui.unmount()
})

test('a command that goes late does not close the wardrobe again', SLOW, async ($, on) => {
  underway(on)
  let text = '/tomo'
  on('prompt.read', () => ({ value: { text, cursor: text.length } }))
  const ui = await $.ui.mount(CELL)
  await lay(ui)
  await ui.advance(5000)
  await $.command.run(TOMO)
  expect((await until(ui, 3000, () => isOpen(ui))) < 3000).toBe(true)
  text = ''
  expect(await until(ui, 3000, async () => !(await isOpen(ui)))).toBe(Infinity)
  await ui.unmount()
})

test('/tomo gets it out of bed', SLOW, async ($, on) => {
  const { ui } = await dressed($, on)
  await ui.advance(160_000)
  expect(await has(ui, '#96403a')).toBe(true)
  await $.command.run(TOMO)
  expect((await until(ui, 8000, () => isOpen(ui))) < 8000).toBe(true)
  await ui.unmount()
})

test('it wears what it wore last time', async ($, on) => {
  const { ui } = await dressed($, on, { hat: 'crown', face: 'none', neck: 'none' })
  expect(await has(ui, GOLD)).toBe(true)
  expect(await has(ui, WOOL)).toBe(false)
  await ui.unmount()
})

test('whatever was stored, it is an outfit', () => {
  const plain = { hat: 'beanie', face: 'none', neck: 'none' }
  for (const junk of [undefined, null, 7, 'crown', [], { hat: 'toString' }, { hat: 4, face: {} }]) {
    expect(toOutfit(junk)).toEqual(plain)
  }
  expect(toOutfit({ hat: 'none', neck: 'bow', more: 1 })).toEqual({ hat: 'none', face: 'none', neck: 'bow' })
})

test('the wardrobe closes by itself, and when something is typed', SLOW, async ($, on) => {
  underway(on)
  let text = ''
  on('prompt.read', () => ({ value: { text, cursor: text.length } }))
  const ui = await $.ui.mount(CELL)
  await lay(ui)
  await ui.advance(1500)
  await rightClick(ui)
  await ui.advance(12_000)
  expect(await isOpen(ui)).toBe(true)
  await ui.advance(5000)
  expect(await isOpen(ui)).toBe(false)

  await rightClick(ui)
  expect(await isOpen(ui)).toBe(true)
  text = 'hallo'
  await ui.advance(1500)
  expect(await isOpen(ui)).toBe(false)
  await ui.unmount()
})

test('wherever it stands, the wardrobe is on the walk, beside it', async ($, on) => {
  underway(on)
  let text = ''
  on('prompt.read', () => ({ value: { text, cursor: text.length } }))
  const ui = await $.ui.mount(CELL)
  await lay(ui)
  await ui.advance(1500)
  // Writing leads it along the line; near its end there is no room on the right.
  for (const [length, isRight] of [[3, true], [40, true], [88, false], [20, true], [80, false]] as const) {
    while (text.length !== length) {
      text = text.length < length ? 'a'.repeat(Math.min(length, text.length + 8)) : 'a'.repeat(length)
      await ui.advance(200)
    }
    await ui.advance(2500)
    await rightClick(ui)
    const frame = (await boxes(ui)).find(b => b.backgroundColor === EDGE && b.width > 10)!
    const { left, right } = await fur(ui)
    expect(frame.left >= BOX.x - 0.001 && frame.left + frame.width <= BOX.x + BOX.columns + 0.001).toBe(true)
    expect(frame.top >= 0 && frame.top + frame.height <= BOX.y + 0.001).toBe(true)
    expect(isRight ? frame.left >= right - 0.001 : frame.left + frame.width <= left + 0.001).toBe(true)
    await rightClick(ui)
    expect(await isOpen(ui)).toBe(false)
  }
  await ui.unmount()
})

/** By which colour each piece is known, against a figure that wears nothing. */
const KNOWN: Record<string, string> = {
  beanie: WOOL, cap: '#2f9c95', crown: GOLD, tophat: '#666e94', straw: '#dcbc78', headband: '#d2433c', headphones: '#4fd0a5',
  glasses: '#2b2f45', shades: '#666e94', moustache: '#6b4430',
  scarf: '#d2433c', bow: '#d2433c', cape: '#d2433c',
}
const pieces = [['hat', HATS], ['face', FACES], ['neck', NECKS]] as const
for (const [kind, value] of pieces.flatMap(([kind, all]) => all.slice(1).map(value => [kind, value] as const))) {
  test(`the ${value} is worn in whatever it does`, SLOW, async ($, on) => {
    const { ui } = await dressed($, on, { ...DEFAULT, hat: 'none', [kind]: value })
    let seen = 0
    let looks = 0
    for (let i = 0; i < 80; i++) {
      if (i === 40) await ui.redraw({ ...CELL.props, isWorking: true })
      await ui.advance(700)
      // A mark without a colour of its own would be a box without one.
      const raw = (await ui.findAll({ type: 'Box', in: 'pet' })).map(n => n.props as Partial<Drawn>)
      expect(raw.filter(b => typeof b.left === 'number' && typeof b.width === 'number' && !b.backgroundColor).length).toBe(0)
      looks++
      if (await has(ui, KNOWN[value]!)) seen++
    }
    // Glasses and the like are out of sight from behind, or behind a cup.
    expect(seen / looks > (kind === 'hat' ? 0.99 : 0.6)).toBe(true)
    await ui.unmount()
  })
}

test('without anything on, none of it is drawn', SLOW, async ($, on) => {
  const { ui } = await dressed($, on, { hat: 'none', face: 'none', neck: 'none' })
  for (let i = 0; i < 80; i++) {
    await ui.advance(700)
    for (const colour of [WOOL, '#2f9c95', '#666e94', '#dcbc78', '#2b2f45', '#6b4430']) {
      expect(await has(ui, colour)).toBe(false)
    }
  }
  await ui.unmount()
})
