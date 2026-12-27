// Tomo by EinfachDev, https://github.com/EinfachDevYT/tomo, CC BY-NC 4.0
import type { Beneath, ClientModule, ClientPointerEvent, ClientSurface } from 'claude-code'

import { CLOTH, DEFAULT, FACES, HAT_ART, HATS, ICONS, NECKS, toOutfit } from './wardrobe'
import type { Outfit } from './wardrobe'

/** What is being typed: how much, and where the caret stands, no words. */
type Typed = { length: number; cursor: number; column: number }
type Props = { isWorking?: boolean; below?: number; typed?: Typed; outfit?: Outfit; opens?: number; arrives?: boolean }
type Surface = ClientSurface<number>
/** x, y, width, height in art pixels, then the colour. */
type Rect = readonly [number, number, number, number, string]

/** The ball goes by the tick, all else by every second one. */
const TICK = 40
/** One art pixel is 2 by 2 screen pixels; a cell is about 7.8 by 19. */
const PW = 2 / 7.8
const PH = 2 / 19

const COLOR: Record<string, string> = {
  ...CLOTH,
  o: '#8f7fd6', // fur
  s: '#7263b8', // fur, shaded side
  L: '#f3e8d3', // face, belly, knitted brim
  M: '#d9c9ab', // the same in the shade
  F: '#5a4c9c', // feet
  d: '#2a3350', // the snowman's hat
  k: '#1b1530', // eyes
  w: '#dcdcd4', // snow
  g: '#a9a89c', // soles, snow in shade
  r: '#e0506a', // heart, anger
  c: '#e08a2e', // carrot
  z: '#b9d3f5', // the "z" of sleep, notes
  y: '#f2c14e', // stars, "!"
  e: '#7fb069', // confetti
  b: '#8b5a3a', // the house: wall
  q: '#6b432b', // planks, frames
  m: '#b57a45', // wall in the light of the window
  f: '#96403a', // roof
  j: '#74302e', // roof, shaded side
  t: '#7a5148', // chimney
  v: '#2c6e63', // door
  n: '#18203a', // a dark window
  G: '#74776f', // thin smoke, steam
  W: '#f3efe4', // cigarette paper
  T: '#c98f5a', // its filter
  C: '#ff8f3d', // embers, flame
  u: '#b0413e', // mug
  U: '#7f2c2d', // mug, shaded side
  i: '#9db7b8', // glass
  a: '#dd9a2e', // beer
  p: '#aab4bd', // laptop, its lid
  P: '#d3dade', // the lid's edge
  Q: '#6d7680', // the lower half
  x: '#33607f', // light of a screen in a dark room
  X: '#4a83a8',
  A: '#5b6784', // the wardrobe: its edge
  B: '#262e40', // its inside
  D: '#364058', // a compartment
  E: '#6d5fc0', // the one in use
  H: '#b8453f', // its way out
  h: '#eab54a', // cheese
  R: '#c0432f', // salami
  I: '#e58aa5', // icing
}

/** Head and body in one, without ears, arms, feet and what the face does. */
const BODY = [
  '....oooooooo....',
  '..oooooooooooo..',
  '.oooLLLooLLLoos.',
  '.ooLLLLLLLLLLos.',
  'oooLLLLLLLLLLoss',
  'oooLLLLLLLLLLoss',
  'ooooLLLLLLLLooss',
  'ooooooooooooooss',
  'ooooooLLLLooooss',
  'ooooLLLLLLLLooss',
  'ooooLLLLLLLMosss',
  '.oooLLLLLLMMsss.',
]
const BODY_X = 4
const EAR = ['.oo.', 'oIIo', 'oIIo', 'oooo']
const FOOT_X = [6, 14] as const

const WIDTH = 24
const LEGS = 4 // rows from hip to ground
const HAT_TOP = LEGS + BODY.length + 10 // rows from ground to the hat's tip
const TALL = HAT_TOP * PH

const Z = ['zzzz', '..z.', '.z..', 'zzzz']
const HEART = ['rr.rr', 'rrrrr', '.rrr.', '..r..']
const NOTE = ['.zzz', '.z.z', '.z..', 'zz..']
const SNOWMAN = [
  '..dddd..',
  '.dddddd.',
  '..wwww..',
  '..kwkw..',
  '..wwcc..',
  '..wwww..',
  '.wwwwww.',
  'wwwkwwwg',
  'wwwwwwwg',
  'wwwkwwwg',
  '.wwwwgg.',
]

/** Joins equal neighbours into few large rectangles. */
const trace = (rows: readonly string[]): Rect[] => {
  const found: [number, number, number, number, string][] = []
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; ) {
      const mark = row[x]!
      let end = x + 1
      while (end < row.length && row[end] === mark) end++
      if (mark !== '.') {
        const above = found.find(
          f => f[0] === x && f[2] === end - x && f[4] === mark && f[1] + f[3] === y,
        )
        if (above) above[3]++
        else found.push([x, y, end - x, 1, mark])
      }
      x = end
    }
  })
  return found
}

/** The same with fewer: one mark lies under all, the others on top of it. */
const layered = (rows: readonly string[]): Rect[] => {
  const marks = [...new Set(rows.join('').replace(/\./g, ''))]
  const keep = (mark: string) => trace(rows.map(row => [...row].map(m => (m === mark ? m : '.')).join('')))
  const sets = [trace(rows), ...marks.map(under => [
    ...trace(rows.map(row => row.replace(/[^.]/g, under))),
    ...marks.filter(m => m !== under).flatMap(keep),
  ])]
  return sets.reduce((least, set) => (set.length < least.length ? set : least))
}
const HAT_RECTS = Object.fromEntries(
  Object.entries(HAT_ART).map(([name, { rows }]) => [name, layered(rows)]),
) as Record<keyof typeof HAT_ART, Rect[]>
const EAR_RECTS = layered(EAR)
/** What is left of it right after it hits the ground. */
const FLAT = [
  '.......oIIo..............oIIo.......',
  '.....oooooooooooooooooooooooooss....',
  '...ooooLLLLLLLLLLLLLLLLLLLLLLooss...',
  '..ooooLLLkLkLLLLLLLLLLLLkLkLLLosss..',
  '.oooooLLLLkLLLLLkkLLLLLLLkLLLLosssss',
  'ooooooLLLkLkLLLLkkLLLLLLkLkLLLossss.',
  'FFFFooooooooooooooooooooooossssFFFF.',
]
const FLAT_RECTS = layered(FLAT)
const STAR_RECTS = trace(['.y.', 'yyy', '.y.'])
/** Half ticks it lies there, and those of its big entrance after it. */
const FLOORED = 24
const TADA = 34
const BODY_RECTS = layered(BODY)
const Z_RECTS = trace(Z)
const HEART_RECTS = trace(HEART)
const NOTE_RECTS = trace(NOTE)
const SNOWMAN_RECTS = trace(SNOWMAN)
/** A smoke ring, just blown and later. */
const RINGS = [
  ['.gg.', 'g..g', 'g..g', '.gg.'],
  ['..GG..', '.G..G.', 'G....G', 'G....G', '.G..G.', '..GG..'],
].map(trace)

/** What drifts out of the laptop. */
const GLYPHS = [
  ['.zz...zz.', '.z.....z.', 'z.......z', '.z.....z.', '.zz...zz.'],
  ['..e...e.e..', '.e....e..e.', 'e....e....e', '.e..e....e.', '..e.e...e..'],
  ['zzz.zz.', 'z.z..z.', 'z.z..z.', 'z.z..z.', 'zzz.zzz'],
  ['.e.e.', 'eeeee', '.e.e.', 'eeeee', '.e.e.'],
].map(rows => ({ wide: rows[0]!.length, art: trace(rows) }))

/** What it eats; the mouth is on the right. After every bite there is less. */
const DISH_W = 9
const BITES = 3
const DISHES = [
  ['TT.......', 'TThh.....', 'TThRRhh..', 'TThRRhhhh', 'TThhhhRh.', 'TThRhh...', 'TThh.....', 'TT.......'],
  ['..TTTTT..', '.TwTTwTT.', 'TTTTwTTTT', 'eeeeeeeee', 'qqqqqqqqq', 'hhhqhhhqh', '.TTTTTTT.'],
  ['..IIIII..', '.IIeIIzI.', 'IzIIIIIII', 'III...IeI', 'IeI...III', 'IIIIIIIzI', '.TIzIITT.', '..TTTTT..'],
].map(rows => Array.from({ length: BITES }, (_, bites) => trace(rows.map((row, y) => (
  [...row].map((mark, x) => (x < DISH_W - 3 * bites - (bites && y % 3 === 1 ? 1 : 0) ? mark : '.')).join('')
)))))

const BALL = [
  ['.rrrr.', 'rwwrrr', 'rwrrrr', 'rrrrrs', 'rrrrss', '.rrss.'],
  ['.rrrr.', 'rrrwwr', 'rrrrwr', 'srrrrr', 'ssrrrr', '.ssrr.'],
].map(trace)
/** The house without door and windows: x, top above the ground, size, colour. */
const HOUSE_W = 44
const HOUSE_H = 48
const HOUSE: Rect[] = [
  [30, 47, 6, 16, 't'], [29, 48, 8, 2, 'w'],
  [4, 24, 36, 24, 'b'],
  ...[20, 15, 10, 5].map((y): Rect => [4, y, 36, 1, 'q']),
  [38, 24, 2, 24, 'q'],
  ...Array.from({ length: 10 }, (_, i): Rect[] => [
    [2 * i, 26 + 2 * i, 44 - 4 * i, 2, i > 7 ? 'w' : 'f'],
    ...(i > 7 ? [] : [
      [22, 26 + 2 * i, 22 - 2 * i, 2, 'j'],
      [2 * i, 26 + 2 * i, 3 + (i % 3), 2, 'w'],
      [41 - 2 * i - (i % 2), 26 + 2 * i, 3 + (i % 2), 2, 'w'],
    ] as Rect[]),
  ]).flat(),
  [4, 24, 36, 1, 'j'],
]
/** Where the figure stands to be right before the door, from the house's left. */
const DOORSTEP = 3
const ANGER = trace(['r.r.', '.rr.', '.rr.', 'r.r.'])
const BALL_SIZE = 6

/** The wardrobe: its name and the way out on top, then a compartment for each
 * thing, one kind after the other. */
type Choice = { kind: keyof Outfit; value: string; x: number; top: number; art: Rect[]; wide: number; tall: number }
const CELL_W = 26
const CELL_H = 16
const PAD = 3
const HEAD = 9
const MENU_W = 4 * CELL_W + 2 * PAD
const MENU_H = HEAD + 4 * CELL_H + 2 * PAD + 4
/** The way out, in the corner. */
const OUT = { x: MENU_W - PAD - 10, top: MENU_H - PAD, wide: 9, tall: 7 }
const CROSS = trace(['w...w', '.w.w.', '..w..', '.w.w.', 'w...w'])
const NAME = trace([
  'AAA.AAA.A...A.AAA',
  '.A..A.A.AA.AA.A.A',
  '.A..A.A.A.A.A.A.A',
  '.A..A.A.A...A.A.A',
  '.A..AAA.A...A.AAA',
])
/** Half ticks without the pointer until it closes. */
const OPEN = 190
const MENU: Choice[] = [
  ...HATS.map(value => ({ kind: 'hat' as const, value })),
  ...FACES.map(value => ({ kind: 'face' as const, value })),
  ...NECKS.map(value => ({ kind: 'neck' as const, value })),
].map(({ kind, value }, i) => {
  const rows = kind === 'hat' && value !== 'none' ? HAT_ART[value].rows : ICONS[value]!
  const line = Math.floor(i / 4)
  return {
    kind, value,
    x: PAD + (i % 4) * CELL_W,
    top: MENU_H - HEAD - PAD - line * CELL_H - 2 * Math.max(0, line - 1),
    art: layered(rows), wide: rows[0]!.length, tall: rows.length,
  }
})

type Act =
  | 'idle' | 'walk' | 'run' | 'look' | 'jump' | 'wave' | 'sit' | 'sleep' | 'snowball' | 'dance'
  | 'snowman' | 'flakes' // by itself
  | 'notice' | 'follow' | 'read' | 'cheer' // while something is typed
  | 'love' | 'twirl' | 'sulk' | 'dress' // under the pointer
  | 'fetch' | 'carry' | 'beg' // with the ball
  | 'smoke' | 'coffee' | 'beer' | 'eat' // a break
  | 'code' | 'bug' // while Claude works
  | 'homeward' | 'enter' | 'home' | 'leave' // to bed, while nobody is there
  | 'drop' | 'splat' | 'tada' // in a new chat: out of the sky, flat, and up again

type Bit = {
  art: 'snow' | 'z' | 'heart' | 'note' | 'smoke' | 'ring'
  x: number
  y: number // height above the ground
  vx: number
  vy: number
  fall: number
  life: number
  mark?: string
}

type Thing = { x: number; y: number; vx: number; vy: number }

type House = {
  x: number
  grown: number // rows out of the ground
  lamps: [room: 'down' | 'up' | 'desk', length: number][] // the lights to come, the first is on
  lit: number // half ticks since the first went on
  dark: number // half ticks until the next one in the night
  isBreak: boolean // it is only out for a moment
}

type Pet = {
  x: number
  outfit: Outfit
  told: string // the outfit it was last told of, as text
  menu: number // the left of its wardrobe, open while it dresses
  opens: number | null // how often the wardrobe was asked for by command
  isCalled: boolean // and it has not opened it yet
  y: number | null // how high it is while it drops, null before that
  vy: number
  isLanded: boolean // it came from above, and is down
  isWorking: boolean
  clock: number
  act: Act
  t: number // half ticks into the act
  length: number // how many the act takes
  target: number
  still: number // half ticks in one place
  pace: number // how far the last step along the writing went
  isMirrored: boolean // the drawing looks left; mirrored, right
  blink: number
  bits: Bit[]
  snowman: { x: number; age: number } | null
  typed: Typed | null
  gone: { typed: Typed; age: number } | null // what stood there until just now
  quiet: number // half ticks since something was typed
  isDeleting: boolean
  askIn: number // ticks until it asks about the message box again
  ball: (Thing & { age: number; isCarried: boolean }) | null
  home: number // where it brings the ball
  taps: number[]
  stroke: number
  drawn: string
  left: number | null // the walk's left end, as last seen
  below: number // rows of the region under the anchor's line
  idle: number // ticks since the person last did something
  rest: number // ticks since Claude last worked
  calm: number // ticks since there was anything to move for
  dish: number // what it eats
  last: Act // its last break
  isSeen: boolean // the window has the focus
  lines: string[] // the text behind it, to notice scrolling
  point: { x: number; y: number; at: number } | null
  house: House | null
}

/** The walk, in cells; `edge` and `columns` are the message box's own. */
type Ground = { left: number; top: number; room: number; edge: number; columns: number }

const pets = new WeakMap<object, Pet>()

const GRAVITY = 1.1
/** Ticks it goes on after the last touch when the window is in the background. */
const CALM = 250
/** Half ticks without a key until it takes the writing for finished. */
const QUIET = 40
/** Ticks without a sign of the person until it goes to bed: two minutes. */
const IDLE = 3000
/** The same while Claude works: then it takes the work home, after three. */
const LATE = 4500

const rnd = (from: number, to: number) => from + Math.floor(Math.random() * (to - from + 1))
const pick = <T,>(list: readonly T[]) => list[rnd(0, list.length - 1)]!
const clamp = (n: number, from: number, to: number) => Math.max(from, Math.min(to, n))

/** Where on a shape's top edge the figure has room for itself, in cells. */
const walkOn = (b: Beneath, shapes: readonly Beneath[], columns: number) => {
  const from = Math.max(0, b.x)
  const to = Math.min(columns, b.x + b.columns)
  const none = { shape: b, left: from, right: from }
  if (b.y < TALL) return none
  const blocks = shapes
    .filter(o => o !== b && o.y < b.y - 0.2 && o.y + o.rows > b.y - TALL + 0.3)
    // The figure passes behind a small button, unless it stands at an end.
    .filter(o => o.columns > 8 || o.x <= from + 1 || o.x + o.columns >= to - 1)
    .sort((a, c) => a.x - c.x)
  let best = none
  let free = from
  for (const o of [...blocks, { x: to, columns: 0 }]) {
    const end = Math.min(o.x, to)
    if (end - free > best.right - best.left) best = { shape: b, left: free, right: end }
    free = Math.max(free, o.x + o.columns)
  }
  return best
}

/**
 * What it walks on: the message box, or a card on top of it that is about as
 * wide. A chip or a line of text above the box only takes room away. `null`
 * where nothing holds it.
 */
const groundOf = (surface: Surface, pet: Pet): Ground | null => {
  const shapes = surface.beneath.filter(b => b.kind === 'interface')
  if (shapes.length === 0) {
    // Not told, or not yet: after a second it trusts the anchor's line.
    if (pet.clock < 25) return null
    const columns = Math.min(60, surface.columns)
    const edge = surface.columns - columns
    return groundAt(edge, surface.columns, surface.rows - pet.below, edge, columns)
  }
  const wide = shapes.filter(b => b.columns > 12)
  // Past the box's foot the whole width is reported as one shape: no ground.
  const real = wide.filter(b => !(
    b.x < 0.1 && b.columns > surface.columns - 0.2 && wide.some(o => Math.abs(o.y + o.rows - b.y) < 0.1)
  ))
  const box = [...real].sort((a, b) => b.columns - a.columns || b.y - a.y)[0]
  if (!box) return null
  const walks = real.sort((a, b) => a.y - b.y).map(b => walkOn(b, shapes, surface.columns))
  const size = (w: { left: number; right: number }) => w.right - w.left
  const walk = walks.find(w => size(w) >= box.columns * 0.6) ??
    walks.reduce((a, b) => (size(b) > size(a) ? b : a))
  if (size(walk) < WIDTH * PW + 4) return null
  return groundAt(walk.left, walk.right, walk.shape.y, box.x, box.columns)
}

/** The box's corners are round: the feet stay on its straight part. */
const groundAt = (from: number, to: number, top: number, edge: number, columns: number): Ground => ({
  left: from + 1.5,
  top,
  room: Math.max(0, Math.floor((to - from - 3) / PW) - WIDTH),
  edge,
  columns,
})

/** The ground moved under it: everything stays where it is on the screen. */
const settle = (pet: Pet, ground: Ground) => {
  if (pet.left === null) pet.x = clamp(pet.x, 0, ground.room)
  else if (pet.left !== ground.left) {
    const by = Math.round((pet.left - ground.left) / PW)
    pet.x += by
    pet.target += by
    pet.home += by
    pet.menu += by
    if (pet.ball) pet.ball.x += by
    if (pet.snowman) pet.snowman.x += by
    if (pet.house) pet.house.x += by
    for (const bit of pet.bits) bit.x += by
  }
  pet.left = ground.left
}

/** How much written text something would stand in front of at `x`. */
const covered = (surface: Surface, ground: Ground, x: number, wide = WIDTH, tall = HAT_TOP) => {
  const from = ground.left + x * PW
  const to = from + wide * PW
  const high = ground.top - tall * PH
  let sum = 0
  for (const b of surface.beneath) {
    if (b.kind !== 'conversation') continue
    const w = Math.min(to, b.x + b.columns) - Math.max(from, b.x)
    const h = Math.min(ground.top, b.y + b.rows) - Math.max(high, b.y)
    if (w > 0 && h > 0) sum += w * h
  }
  return sum
}

const start = (pet: Pet, act: Act, length: number) => {
  pet.act = act
  pet.t = 0
  pet.length = length
}

const goTo = (pet: Pet, target: number, isRun: boolean) => {
  pet.target = target
  pet.isMirrored = target > pet.x
  start(pet, isRun ? 'run' : 'walk', 9999)
}

/** How long a break takes, in half ticks: whole rounds of `ROUND`. */
const ROUND = 34
const LIGHTING = 12
const BREAKS = {
  smoke: () => LIGHTING + ROUND * rnd(2, 4) + 8,
  coffee: () => ROUND * 3 + 10,
  beer: () => ROUND * 4 + 24,
  eat: () => ROUND * BITES + 12,
}
type Break = keyof typeof BREAKS
const isBreak = (act: Act): act is Break => act in BREAKS
/** Rows of the open laptop's lid. */
const LID = 5
/** Half ticks to shut it. */
const FOLD = 8
const takeBreak = (pet: Pet, act: Break) => {
  pet.dish = rnd(0, DISHES.length - 1)
  start(pet, act, BREAKS[act]())
}
/** Where in a round of the cigarette it is; the first 9 are a drag. */
const puffing = (pet: Pet) => (pet.t < LIGHTING ? -1 : (pet.t - LIGHTING) % ROUND)

const isArriving = (pet: Pet) => pet.act === 'drop' || pet.act === 'splat' || pet.act === 'tada'
const isAtHome = (pet: Pet) => pet.act === 'enter' || pet.act === 'home' || pet.act === 'leave'

const puff = (pet: Pet, x: number, vx: number, vy = 1) =>
  pet.bits.push({ art: 'snow', x, y: 1, vx, vy, fall: 0.25, life: 8 })

/** Where it stands to be right above the caret. */
const besideCaret = (pet: Pet, ground: Ground) =>
  clamp(
    Math.round((ground.edge + (pet.typed?.column ?? 0) - ground.left) / PW - WIDTH / 2),
    0,
    ground.room,
  )

/** Nobody is there: a house comes out of the ground where it hides the least. */
const goToBed = (pet: Pet, surface: Surface, ground: Ground) => {
  if (pet.ball) {
    for (const side of [-1, 1]) puff(pet, pet.ball.x + 3, side * 0.6)
    pet.ball = null
  }
  const free = ground.room + WIDTH - HOUSE_W
  // No room for a house: it sleeps where it stands.
  if (free < 0) return start(pet, 'sleep', rnd(110, 220))
  const above = surface.beneath.filter(b => b.kind === 'interface' && b.y < ground.top - 0.2)
  const high = ground.top - HOUSE_H * PH
  const spots = Array.from({ length: 33 }, (_, i) => Math.round((free * i) / 32)).map(x => {
    const from = ground.left + x * PW
    const isCut = above.some(
      b => b.x < from + HOUSE_W * PW && b.x + b.columns > from && b.y + b.rows > high,
    )
    return { x, cost: covered(surface, ground, x, HOUSE_W, HOUSE_H) + (isCut ? 1000 : 0) }
  })
  const least = Math.min(...spots.map(s => s.cost))
  const way = (s: { x: number }) => Math.abs(s.x + DOORSTEP - pet.x)
  const { x } = spots.filter(s => s.cost <= least + 0.5).reduce((a, b) => (way(b) < way(a) ? b : a))
  pet.house = { x, grown: 0, lamps: [], lit: 0, dark: 0, isBreak: false }
  if (pet.snowman) pet.snowman.age = Math.max(pet.snowman.age, 370)
  start(pet, 'homeward', Infinity)
}

const byOdds = (odds: readonly (readonly [Act, number])[]) => {
  let left = Math.random() * odds.reduce((sum, [, n]) => sum + n, 0)
  return odds.find(([, n]) => (left -= n) < 0)?.[0] ?? 'look'
}

/** Claude works: so does it, with a break after every little while. */
const work = (pet: Pet, away: number | undefined) => {
  if (pet.act !== 'code') return start(pet, 'code', rnd(70, 140))
  const hour = new Date().getHours()
  const odds: [Act, number][] = [
    ['eat', 16], ['coffee', 15], ['smoke', 15], ['beer', hour >= 18 || hour < 5 ? 18 : 9],
    ['bug', 11], ['dance', 5], ['sleep', 4], ['walk', away === undefined ? 0 : 6],
  ]
  // Never the same twice in a row.
  const act = byOdds(odds.filter(([a]) => a !== pet.last))
  pet.last = act
  if (isBreak(act)) return takeBreak(pet, act)
  if (act === 'walk') return goTo(pet, away!, false)
  start(pet, act, act === 'bug' ? 84 : act === 'dance' ? 36 : 90)
}

/** The next thing to do, picked by chance. */
const choose = (pet: Pet, surface: Surface, ground: Ground) => {
  if (pet.quiet < QUIET) return start(pet, 'follow', 9999)
  if (pet.idle >= (pet.isWorking ? LATE : IDLE)) return goToBed(pet, surface, ground)

  // The whole walk, looked over in even steps: the places with the least text.
  const spots = Array.from({ length: 33 }, (_, i) => Math.round((ground.room * i) / 32))
    .map(x => ({ x, cover: covered(surface, ground, x) }))
  const least = Math.min(...spots.map(s => s.cover))
  const open = spots.filter(s => s.cover <= least + 0.5)
  const away = open.filter(s => Math.abs(s.x - pet.x) > 12)
  const spot = away[rnd(0, away.length - 1)]

  if (pet.ball) {
    const isNear = Math.abs(pet.ball.x + 3 - pet.x - WIDTH / 2) < 24
    if (!isNear) return start(pet, 'fetch', 9999)
    const chance = Math.random()
    if (chance < 0.35) return start(pet, 'beg', 30)
    if (chance < 0.85) {
      // It kicks the ball to where there is room, and runs.
      const way = pet.x + WIDTH / 2 > ground.room / 2 ? -1 : 1
      pet.ball.vx = way * rnd(5, 11)
      pet.ball.vy = rnd(5, 10)
      pet.home = clamp(pet.x + rnd(-60, 60), 0, ground.room)
      return start(pet, 'fetch', 9999)
    }
  }

  // Off the text, if there is a freer place to stand.
  if (covered(surface, ground, pet.x) > least + 0.5) {
    const near = spot ?? open[0]
    if (near && near.x !== pet.x) return goTo(pet, near.x, true)
  }
  if (pet.isWorking) return work(pet, spot?.x)
  // Long enough in one place, whatever chance says.
  if (pet.still > 300 && spot) return goTo(pet, spot.x, false)
  if (pet.act !== 'idle' && Math.random() < 0.7) return start(pet, 'idle', rnd(10, 35))

  if (!pet.ball && Math.random() < 0.05) return takeOut(pet)
  const odds: [Act, number][] = [
    ['walk', 34], ['run', 6], ['look', 12], ['jump', 9], ['wave', 8],
    ['sit', 8], ['sleep', 7], ['snowball', 8], ['dance', 8], ['snowman', pet.snowman || ground.room < 60 ? 0 : 6],
    ['flakes', 7], ['twirl', 4],
    ['smoke', 15], ['coffee', 13], ['beer', 13], ['eat', 15],
  ]
  const act = byOdds(odds)
  if (isBreak(act)) return takeBreak(pet, act)

  if (act === 'walk' || act === 'run') {
    return spot ? goTo(pet, spot.x, act === 'run') : start(pet, 'look', 30)
  }
  if (act === 'snowman') {
    // It is built on the side the figure looks to, where there is room.
    if (pet.x < 14) pet.isMirrored = true
    if (pet.x > ground.room - 14) pet.isMirrored = false
  }
  const ticks: Partial<Record<Act, number>> = {
    look: rnd(24, 44), jump: rnd(1, 3) * 10, wave: 28, sit: rnd(50, 110), sleep: rnd(110, 220),
    snowball: 34, dance: rnd(3, 6) * 12, snowman: 64, flakes: rnd(60, 100),
  }
  start(pet, act, ticks[act] ?? 20)
}

/** The message box changed. */
const hear = (pet: Pet, typed: Typed) => {
  const last = pet.typed
  pet.typed = typed
  // The first answer tells how things stand, not that somebody types.
  if (!last || (last.length === typed.length && last.cursor === typed.cursor)) return
  if (typed.length === 0) {
    // Sent, or only out of the app's sight for a moment: `live` waits a little.
    pet.quiet = QUIET
    if (last.length > 3) pet.gone = { typed: last, age: 0 }
    return
  }
  const { gone } = pet
  pet.gone = null
  if (gone && gone.typed.length === typed.length && gone.typed.cursor === typed.cursor) return
  const isNews = pet.quiet >= QUIET && pet.act !== 'read'
  pet.quiet = 0
  pet.idle = 0
  pet.isDeleting = typed.length < last.length
  if (isAtHome(pet) || isArriving(pet) || pet.act === 'follow' || pet.act === 'notice') return
  if (pet.ball) pet.ball.isCarried = false
  if (isNews) start(pet, 'notice', 7)
  else start(pet, 'follow', 9999)
}

const takeOut = (pet: Pet) => {
  const way = pet.isMirrored ? 1 : -1
  pet.ball = {
    x: pet.x + WIDTH / 2 + way * 14 - 3, y: 12, vx: way * 1.5, vy: 5, age: 0, isCarried: false,
  }
  pet.home = pet.x
  start(pet, 'beg', 40)
}

/** A click on it. */
const tap = (pet: Pet) => {
  const isDouble = pet.clock - (pet.taps.at(-1) ?? -99) < 12
  pet.taps = [...pet.taps.filter(at => pet.clock - at < 100), pet.clock]
  if (pet.taps.length >= 6) {
    pet.taps = []
    return start(pet, 'sulk', 70)
  }
  if (isDouble && !pet.ball) return takeOut(pet)
  const act = pick(['love', 'love', 'jump', 'twirl', 'wave', 'smoke', 'coffee', 'beer', 'eat'] as const)
  if (isBreak(act)) return takeBreak(pet, act)
  start(pet, act, act === 'jump' ? 20 : 28)
}

/**
 * Whether the person did this. A pointer lying still is reported too, once
 * something is drawn under it.
 */
const isTouch = (pet: Pet, event: ClientPointerEvent) => {
  if (event.type === 'down') return true
  if (event.type !== 'move') return false
  const last = pet.point
  const { x, y } = event.fine ?? event
  pet.point = { x, y, at: pet.clock }
  return last !== null && pet.clock - last.at < 25 && Math.hypot(x - last.x, y - last.y) > 0.05
}

/** Whether most of the text behind it is another now: the person scrolls. */
const isScrolled = (pet: Pet, surface: Surface) => {
  const lines = surface.beneath
    .filter(b => b.kind === 'conversation')
    .map(b => `${b.x} ${b.y} ${b.columns} ${b.rows}`)
  const last = pet.lines
  pet.lines = lines
  // While Claude writes, the text moves without the person.
  if (pet.rest < 60 || last.length < 2 || lines.length < 2) return false
  return lines.filter(line => last.includes(line)).length * 2 < Math.min(lines.length, last.length)
}

/** Asks about the message box, and tells what it wears if that is news. */
const ask = (surface: Surface, pet: Pet, ground: Ground, isNews = false) => {
  pet.askIn = pet.quiet < QUIET ? 4 : 12
  surface.post({
    columns: ground.columns, length: pet.typed?.length ?? -1, cursor: pet.typed?.cursor ?? -1,
    isWorking: pet.isWorking, opens: pet.opens ?? -1, isLanded: pet.isLanded,
    ...isNews && { outfit: pet.outfit },
  })
}

/** Opens the wardrobe on the side that has room for it. */
const openMenu = (pet: Pet, ground: Ground) => {
  const right = pet.x + WIDTH + 5
  const left = pet.x - 5 - MENU_W
  const end = ground.room + WIDTH - MENU_W
  pet.menu = right <= end ? right : left >= 0 ? left : clamp(right, 0, Math.max(0, end))
  pet.isMirrored = pet.menu > pet.x
  if (pet.ball) pet.ball.isCarried = false
  pet.isCalled = false
  start(pet, 'dress', OPEN)
}

/** A click into the wardrobe. */
const wear = (pet: Pet, x: number, y: number) => {
  // The corner is easier to hit than the little cross in it.
  if (x >= OUT.x - 3 && y > OUT.top - OUT.tall - 2) {
    start(pet, 'idle', 12)
    return false
  }
  const found = MENU.find(c => x >= c.x && x < c.x + CELL_W && y <= c.top && y > c.top - CELL_H)
  if (!found) return false
  pet.outfit = toOutfit({ ...pet.outfit, [found.kind]: found.value })
  start(pet, 'dress', OPEN)
  return true
}

const onPointer = (surface: Surface, event: ClientPointerEvent) => {
  const pet = pets.get(surface)
  if (!pet) return
  if (isTouch(pet, event)) pet.idle = pet.calm = 0
  const ground = groundOf(surface, pet)
  if (!ground) return
  settle(pet, ground)
  // Behind the door it wakes by itself, and an entrance is not to be spoiled.
  if (isAtHome(pet) || isArriving(pet)) return

  const x = ((event.fine?.x ?? event.x + 0.5) - ground.left) / PW
  const y = (ground.top - (event.fine?.y ?? event.y + 0.5)) / PH
  const isDressing = pet.act === 'dress'
  // A press is the whole click. The app may never tell of its end, and nothing
  // here waits for it.
  if (event.type === 'down') {
    const { ball } = pet
    if (isDressing && x >= pet.menu && x < pet.menu + MENU_W && y >= 0 && y <= MENU_H + 2) {
      if (wear(pet, x - pet.menu, y - 2)) ask(surface, pet, ground, true)
    } else if (ball && Math.abs(x - ball.x - 3) < 7 && Math.abs(y - ball.y - 3) < 7) {
      ball.isCarried = false
      ball.vx = x < ball.x + 3 ? 2 : -2
      ball.vy = 9
    } else {
      // Running, it is already elsewhere than where the person saw it.
      const near = pet.act === 'run' ? 9 : 4
      if (x < pet.x - near || x > pet.x + WIDTH + near || y < -near || y > HAT_TOP + near) return
      if (event.button !== 'right') tap(pet)
      else if (isDressing) start(pet, 'idle', 12)
      else openMenu(pet, ground)
    }
  } else if (event.type === 'move' && isDressing) {
    // It stays open while somebody looks through it.
    pet.length = pet.t + OPEN
  } else if (event.type === 'move') {
    // Stroked: the pointer goes to and fro over it.
    pet.stroke++
    if (pet.stroke > 26) {
      pet.stroke = 0
      start(pet, 'love', 34)
    }
  } else if (event.type === 'enter' && pet.act === 'sleep') {
    start(pet, 'notice', 12)
  }
  paint(surface, pet)
}

/** Bounces a thing off the ground and the walk's ends. */
const bounce = (thing: Thing, right: number, high: number, spring: number) => {
  thing.x += thing.vx
  thing.y += thing.vy
  thing.vy -= GRAVITY
  if (thing.x < 0 || thing.x > right) {
    thing.x = clamp(thing.x, 0, right)
    thing.vx *= -0.7
  }
  if (thing.y > high) {
    thing.y = high
    thing.vy = -Math.abs(thing.vy) * 0.4
  }
  if (thing.y > 0 || thing.vy > 0) return
  const bump = -thing.vy
  thing.y = 0
  thing.vy = bump > 3 ? bump * spring : 0
  thing.vx *= 0.75
}

/** Every tick: the ball. */
const roll = (pet: Pet, ground: Ground) => {
  const { ball } = pet
  if (!ball || ball.isCarried) return
  bounce(ball, ground.room + WIDTH - BALL_SIZE, Math.max(0, ground.top / PH - BALL_SIZE), 0.6)
  if (Math.abs(ball.vx) < 0.15) ball.vx = 0
}

/** Every tick of a new chat's first second: it drops, faster and faster. */
const drop = (pet: Pet, surface: Surface, ground: Ground) => {
  if (pet.y === null) {
    pet.y = ground.top / PH
    pet.x = Math.round(ground.room * rnd(30, 70) / 100)
  }
  pet.vy = Math.min(24, pet.vy + 1.1)
  pet.y -= pet.vy
  if (pet.y > 0) return
  pet.y = 0
  pet.isLanded = true
  start(pet, 'splat', FLOORED)
  for (let i = 0; i < 14; i++) {
    const side = i % 2 ? 1 : -1
    pet.bits.push({
      art: 'snow', x: pet.x + WIDTH / 2 + side * rnd(8, 16), y: 2, vx: side * rnd(6, 34) / 10, vy: rnd(8, 34) / 10,
      fall: 0.25, life: rnd(10, 20), mark: pick(['w', 'G', 'w', 'o']),
    })
  }
  // From here on it needs no more of the sky.
  ask(surface, pet, ground)
}

/** Steps toward `target` and says whether it is there. */
const approach = (pet: Pet, target: number, pace: number) => {
  const way = target - pet.x
  if (way === 0) return true
  pet.isMirrored = way > 0
  pet.x += Math.sign(way) * Math.min(pace, Math.abs(way))
  if (pace > 2 && pet.t % 3 === 0) puff(pet, pet.x + WIDTH / 2 - Math.sign(way) * 9, -Math.sign(way) * 0.5)
  return pet.x === target
}

const hop = (t: number) => [0, 2, 5, 7, 8, 8, 7, 5, 2, 0][t % 10]!

/** Every second tick: what it does by itself. */
const live = (pet: Pet, surface: Surface, ground: Ground) => {
  const from = pet.x
  pet.t++
  pet.quiet++
  pet.stroke *= 0.93
  pet.blink = pet.blink <= -2 ? rnd(25, 80) : pet.blink - 1
  const { house } = pet
  if (house) {
    const isUsed = pet.act === 'homeward' || isAtHome(pet) || (house.isBreak && isBreak(pet.act))
    house.grown = Math.min(HOUSE_H, house.grown + (isUsed ? 3 : -2))
    if (!isUsed) house.lamps = []
    if (house.grown <= 0) pet.house = null
    if (isAtHome(pet)) {
      house.x = clamp(house.x, 0, Math.max(0, ground.room + WIDTH - HOUSE_W))
      pet.x = house.x + DOORSTEP
    }
    const lamp = house.lamps[0]
    house.lit = lamp ? house.lit + 1 : 0
    if (lamp && --lamp[1] <= 0) {
      house.lamps.shift()
      house.lit = 0
    }
  }
  if (!isAtHome(pet)) {
    pet.x = Math.round(pet.x)
    // Something took its place: it runs to where there is room.
    const inside = clamp(pet.x, 0, ground.room)
    if (isArriving(pet)) pet.x = inside
    else if (pet.x !== inside && pet.act !== 'run') {
      if (pet.ball) pet.ball.isCarried = false
      goTo(pet, inside, true)
    }
  }
  if (pet.gone && ++pet.gone.age > 6) {
    pet.gone = null
    pet.idle = 0
    if (!isAtHome(pet) && !isArriving(pet) && pet.act !== 'dress') start(pet, 'cheer', 30)
  }
  if (pet.isCalled) {
    // Out of bed for it, and not before the command has left the message box.
    pet.idle = pet.calm = 0
    if (!isAtHome(pet) && !isArriving(pet) && !pet.gone && pet.quiet >= QUIET) openMenu(pet, ground)
  }
  pet.target = clamp(pet.target, 0, ground.room)
  const middle = pet.x + WIDTH / 2
  const ball = pet.ball
  const sky = (art: Bit['art'], x: number, y: number, vx: number, vy: number, life: number, mark?: string) =>
    pet.bits.push({ art, x: middle + x, y, vx, vy, fall: 0, life, mark })

  if (house?.isBreak && isBreak(pet.act)) {
    if (pet.idle < IDLE) house.isBreak = false
    else if (pet.t >= pet.length) {
      house.isBreak = false
      start(pet, 'enter', 24)
    }
  }

  switch (pet.act) {
    case 'walk':
    case 'run':
      if (approach(pet, pet.target, pet.x < 0 || pet.x > ground.room ? 10 : pet.act === 'run' ? 3 : 1)) {
        pet.length = 0
      }
      break
    case 'follow': {
      const target = besideCaret(pet, ground)
      const way = Math.abs(target - pet.x)
      // Far off it runs; along with the writing it steps.
      pet.pace = Math.min(way, clamp(Math.ceil(way / 4), 1, 16))
      approach(pet, target, pet.pace)
      if (pet.quiet >= QUIET) start(pet, 'read', 70)
      break
    }
    case 'homeward': {
      if (!house || pet.idle < IDLE) { start(pet, 'look', 24); break }
      const target = house.x + DOORSTEP
      pet.pace = Math.abs(target - pet.x)
      if (approach(pet, target, pet.pace > 60 ? 2 : 1) && house.grown === HOUSE_H) start(pet, 'enter', 24)
      break
    }
    case 'enter':
      if (pet.t < pet.length || !house) break
      // Light below, then up in the bedroom, then none. With work to do it
      // sits by the window instead, and only nods off in between.
      house.lamps = pet.isWorking ? [['down', 26], ['desk', rnd(200, 340)]] : [['down', 44], ['up', 34]]
      house.dark = pet.isWorking ? rnd(45, 110) : rnd(350, 900)
      start(pet, 'home', Infinity)
      break
    case 'home':
      if (!house) { pet.length = 0; break }
      if (pet.idle < IDLE) {
        // Somebody is back. Whoever types is not kept waiting.
        if (house.lamps[0]?.[0] !== 'down') house.lit = 0
        house.lamps = [['down', Infinity]]
        start(pet, 'leave', pet.quiet < QUIET ? 17 : 30)
      } else if (house.lamps.length === 0 && --house.dark <= 0) {
        // Once in a while it gets up in the night.
        house.dark = pet.isWorking ? rnd(45, 110) : rnd(350, 900)
        if (Math.random() < (pet.isWorking ? 0.6 : 0.35)) {
          // Cannot sleep, or has earned it: out for a moment.
          house.isBreak = true
          house.lamps = [['down', Infinity]]
          start(pet, 'leave', 34)
        } else if (pet.isWorking) house.lamps = [['down', 20], ['desk', rnd(200, 340)]]
        else house.lamps = pick([[['up', 26]], [['up', 16], ['down', 40], ['up', 14]]])
      }
      break
    case 'leave':
      if (pet.t < pet.length) break
      if (pet.quiet < QUIET) {
        // The way out does not count: it still runs all the way.
        pet.quiet = 0
        start(pet, 'notice', 7)
      } else if (house?.isBreak && pet.idle >= IDLE) {
        takeBreak(pet, pick(['smoke', 'smoke', 'beer', pet.isWorking ? 'coffee' : 'smoke', 'eat'] as const))
      }
      else start(pet, 'wave', 28)
      break
    case 'smoke': {
      const way = pet.isMirrored ? 1 : -1
      const round = puffing(pet)
      const smoke = (x: number, y: number, vx: number, vy: number, life: number, mark?: string) =>
        pet.bits.push({ art: 'smoke', x: middle + way * x, y, vx: way * vx, vy, fall: 0, life, mark })
      const isDone = pet.t > pet.length - 8
      // A thin thread from the tip, all the time.
      if (pet.t > 8 && !isDone && pet.t % 4 === 0) {
        smoke(round < 9 ? 14 : 16, round < 9 ? 12 : 10, rnd(-2, 2) / 20, 0.5, 26, 'G')
      }
      // Out it comes: a cloud, or every other time rings.
      const isRings = Math.floor((pet.t - LIGHTING) / ROUND) % 2 === 1
      if (isRings && (round === 13 || round === 18 || round === 23)) {
        pet.bits.push({ art: 'ring', x: middle + way * 11 - 2, y: 12, vx: way * 0.75, vy: 0.28, fall: 0, life: 32 })
      } else if (!isRings && round > 11 && round < 20) {
        smoke(9 + rnd(0, 2), 11 + rnd(-1, 1), rnd(6, 13) / 10, rnd(1, 5) / 10, rnd(16, 26))
      }
      if (pet.t === pet.length - 7) {
        pet.bits.push({
          art: 'snow', x: middle + way * 15, y: 10, vx: way * 2.4, vy: 1.8, fall: 0.25, life: 30, mark: 'W',
        })
      }
      break
    }
    case 'eat':
      // Crumbs.
      if (pet.t % ROUND === 14) {
        const way = pet.isMirrored ? 1 : -1
        for (const [vx, vy] of [[0.3, 1], [0.9, 1.6], [1.4, 0.8]] as const) {
          pet.bits.push({ art: 'snow', x: middle + way * 9, y: 13, vx: way * vx, vy, fall: 0.25, life: 14, mark: 'T' })
        }
      }
      break
    case 'code':
    case 'bug':
      // Claude is done: shut it, and jump for joy.
      if (!pet.isWorking) {
        pet.length = Math.min(pet.length, pet.t + FOLD)
        if (pet.t >= pet.length) start(pet, 'jump', 20)
      }
      if (pet.act === 'bug' && pet.t > 10 && pet.t < 58 && pet.t % 3 === 0) {
        sky('smoke', rnd(-6, 4), 9, rnd(-3, 3) / 10, rnd(5, 9) / 10, rnd(16, 26))
      }
      break
    case 'coffee':
      if (pet.t % 5 === 0 && pet.t < pet.length - 8) {
        const isSip = pet.t % ROUND > 11 && pet.t % ROUND < 23
        const x = middle + (pet.isMirrored ? 1 : -1) * (isSip ? 10 : 12)
        pet.bits.push({
          art: 'smoke', x, y: isSip ? 15 : 12, vx: rnd(-2, 2) / 20, vy: 0.45, fall: 0, life: 18, mark: 'G',
        })
      }
      break
    case 'beer':
      // The last of it comes back up.
      if (pet.t === pet.length - 18) {
        for (const x of [9, 11, 12]) {
          const way = pet.isMirrored ? 1 : -1
          pet.bits.push({ art: 'smoke', x: middle + way * x, y: 12, vx: way * 0.5, vy: 0.5, fall: 0, life: 12, mark: 'w' })
        }
      }
      break
    case 'jump':
      if (pet.t % 10 === 0) for (const side of [-1, 1]) puff(pet, middle + side * 9, side * 0.8)
      break
    case 'sleep':
      if (pet.t > 12 && pet.t % 16 === 0) sky('z', pet.isMirrored ? 8 : -10, 16, 0.15, 0.55, 24)
      break
    case 'dance':
      if (pet.t % 12 === 3) sky('note', rnd(-13, 11), 26, 0.2, 0.5, 16)
      break
    case 'love':
      if (pet.t % 5 === 1) sky('heart', rnd(-12, 10), 24, 0, 0.7, 15)
      break
    case 'cheer':
      if (pet.t % 2 === 0 && pet.t < 20) {
        pet.bits.push({
          art: 'snow', x: middle + rnd(-6, 6), y: 26, vx: rnd(-10, 10) / 6, vy: rnd(15, 28) / 10,
          fall: 0.3, life: 18, mark: pick(['y', 'r', 'l', 'e']),
        })
      }
      break
    case 'flakes':
      if (pet.t < pet.length - 24 && pet.t % 4 === 0) sky('snow', rnd(-20, 20), 42, rnd(-1, 1) * 0.2, -1.2, 40)
      break
    case 'snowball':
      if (pet.t === 16) {
        const way = pet.isMirrored ? 1 : -1
        pet.bits.push({
          art: 'snow', x: middle + way * 10, y: 16, vx: way * 2.6, vy: 2, fall: 0.22, life: 40,
        })
      }
      break
    case 'snowman':
      if (pet.t === 12) pet.snowman = { x: pet.x + (pet.isMirrored ? WIDTH + 2 : -10), age: 0 }
      break
    case 'twirl':
      if (pet.t % 3 === 0) pet.isMirrored = !pet.isMirrored
      break
    case 'splat':
      if (pet.t >= pet.length) start(pet, 'tada', TADA)
      break
    case 'tada':
      if (pet.t > 2 && pet.t < 13 && pet.t % 2 === 0) pet.isMirrored = !pet.isMirrored
      if (pet.t === 14 || pet.t === 17) {
        // Two party poppers, one at each side.
        for (let i = 0; i < 18; i++) {
          const side = i % 2 ? 1 : -1
          pet.bits.push({
            art: 'snow', x: middle + side * 15, y: 6, vx: side * rnd(-8, 16) / 10, vy: rnd(24, 46) / 10,
            fall: 0.24, life: rnd(20, 32), mark: pick(['y', 'r', 'l', 'e', '4', 'o']),
          })
        }
      }
      break
    case 'beg':
      if (ball) pet.isMirrored = ball.x + 3 > middle
      break
    case 'fetch': {
      if (!ball) { pet.length = 0; break }
      const way = ball.x + 3 - middle
      if (Math.abs(way) <= 14 && ball.y < 14) {
        ball.isCarried = true
        start(pet, 'carry', 9999)
      } else {
        approach(pet, clamp(Math.round(pet.x + way), 0, ground.room), 4)
        // Out of reach above it: it waits below.
        if (Math.abs(way) <= 14) pet.t = 0
      }
      break
    }
    case 'carry':
      if (!ball) { pet.length = 0; break }
      if (approach(pet, clamp(pet.home, 0, ground.room), 3)) {
        const way = pet.isMirrored ? 1 : -1
        Object.assign(ball, { isCarried: false, vx: way * 1.5, vy: 4 })
        start(pet, 'beg', 60)
      }
      break
  }

  if (ball) {
    ball.age++
    if (ball.isCarried) {
      ball.x = pet.isMirrored ? pet.x + WIDTH - 1 : pet.x - BALL_SIZE + 1
      ball.y = 9
      ball.vx = ball.vy = 0
    }
    // Nobody plays any more.
    if (ball.age > 700 && !ball.isCarried) {
      for (const side of [-1, 1]) puff(pet, ball.x + 3, side * 0.6)
      pet.ball = null
    }
  }
  for (const bit of pet.bits) {
    bit.x += bit.vx
    bit.y += bit.vy
    bit.vy -= bit.fall
    bit.life--
  }
  pet.bits = pet.bits.filter(bit => bit.life > 0 && bit.y >= 0)
  if (pet.snowman && ++pet.snowman.age > 420) pet.snowman = null

  pet.still = pet.x === from ? pet.still + 1 : 0
  if (pet.t >= pet.length) choose(pet, surface, ground)
}

/** A frame like the last one is not drawn again: standing still costs nothing. */
const paint = (surface: Surface, pet: Pet) => {
  const next = JSON.stringify(draw(pet))
  if (next === pet.drawn) return
  pet.drawn = next
  surface.setState((surface.state ?? 0) + 1)
}

const tick = (surface: Surface) => {
  const pet = pets.get(surface)
  if (!pet || surface.rows === 0 || surface.isMotionReduced) return
  pet.idle++
  pet.rest = pet.isWorking ? 0 : pet.rest + 1
  pet.calm = pet.isWorking ? 0 : pet.calm + 1
  if (surface.isWindowFocused && !pet.isSeen) pet.idle = 0
  pet.isSeen = surface.isWindowFocused
  // Nobody is looking: rest, but not halfway to bed, and not while there is
  // work to do.
  if (!pet.isSeen && !pet.house && !isArriving(pet) && pet.idle < IDLE && pet.calm > CALM) return

  pet.clock++
  const ground = groundOf(surface, pet)
  if (!ground) return
  settle(pet, ground)
  if (--pet.askIn <= 0 && pet.isSeen) {
    if (isScrolled(pet, surface)) pet.idle = 0
    ask(surface, pet, ground)
  }
  roll(pet, ground)
  const isDropping = pet.act === 'drop'
  if (isDropping) drop(pet, surface, ground)
  const isHalf = pet.clock % 2 === 0
  if (isHalf) live(pet, surface, ground)
  if (isHalf || pet.ball || isDropping) paint(surface, pet)
}

/** Its hat, as small as it is behind a window. */
const CAP: Record<Outfit['hat'], string> = {
  none: 'o', beanie: '4', cap: '6', crown: 'O', tophat: '8', straw: 'S', headband: '1', headphones: 'l',
}

/** The house, with whatever light is on. */
const drawHouse = (pet: Pet, { x, grown, lamps, lit }: House, out: Rect[]) => {
  const put = (left: number, top: number, w: number, tall: number, mark: string) => {
    // It grows from the ground, and sinks back into it.
    const up = top - (HOUSE_H - grown)
    const cut = Math.min(tall, up)
    if (cut > 0) out.push([x + left, up, w, cut, mark])
  }
  // An old lamp: it flickers before it stays on.
  const room = lit === 1 || lit > 3 ? lamps[0]?.[0] : undefined
  const isDown = room === 'down'
  const isUp = room === 'up'
  const isDesk = room === 'desk'
  // The screen flickers as the lines go by.
  const glow = isDesk ? ([0, 1, 1, 0, 1, 0, 0, 1][Math.floor(pet.t / 5) % 8] ? 'X' : 'x') : 'n'
  const { act, t } = pet
  const cap = CAP[pet.outfit.hat]
  const isInside = act === 'home' || (act === 'leave' && t < pet.length - 16)

  for (const [left, top, w, tall, mark] of HOUSE) put(left, top, w, tall, mark)

  // The bedroom, under the roof.
  put(18, 37, 8, 7, 'w')
  put(19, 36, 6, 5, isUp ? 'y' : 'n')
  if (isUp && isInside) {
    put(20, 34, 4, 1, cap)
    put(20, 33, 4, 2, 'o')
    put(20, 32, 1, 1, 'k')
    put(23, 32, 1, 1, 'k')
  }

  // The room beside the door.
  if (isDown) put(24, 20, 14, 14, 'm')
  put(25, 18, 12, 11, 'w')
  put(26, 17, 10, 9, isDown ? 'y' : glow)
  if (isDesk && isInside) {
    // By the window, the laptop before it.
    const nod = Math.floor(t / 3) % 2
    put(28, 17, 2, 1, cap)
    put(27, 16, 6, 3, cap)
    put(27, 13, 6, 5, 'o')
    put(29, 11, 1, 1, 'k')
    put(32, 11, 1, 1, 'k')
    put(33, 13, 3, 4, 'P')
    put(32 + nod, 9, 4 - nod, 1, 'Q')
  }
  if (isDown && isInside) {
    const step = [0, 1, 2, 3, 4, 4, 4, 3, 2, 1, 0, 0][Math.floor(t / 3) % 12]!
    put(29 + step - 1, 17, 2, 1, cap)
    put(26 + step, 16, 6, 3, cap)
    put(26 + step, 13, 6, 5, 'o')
    put(27 + step, 11, 1, 1, 'k')
    put(30 + step, 11, 1, 1, 'k')
  }
  put(31, 17, 1, 9, 'w')
  put(26, 12.5, 10, 1, 'w')
  put(24, 7, 14, 1, 'w')

  const isOpen = (act === 'enter' && t > 2 && t < 21) || (act === 'leave' && t > pet.length - 16)
  put(7, 19, 16, 19, 'q')
  if (isOpen) {
    put(8, 18, 14, 18, isDown ? 'y' : 'n')
    put(8, 18, 2, 18, 'v')
  } else {
    put(8, 18, 14, 18, 'v')
    put(10, 16, 10, 5, 'q')
    put(11, 15, 8, 3, isDown ? 'y' : glow)
    put(19, 8, 2, 2, 'c')
  }

  if (grown < HOUSE_H) return
  // Not by `room`: a lamp that flickers does not put anyone to sleep.
  if (lamps.length > 0) {
    // Smoke, as long as somebody is up.
    for (let i = 0; i < 3; i++) {
      const age = (Math.floor(t / 2) + i * 8) % 24
      const size = age < 8 ? 2 : 3
      out.push([x + 32 + Math.round(Math.sin(age / 4) * 2), 51 + age, size, size, 'g'])
    }
  } else if (act === 'home' && pet.isSeen) {
    // Few steps a second: a sleeper costs next to nothing.
    for (let i = 0; i < 2; i++) {
      const age = (Math.floor(t / 5) + i * 6) % 12
      for (const [rx, ry, w, tall, mark] of Z_RECTS) {
        out.push([x + 38 + Math.floor(age / 3) + rx, 34 + age * 2 - ry, w, tall, mark])
      }
    }
  }
}

const drawMenu = ({ menu, outfit, isMirrored }: Pet, out: Rect[]) => {
  const foot = 2
  out.push([menu, foot + MENU_H, MENU_W, MENU_H, 'A'], [menu + 1, foot + MENU_H - 1, MENU_W - 2, MENU_H - 2, 'B'])
  for (const [x, y, w, h, mark] of NAME) out.push([menu + PAD + 1 + x, foot + OUT.top - 1 - y, w, h, mark])
  out.push([menu + OUT.x, foot + OUT.top, OUT.wide, OUT.tall, 'H'])
  for (const [x, y, w, h, mark] of CROSS) out.push([menu + OUT.x + 2 + x, foot + OUT.top - 1 - y, w, h, mark])
  // A tip toward the one it belongs to.
  for (const i of [0, 1, 2]) out.push([isMirrored ? menu - i - 1 : menu + MENU_W + i, foot + 14 - i, 1, 5 - 2 * i, 'A'])
  for (const { kind, value, x, top, art, wide, tall } of MENU) {
    const isWorn = outfit[kind] === value
    out.push([menu + x + 1, foot + top - 1, CELL_W - 2, CELL_H - 2, isWorn ? 'E' : 'D'])
    const left = menu + x + Math.floor((CELL_W - wide) / 2)
    const high = foot + top - Math.floor((CELL_H - tall) / 2)
    for (const [rx, ry, w, h, mark] of art) out.push([left + rx, high - ry, w, h, mark])
  }
}

/** How wide and how tall it is just now, 1 being as ever. */
const squash = ({ act, t, length }: Pet): readonly [number, number] => {
  if (act === 'drop') return [0.9, 1.12]
  if (act === 'splat') return ([[1.25, 0.6], [1.05, 0.85], [1.2, 0.7], [1.45, 0.4]] as const)[t === 0 ? 0 : length - t] ?? [1, 1]
  if (act === 'tada') {
    return ([[1.15, 0.75], [1.25, 0.6], [0.85, 1.2], [0.9, 1.1]] as const)[t] ??
      ([[1.25, 0.7], [1.1, 0.88]] as const)[t - 13] ?? [1, 1]
  }
  return [1, 1]
}

/** Flat on the ground, its hat a little later, and stars around it. */
const drawFlat = (pet: Pet, out: Rect[]) => {
  const { t, outfit: { hat, face, neck } } = pet
  const px = Math.round(pet.x)
  if (neck === 'cape') out.push([px - 9, 3, 42, 3, '0'])
  for (const [x, y, w, h, mark] of FLAT_RECTS) out.push([px - 6 + x, FLAT.length - y, w, h, mark])
  if (face === 'glasses' || face === 'shades') out.push([px + 2, 4, 6, 2, '2'], [px + 17, 4, 6, 2, '2'], [px + 8, 4, 9, 1, '2'])
  if (face === 'moustache') out.push([px + 7, 3, 8, 1, '3'])
  if (neck !== 'none') out.push([px - 2, 1, 27, 1, '1'])
  const stars = [0, 1, 2].map(i => t * 0.45 + (i * Math.PI * 2) / 3)
  const star = (angle: number) => {
    const x = Math.round(px + 11 + Math.cos(angle) * 15)
    const y = Math.round(15 - Math.sin(angle) * 3)
    for (const [rx, ry, w, h, mark] of STAR_RECTS) out.push([x + rx, y - ry, w, h, mark])
  }
  // Those behind it first.
  if (t > 5) for (const angle of stars) if (Math.sin(angle) < 0) star(angle)
  if (hat !== 'none') {
    const { x: hatX, rows } = HAT_ART[hat]
    const high = [16, 12, 7, 2, 0, 1, 0][t] ?? 0
    for (const [x, y, w, h, mark] of HAT_RECTS[hat]) out.push([px + hatX + x, FLAT.length - 2 + rows.length + high - y, w, h, mark])
  }
  if (t > 5) for (const angle of stars) if (Math.sin(angle) >= 0) star(angle)
}

/** Rectangles of the whole scene: x from the walk's left end, y above ground. */
const draw = (pet: Pet): Rect[] => {
  const { act, t } = pet
  // Still above all that can be seen.
  if (act === 'drop' && pet.y === null) return []
  const out: Rect[] = []
  const lift = [0, 0, 0, 0]
  let up = 0 // the whole figure above its own ground
  let hips = LEGS
  let hat = 0
  let near = 0 // the arm on the side it looks to
  let far = 0
  let gaze = 0
  let down = 0 // the eyes, toward the message box
  let eyes: 'open' | 'shut' | 'glad' | 'wide' | 'none' = pet.blink <= 0 ? 'shut' : 'open'

  const stride = (isFast: boolean) => {
    const isEven = Math.floor(t / (isFast ? 1 : 3)) % 2 === 0
    lift[isEven ? 0 : 1] = 2
    lift[isEven ? 2 : 3] = 2
    if (isEven) up = isFast ? 2 : 1
    if (isFast) near = far = isEven ? 1 : -1
    gaze = -2
  }

  switch (act) {
    case 'walk':
      stride(false)
      break
    case 'run':
      stride(true)
      break
    case 'look':
      gaze = [-2, -2, 0, 2, 2, 0][Math.floor(t / 7) % 6]!
      break
    case 'jump':
      up = hop(t)
      near = far = up > 3 ? 3 : 0
      hat = up > 6 ? 1 : 0
      break
    case 'love':
      up = Math.floor(hop(t) / 2)
      near = far = 3
      eyes = 'glad'
      break
    case 'cheer':
      up = hop(t)
      near = far = 5
      eyes = 'glad'
      break
    case 'wave':
      near = 4 + (Math.floor(t / 3) % 2) * 2
      eyes = t % 14 > 9 ? 'glad' : eyes
      break
    case 'sit':
      hips = 1
      gaze = [0, -2, 0, 2][Math.floor(t / 14) % 4]!
      break
    case 'sleep':
      hips = 1
      eyes = t > 6 ? 'shut' : eyes
      hat = t > 6 && Math.floor(t / 10) % 2 === 0 ? -1 : 0
      break
    case 'snowball':
      // Down for the snow, up with it, throw, and look after it.
      if (t < 8) { hips = 2; near = -3 }
      else if (t < 16) near = 6
      else near = t < 20 ? -1 : 0
      gaze = -2
      break
    case 'dance': {
      const beat = Math.floor(t / 4) % 4
      up = beat % 2
      near = beat < 2 ? 4 : -2
      far = beat < 2 ? -2 : 4
      gaze = beat < 2 ? -2 : 2
      lift[beat < 2 ? 0 : 3] = 2
      eyes = 'glad'
      break
    }
    case 'snowman':
      gaze = -2
      if (t < 44) { hips = t % 8 < 4 ? 3 : 4; near = t % 8 < 4 ? -2 : 1 }
      else { near = far = 4; up = hop(t) > 4 ? 2 : 0; eyes = 'glad' }
      break
    case 'flakes':
      gaze = [-2, 0, 2, 0][Math.floor(t / 10) % 4]!
      near = far = t > 20 ? 2 : 0
      break
    case 'notice':
      up = t < 5 ? [0, 3, 4, 3, 0][t]! : 0
      near = far = 3
      eyes = 'wide'
      break
    case 'follow': {
      if (pet.pace > 0) stride(pet.pace > 2)
      else if (pet.isDeleting && pet.quiet < 12) gaze = Math.floor(t / 2) % 2 ? 2 : -2
      else if (pet.quiet < 9) {
        // It types along.
        near = Math.floor(t / 2) % 2 ? 1 : -1
        far = -near
      }
      down = pet.pace > 2 ? 0 : 1
      break
    }
    case 'read':
      down = 1
      hips = t > 24 ? 1 : LEGS
      gaze = [-2, 0, 2, 0][Math.floor(t / 8) % 4]!
      break
    case 'twirl':
      near = far = 2
      eyes = Math.floor(t / 3) % 2 ? 'none' : 'glad'
      break
    case 'drop':
      up = Math.round(pet.y ?? 0)
      // The wind is in its hat and its arms.
      hat = 3 + (pet.clock % 4 < 2 ? 1 : 0)
      near = 6 + (pet.clock % 4 < 2 ? 1 : 0)
      far = 6 + (pet.clock % 4 < 2 ? 0 : 1)
      lift[0] = pet.clock % 4 < 2 ? 1 : 0
      lift[1] = pet.clock % 4 < 2 ? 0 : 1
      eyes = 'wide'
      down = 1
      break
    case 'tada':
      up = t > 1 && t < 13 ? Math.max(0, Math.round(26 * (1 - ((t - 7.5) / 5.5) ** 2))) : 0
      hat = t > 6 && t < 14 ? 3 : 0
      near = far = t < 2 ? -1 : t < 14 ? 3 : 6 + (Math.floor(t / 3) % 2)
      eyes = t > 2 && t < 13 && Math.floor(t / 2) % 2 ? 'none' : 'glad'
      break
    case 'dress':
      // A hop in the new clothes.
      up = t < 10 ? Math.floor(hop(t) / 2) : 0
      near = far = t < 10 ? 2 : 0
      eyes = t < 16 ? 'glad' : eyes
      gaze = -2
      break
    case 'sulk':
      // Its back to the person.
      hips = 1
      eyes = 'none'
      break
    case 'beg':
      gaze = -2
      up = t % 20 < 10 ? Math.floor(hop(t) / 2) : 0
      near = up > 1 ? 3 : 0
      break
    case 'fetch':
      stride(true)
      break
    case 'smoke': {
      const round = puffing(pet)
      near = round < 9 ? -1 : -3
      if (t > pet.length - 9) near = 1
      gaze = -2
      if (round > 2 && round < 9) eyes = 'shut'
      if (round > 24) gaze = 0
      break
    }
    case 'coffee':
    case 'beer': {
      const round = t % ROUND
      near = round > 11 && round < 23 ? 0 : -3
      gaze = near === 0 ? 0 : -2
      if (near === 0) eyes = 'shut'
      else if (round >= 23) eyes = 'glad'
      if (act === 'beer' && t > ROUND * 4) {
        // A hiccup.
        const since = t - ROUND * 4 - 5
        near = -3
        gaze = 0
        eyes = since >= 0 && since < 6 ? 'wide' : 'glad'
        up = since >= 0 && since < 4 ? [2, 3, 2, 1][since]! : 0
      }
      break
    }
    case 'eat': {
      const round = t % ROUND
      near = round > 9 && round < 17 ? 0 : -3
      gaze = near === 0 ? 0 : -2
      if (near === 0) eyes = 'shut'
      else if (round >= 17) {
        // It chews.
        eyes = 'glad'
        hat = Math.floor(t / 3) % 2 ? -1 : 0
      }
      break
    }
    case 'code': {
      hips = 1
      // Now and then it has to think.
      const isThinking = t % 46 > 33
      const key = Math.floor(t / 2) % 2
      near = isThinking ? 1 : key ? -3 : -4
      far = isThinking ? -4 : key ? -4 : -3
      gaze = isThinking ? 2 : [0, -1, 0, 1][Math.floor(t / 6) % 4]!
      break
    }
    case 'bug': {
      hips = 1
      near = far = -4
      if (t > 10) eyes = 'wide'
      if (t > 22 && t < 56) {
        // The usual remedy.
        const isHit = Math.floor(t / 3) % 2 === 0
        near = isHit ? -3 : 4
        far = isHit ? 4 : -3
      } else if (t >= 62) eyes = 'glad'
      break
    }
    case 'homeward':
      // Tired already.
      if (pet.pace > 0) stride(false)
      if (t % 26 < 16) eyes = 'shut'
      break
    case 'enter':
      if (t > 4) stride(false)
      eyes = 'none'
      break
    case 'leave':
      stride(false)
      gaze = 0
      eyes = 'glad'
      break
    case 'carry':
      stride(true)
      near = 1
      eyes = 'glad'
      break
  }

  if (pet.snowman) {
    const { x, age } = pet.snowman
    // It grows from the ground, and sinks back into it at the end.
    const rows = Math.min(SNOWMAN.length, Math.ceil(age / 3), Math.ceil((420 - age) / 5))
    for (const [rx, ry, w, h, mark] of SNOWMAN_RECTS) {
      const top = rows - ry
      const cut = Math.min(h, top)
      if (cut > 0) out.push([x + rx, top, w, cut, mark])
    }
  }

  if (pet.house) drawHouse(pet, pet.house, out)

  const figure: Rect[] = []
  /** A part, its x in the figure's own columns, mirrored with it. */
  const part = (x: number, y: number, w: number, h: number, mark: string) => {
    if (h > 0) figure.push([pet.isMirrored ? WIDTH - x - w : x, y, w, h, mark])
  }

  const { hat: worn, face, neck } = pet.outfit
  const hip = up + hips
  const chest = hip + BODY.length
  const trail = gaze < 0 && (lift[0] || lift[1] || lift[2] || lift[3]) ? 2 : 0

  if (neck === 'cape') {
    // Behind it, and blown back as it runs.
    for (let i = 0; i < 4; i++) {
      const wide = 18 + 2 * i
      part(12 - wide / 2 + trail * (i > 1 ? 2 : 1), chest - 5 - 2 * i, wide, 2, i > 2 ? '0' : '1')
    }
  }
  // The tail wags a little with whatever it does.
  const wag = Math.floor(t / 5) % 2
  part(20, hip + 5 + wag, 3, 3, 's')
  part(22, hip + 6 + wag, 2, 3, 'o')

  const feet = [lift[0]!, Math.max(lift[1]!, lift[3]!)]
  if (hips >= 3) {
    FOOT_X.forEach((x, i) => {
      const foot = up + feet[i]!
      part(x, hip, 4, hip - foot - 2, i ? 's' : 'o')
      part(x - 1, foot + 2, 5, 2, 'F')
    })
  }
  // Seen from behind there is neither face nor belly.
  const isBack = eyes === 'none'
  for (const [x, y, w, h, mark] of BODY_RECTS) {
    part(BODY_X + x, chest - y, w, h, isBack && (mark === 'L' || mark === 'M') ? 'o' : mark)
  }
  // Seated: the feet stick out in front of the body.
  if (hips < 3) for (const x of FOOT_X) part(x - 1, up + 3, 5, 3, 'F')

  const hands = [[0, chest - 6 + near, 'o'], [20, chest - 6 + far, 's']] as const
  if (neck === 'scarf') {
    part(5, chest - 7, 14, 2, '1')
    part(4, chest - 8, 16, 1, '0')
    part(15, chest - 9, 3, 5, '1')
    part(15, chest - 12, 3, 1, 'L')
  } else if (neck === 'bow') {
    part(8, chest - 7, 3, 4, '1')
    part(13, chest - 7, 3, 4, '1')
    part(11, chest - 8, 2, 2, '0')
  } else if (neck === 'cape') {
    part(5, chest - 7, 14, 1, '1')
    part(11, chest - 7, 2, 2, 'O')
  }
  for (const [x, y, mark] of hands) {
    part(x + (x ? 0 : 1), y + 1, 3, 1, mark)
    part(x, y, 4, 3, mark)
  }

  const eyeTop = chest - 3 - down
  const look = clamp(gaze, -2, 2)
  if (!isBack) {
    part(11 + look, eyeTop - 2, 2, 1, 'k')
    for (const x of [5 + look, 17 + look]) part(x, eyeTop - 3, 2, 1, 'I')
  }
  for (const x of [8 + look, 14 + look]) {
    if (eyes === 'open') {
      part(x, eyeTop, 2, 3, 'k')
      part(x, eyeTop, 1, 1, 'w')
    } else if (eyes === 'wide') {
      part(x, eyeTop + 1, 2, 4, 'k')
      part(x, eyeTop + 1, 1, 2, 'w')
    } else if (eyes === 'shut') part(x, eyeTop - 1, 2, 1, 'k')
    else if (eyes === 'glad') {
      part(x, eyeTop, 2, 1, 'k')
      part(x - 1, eyeTop - 1, 1, 1, 'k')
      part(x + 2, eyeTop - 1, 1, 1, 'k')
    }
  }
  if (!isBack) {
    if (face === 'glasses') {
      for (const x of [6 + look, 13 + look]) {
        part(x, eyeTop + 1, 5, 1, '2')
        part(x, eyeTop - 3, 5, 1, '2')
        part(x, eyeTop, 1, 3, '2')
        part(x + 4, eyeTop, 1, 3, '2')
      }
      part(11 + look, eyeTop, 2, 1, '2')
    } else if (face === 'shades') {
      part(6 + look, eyeTop + 1, 12, 2, '2')
      for (const x of [6 + look, 13 + look]) {
        part(x, eyeTop, 5, 3, '2')
        part(x + 1, eyeTop, 1, 1, '9')
      }
    } else if (face === 'moustache') {
      part(8 + look, eyeTop - 3, 8, 1, '3')
      part(7 + look, eyeTop - 4, 4, 1, '3')
      part(13 + look, eyeTop - 4, 4, 1, '3')
    }
  }
  if (act === 'smoke' && t < pet.length - 7) {
    const round = puffing(pet)
    // Between the lips, or between the fingers.
    const [x, y] = round < 9 ? [2, chest - 6] : [-4, chest - 7]
    const isGlowing = round > 1 && round < 8
    part(x, y, 1, 1, t > 7 ? (isGlowing ? 'C' : 'u') : 'W')
    part(x + 1, y, 4, 1, 'W')
    part(x + 5, y, 2, 1, 'T')
    if (t > 2 && t < 10) {
      part(x - 1, y - 2, 2, 3, 'e')
      if (t > 3) part(x - 1, y + (t % 2), 2, 1 + (t % 2), 'C')
    }
  } else if ((act === 'coffee' || act === 'beer') && t < pet.length - 6) {
    const isSip = near === 0
    const x = isSip ? 4 : -3
    const top = chest - 5
    if (act === 'coffee') {
      part(x, top, 6, 6, 'u')
      part(x + 4, top, 2, 6, 'U')
      part(x + 1, top, 4, 1, 'q')
      part(x - 2, top - 1, 2, 1, 'u')
      part(x - 2, top - 2, 1, 2, 'u')
      part(x - 2, top - 4, 2, 1, 'u')
    } else {
      // A gulp less after every sip.
      const left = Math.max(0, 4 - Math.floor((t + ROUND - 17) / ROUND))
      const foot = top - 8
      part(x, top, 6, 8, 'i')
      part(x + 1, top, 4, 7, 'n')
      part(x + 1, foot + 1 + left, 4, left, 'a')
      if (left > 0) part(x + 1, foot + 3 + left, 4, 2, 'w')
      part(x - 2, top - 2, 2, 1, 'i')
      part(x - 2, top - 3, 1, 2, 'i')
      part(x - 2, top - 5, 2, 1, 'i')
    }
  }
  if (act === 'eat' && t < ROUND * BITES - 20) {
    const bites = Math.floor((t + ROUND - 14) / ROUND)
    const isBite = near === 0
    const held = isBite ? 9 - DISH_W + 3 * Math.floor(t / ROUND) : -5 + Math.max(0, 2 * bites - 1)
    const top = isBite ? chest - 3 : chest - 5
    for (const [x, y, w, h, mark] of DISHES[pet.dish]?.[bites] ?? []) part(held + x, top - y, w, h, mark)
  } else if (act === 'code' || act === 'bug') {
    const lid = clamp(Math.min(t - 2, pet.length - t - 1), 0, LID)
    const isBroken = act === 'bug' && t > 10 && t < 58
    // It takes the blows.
    const lap = up + 2 + (isBroken && t > 22 && t % 3 === 0 ? 1 : 0)
    part(2, lap, 20, 1, 'Q')
    part(4, lap + lid, 16, lid, 'p')
    part(4, lap + lid, 16, Math.min(1, lid), 'P')
    if (lid === LID) {
      const lamp = isBroken ? (Math.floor(t / 2) % 2 ? 'r' : 'Q') : act === 'bug' && t >= 58 ? 'e' : 'n'
      // A prompt on the lid.
      for (const [x, y] of [[9, 4], [10, 3], [9, 2]] as const) part(pet.isMirrored ? WIDTH - x - 1 : x, lap + y, 1, 1, lamp)
      part(pet.isMirrored ? WIDTH - 15 : 12, lap + 2, 3, 1, lamp)
    }
  }
  const { x: hatX, up: hatUp, hasEars } = worn === 'none' ? { x: 0, up: 0, hasEars: true } : HAT_ART[worn]
  if (hasEars) {
    for (const left of [5, 15]) {
      for (const [x, y, w, h, mark] of EAR_RECTS) part(left + x, chest + 3 + Math.min(hat, 0) - y, w, h, mark)
    }
  }
  if (worn !== 'none') {
    for (const [x, y, w, h, mark] of HAT_RECTS[worn]) part(hatX + x, chest + hatUp + hat - y, w, h, mark)
  }
  if (act === 'snowball' && t >= 6 && t < 16) part(0, chest + near, 3, 3, 'w')

  const px = Math.round(pet.x)
  // Through the door it goes away from the viewer, and gets smaller.
  const since = act === 'enter' ? 18 - t : act === 'leave' ? t - pet.length + 14 : 99
  const size = clamp(0.5 + since / 26, 0.5, 1)
  const [broad, high] = squash(pet)
  const isFlat = act === 'splat' && t > 0 && t < pet.length - 3
  if (act === 'drop') {
    // Where it will hit, and how fast it comes.
    const near = clamp(Math.round(26 - up / 8), 6, 26)
    out.push([px + 12 - near / 2, 1, near, 1, 'A'])
    for (const [x, from, long] of [[1, 4, 9], [7, 12, 14], [16, 10, 16], [22, 3, 8]] as const) {
      const tall = Math.round((long * pet.vy) / 14)
      if (tall > 1) out.push([px + x, up + HAT_TOP + from + tall, 1, tall, 'G'])
    }
  }
  if (act === 'splat' && t < 5) {
    // The shock runs along the ground.
    for (const side of [-1, 1]) out.push([px + 12 + side * (20 + t * 7) - 3, 2 - (t > 2 ? 1 : 0), 7 - t, t > 2 ? 1 : 2, 'w'])
  }
  if (isFlat) drawFlat(pet, out)
  else if (act !== 'home' && since >= 0) {
    const at = (n: number, by: number) => (by === 1 ? n : Math.round(n * by * 2) / 2)
    for (const [x, y, w, tall, mark] of figure) {
      const left = at(x - 12, size * broad)
      // Its feet stay where they are, however tall it is.
      const top = up + at(y - up, size * high)
      const wide = at(x - 12 + w, size * broad) - left
      const deep = top - up - at(y - tall - up, size * high)
      if (wide > 0 && deep > 0) out.push([px + 12 + left, top, wide, deep, mark])
    }
  }

  if (act === 'dress') drawMenu(pet, out)

  if (act === 'notice') {
    out.push([px + 11, up + 35, 2, 5, 'y'], [px + 11, up + 29, 2, 2, 'y'])
  } else if (act === 'code' && t > 12 && t < pet.length - FOLD) {
    for (let i = 0; i < 2; i++) {
      const step = Math.floor(t / 3) + i * 9
      const age = step % 18
      const { wide, art } = GLYPHS[(Math.floor(step / 18) * 2 + i) % GLYPHS.length]!
      for (const [x, y, w, h, mark] of art) {
        out.push([px + (i ? 25 : -1 - wide) + x, 14 + age - y, w, h, age > 13 ? 'G' : mark])
      }
    }
  } else if ((act === 'sulk' && t % 16 < 11) || (act === 'bug' && t > 22 && t < 56 && t % 8 < 5)) {
    for (const [x, y, w, h, mark] of ANGER) out.push([px + 18 + x, 32 - y, w, h, mark])
  }

  if (pet.ball) {
    const { x, y } = pet.ball
    const art = BALL[Math.abs(Math.floor(x / 5)) % 2]!
    for (const [rx, ry, w, h, mark] of art) {
      out.push([Math.round(x) + rx, Math.round(y) + BALL_SIZE - ry, w, h, mark])
    }
  }

  for (const bit of pet.bits) {
    const x = Math.round(bit.x)
    const y = Math.round(bit.y)
    if (bit.art === 'snow') {
      const size = act === 'snowball' && bit.vx * bit.vx > 4 ? 3 : 2
      out.push([x, Math.max(size, y), size, size, bit.mark ?? (bit.life % 5 === 0 ? 'g' : 'w')])
    } else if (bit.art === 'smoke') {
      // It spreads and thins out.
      const size = bit.mark ? (bit.life > 12 ? 1 : 2) : bit.life > 16 ? 2 : bit.life > 7 ? 3 : 2
      out.push([x, y + size, size, size, bit.mark ?? (bit.life > 9 ? 'g' : 'G')])
    } else if (bit.art === 'ring') {
      const isWide = bit.life < 18
      for (const [rx, ry, w, h, mark] of RINGS[isWide ? 1 : 0]!) {
        out.push([x + rx - (isWide ? 1 : 0), y + (isWide ? 5 : 4) - ry, w, h, mark])
      }
    } else {
      const art = bit.art === 'z' ? Z_RECTS : bit.art === 'heart' ? HEART_RECTS : NOTE_RECTS
      for (const [rx, ry, w, h, mark] of art) out.push([x + rx, y + 4 - ry, w, h, mark])
    }
  }
  return out
}

const newborn = (): Pet => ({
  outfit: DEFAULT, told: '', menu: 0, opens: null, isCalled: false, y: null, vy: 0, isLanded: false, isWorking: false, clock: 0, act: 'wave', t: 0, length: 28, x: rnd(20, 200),
  target: 0, still: 0, pace: 0, isMirrored: false, blink: 40, bits: [], snowman: null, typed: null, gone: null,
  quiet: 9999,
  isDeleting: false, askIn: 5, ball: null, home: 0,
  taps: [], stroke: 0, drawn: '', left: null, below: 0,
  idle: 0, rest: 0, calm: 9999, dish: 0, last: 'idle', isSeen: true, lines: [], point: null, house: null,
})

const Pet: ClientModule<Props, number> = (props, surface) => {
  const { Box } = surface.elements
  let pet = pets.get(surface)
  if (!pet) {
    pet = newborn()
    if (props.arrives && !surface.isMotionReduced) {
      start(pet, 'drop', Infinity)
      pet.calm = 0
    }
    pets.set(surface, pet)
    surface.every(TICK, () => tick(surface))
    surface.onPointer(event => onPointer(surface, event))
  }
  // A redraw brings `isWorking`, an answer to the figure's question `typed`.
  if (props.isWorking !== undefined) {
    // A turn that just ended is worth a jump.
    if (pet.isWorking && !props.isWorking) {
      // Asleep, it looks out of the window for it.
      if (pet.act === 'home' && pet.house) {
        pet.house.lamps = [['down', 50]]
        pet.house.dark = rnd(350, 900)
      } else if (
        !isAtHome(pet) && !isArriving(pet) && !pet.house?.isBreak && pet.quiet > QUIET &&
        !['homeward', 'code', 'bug', 'dress'].includes(pet.act)
      ) start(pet, 'jump', 20)
    }
    if (!pet.isWorking && props.isWorking) {
      pet.idle = 0
      // The ball is put away; it would go on with it for a minute.
      if (pet.ball) {
        pet.ball = null
        if (['fetch', 'carry', 'beg'].includes(pet.act)) start(pet, 'idle', 6)
      }
      // Nothing it does for itself keeps it from the work for long.
      if (['idle', 'look', 'sit', 'sleep', 'walk', 'run', 'wave', 'dance', 'flakes'].includes(pet.act)) {
        pet.length = Math.min(pet.length, pet.t + 6)
      }
    }
    pet.isWorking = props.isWorking
  }
  if (props.below !== undefined) pet.below = props.below
  // Only what is new: a redraw may still bring what it wore before a click.
  const told = JSON.stringify(props.outfit ?? null)
  if (props.outfit && told !== pet.told) {
    pet.told = told
    pet.outfit = toOutfit(props.outfit)
  }
  if (props.opens !== undefined) {
    // Counted, since a redraw brings the same number again.
    if (pet.opens !== null && props.opens > pet.opens) pet.isCalled = true
    pet.opens = props.opens
  }
  if (props.typed) hear(pet, props.typed)

  const ground = surface.rows > 0 ? groundOf(surface, pet) : null
  if (!ground) return <Box width="100%" height="100%" />
  settle(pet, ground)
  // Without motion no tick will do it.
  if (surface.isMotionReduced) {
    if (pet.isCalled) openMenu(pet, ground)
    // It is simply there, and needs none of the sky.
    if (props.arrives && !pet.isLanded) {
      pet.isLanded = true
      ask(surface, pet, ground)
    }
  }
  return (
    <Box width="100%" height="100%">
      {draw(pet).map(([x, y, wide, tall, mark]) => (
        <Box
          position="absolute"
          left={ground.left + x * PW}
          top={ground.top - y * PH}
          width={wide * PW}
          height={tall * PH}
          backgroundColor={COLOR[mark]}
        />
      ))}
    </Box>
  )
}

export default Pet
