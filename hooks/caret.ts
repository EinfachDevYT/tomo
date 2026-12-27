/** One em of the message box's text, and its inner margin, in cells. */
const EM = 1.74
const MARGIN = 2

const widthOf = (mark: string) => {
  if (/[ilj.,;:'!|I]/.test(mark)) return 0.26
  if (/[ftr()[\]\s-]/.test(mark)) return 0.33
  if (/[mwMW@%]/.test(mark)) return 0.85
  if (/[A-ZÄÖÜ]/.test(mark)) return 0.66
  return mark.codePointAt(0)! > 0x2e7f ? 1.1 : 0.54
}

/**
 * About how far from the message box's left edge the caret stands, in cells.
 *
 * The app tells the caret's place in the text, not on the screen, so the lines
 * are broken here as the box would break them.
 */
export const caretColumn = (text: string, cursor: number, columns: number) => {
  const room = Math.max(10, columns - 2 * MARGIN)
  const line = text.slice(Math.max(text.lastIndexOf('\n', cursor - 1) + 1, cursor - 4000), cursor)
  let at = 0
  for (const word of line.match(/\S+\s*|\s+/g) ?? []) {
    const wide = [...word].reduce((sum, mark) => sum + widthOf(mark) * EM, 0)
    if (at > 0 && at + wide > room) at = 0
    at += wide
  }
  return MARGIN + Math.min(at, room)
}
