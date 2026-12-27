import { caretColumn } from './caret'

/** What the figure asks with: how things stood when it last heard of them. */
export type Ask = {
  columns: number
  length: number
  cursor: number
  isWorking: boolean
  opens: number
  isLanded?: boolean
  outfit?: unknown
}

export const isAsk = (data: unknown): data is Ask =>
  typeof data === 'object' && data !== null &&
  ['columns', 'length', 'cursor', 'opens'].every(k => typeof (data as Record<string, unknown>)[k] === 'number')

/**
 * What the figure has not heard of yet, or null. An answer may come together
 * with a redraw and take its place, so it brings the redraw's news as well.
 */
export const newsFor = (
  ask: Ask, box: { text: string; cursor: number }, now: { isWorking: boolean; opens: number },
) => {
  const news = {
    ...(ask.isWorking !== now.isWorking && { isWorking: now.isWorking }),
    ...(ask.opens !== now.opens && { opens: now.opens }),
    ...((box.text.length !== ask.length || box.cursor !== ask.cursor) && {
      typed: {
        length: box.text.length,
        cursor: box.cursor,
        column: caretColumn(box.text, box.cursor, ask.columns),
      },
    }),
  }
  return Object.keys(news).length > 0 ? news : null
}
