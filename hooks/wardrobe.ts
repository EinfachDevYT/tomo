// Tomo by EinfachDev, https://github.com/EinfachDevYT/tomo, CC BY-NC 4.0
/** What Tomo can wear, one thing of each kind. The rows are its pixels. */
export const HATS = ['none', 'beanie', 'cap', 'crown', 'tophat', 'straw', 'headband', 'headphones'] as const
export const FACES = ['none', 'glasses', 'shades', 'moustache'] as const
export const NECKS = ['none', 'scarf', 'bow', 'cape'] as const

export type Outfit = {
  hat: (typeof HATS)[number]
  face: (typeof FACES)[number]
  neck: (typeof NECKS)[number]
}

export const DEFAULT: Outfit = { hat: 'beanie', face: 'none', neck: 'none' }

const oneOf = <T extends string>(all: readonly T[], value: unknown, other: T): T =>
  all.find(one => one === value) ?? other

/** An outfit out of anything that was stored or sent, whatever it holds. */
export const toOutfit = (data: unknown): Outfit => {
  const { hat, face, neck } = (typeof data === 'object' && data !== null ? data : {}) as Record<string, unknown>
  return {
    hat: oneOf(HATS, hat, DEFAULT.hat),
    face: oneOf(FACES, face, DEFAULT.face),
    neck: oneOf(NECKS, neck, DEFAULT.neck),
  }
}

/** Colours of the wardrobe; the figure's own are in `pet.tsx`. */
export const CLOTH: Record<string, string> = {
  1: '#d2433c', // red cloth
  2: '#2b2f45', // frames, dark glasses
  3: '#6b4430', // moustache
  4: '#e2a336', // beanie
  5: '#c98722', // beanie, its knit
  6: '#2f9c95', // cap
  7: '#23746f', // cap, its peak
  8: '#4a5070', // top hat
  9: '#666e94', // top hat, where the light falls
  0: '#a5302b', // red cloth, in the shade
  S: '#dcbc78', // straw
  Y: '#b8924c', // straw, its edge
  O: '#f7cf4d', // gold
  V: '#d09a1f', // gold, in the shade
  l: '#4fd0a5', // headphones
  J: '#2f9a78', // headphones, in the shade
}

type Hat = {
  x: number // its left, in the figure's columns
  up: number // rows above the head's top
  hasEars: boolean // the ears stay free
  rows: readonly string[]
}

export const HAT_ART: Record<Exclude<Outfit['hat'], 'none'>, Hat> = {
  beanie: {
    x: 5, up: 8, hasEars: false,
    rows: [
      '.....LLLL.....',
      '....LLLLLL....',
      '.....LLLL.....',
      '....444444....',
      '..4454454454..',
      '.444544544544.',
      '.445445445444.',
      '44544544544544',
      'LLLLLLLLLLLLLL',
      'LMLLMLLMLLMLLM',
    ],
  },
  cap: {
    x: 1, up: 5, hasEars: false,
    rows: [
      '........66666.....',
      '......666666666...',
      '.....66LL6666667..',
      '....666LL66666677.',
      '....6666666666677.',
      '77777766666666677.',
      '7777777...........',
    ],
  },
  crown: {
    x: 7, up: 5, hasEars: true,
    rows: [
      'O...OO...O',
      'OO.OOOO.OO',
      'OOOOOOOOOO',
      'O1OOzzOO1O',
      'OOOOOOOOOO',
      'VVVVVVVVVV',
    ],
  },
  tophat: {
    x: 4, up: 9, hasEars: false,
    rows: [
      '...8888888888...',
      '...8988888888...',
      '...8988888888...',
      '...8988888888...',
      '...8988888888...',
      '...1111111111...',
      '...0000000000...',
      '...8888888888...',
      '8888888888888888',
      '.99888888888888.',
    ],
  },
  straw: {
    x: 0, up: 6, hasEars: false,
    rows: [
      '..........SSSS..........',
      '........SSSSSSSS........',
      '......SSYSSSSSSYSS......',
      '....SSSSSSYSSYSSSSSS....',
      '..SSSYSSSSSSSSSSSSYSSS..',
      'SSSSSSSSYSSSSSSYSSSSSSSS',
      'YYYYYYYYYYYYYYYYYYYYYYYY',
    ],
  },
  headband: {
    x: 5, up: -1, hasEars: true,
    rows: [
      '.111111111111..1..',
      '11111LL11111111111',
      '..............01..',
      '...............01.',
    ],
  },
  headphones: {
    x: 2, up: 2, hasEars: true,
    rows: [
      '......wwwwwwww......',
      '....wwwwwwwwwwww....',
      '..www..........www..',
      '..ww............ww..',
      '.lll............llJ.',
      'llll............llJJ',
      'lwll............llJJ',
      'llll............llJJ',
      '.lll............llJ.',
    ],
  },
}

/** For the menu: what stands for a thing that is not a hat. */
export const ICONS: Record<string, readonly string[]> = {
  glasses: ['.2222...2222.', '2iiii222iiii2', '2iiii2.2iiii2', '2iiii2.2iiii2', '.2222...2222.'],
  shades: ['8888888888888', '8922222892228', '8222228222228', '.88888.88888.'],
  moustache: ['...333.333...', '3.333333333.3', '33333...33333', '.333.....333.'],
  scarf: ['.1111111111.', '111111111111', '.0000000000.', '.......111..', '.......111..', '.......LLL..', '.......111..'],
  bow: ['11......11', '1111..1111', '1111001111', '1111..1111', '11......11'],
  cape: ['...0000...', '..111111..', '..111110..', '.11111100.', '.11111100.', '1111111100', '1111111000', '1111110000'],
  none: ['..GGGG..', '.G....G.', 'G....G.G', 'G...G..G', 'G..G...G', 'G.G....G', '.G....G.', '..GGGG..'],
}
