import type { Register } from 'claude-code'

import { isAsk, newsFor } from './answer'
import { toOutfit } from './wardrobe'

/**
 * Rows the region reaches below the anchor's line. That line is the top of all
 * that is stacked on the message box (a card, chips, a line of text), so the box
 * itself may lie well under it.
 */
const BELOW = 20
/** Rows above the message box, for the house, its smoke and the ball. */
const ROOM = 14

export const register: Register = on => {
  const reading = new Set<string>()
  let opens = 0
  let isDrawn = false
  let isBusy = false

  on('session.start', async ($, e, next) => {
    // Should the name be taken, a right click on the figure still does it.
    await $.command
      .register({ name: 'tomo', description: "Open Tomo's wardrobe: hats, glasses, scarves" })
      .catch(() => undefined)
    return next(e)
  })

  on('command.run', { command: 'tomo' }, $ => {
    opens++
    $.ui.invalidate('ui.render')
    return {
      text: isDrawn ? 'Tomo opens the wardrobe.' : 'Tomo lives on the message box of the Claude desktop app.',
      isTextDisplayOnly: true,
    }
  })

  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    // Its pixels are parts of a cell, which only the desktop app draws.
    if (e.surface !== 'desktop') return next(e)
    const { floatRows, floatColumns, isWorking } = e.props
    if (floatRows < 3 || floatColumns < 12) return next(e)

    isDrawn = true
    isBusy = isWorking
    const { Box, Client } = $.ui.resolve(e)
    // Kept across sessions. Without it, it wears what it came with.
    const outfit = toOutfit(await $.store.get('outfit').catch(() => undefined))

    // A cell of width 0 takes no room beside the prompt; what floats from it
    // counts from the message box's right edge.
    return (
      <Box width={0} height={1}>
        <Box
          position="absolute"
          anchor="above"
          right={0}
          bottom={-BELOW}
          width={floatColumns}
          height={Math.min(ROOM, floatRows) + BELOW}
        >
          <Client key="pet" module="./pet.tsx" width="100%" height="100%" props={{ isWorking, below: BELOW, outfit, opens }} />
        </Box>
      </Box>
    )
  })

  // The figure asks now and then whether something is being typed. The text
  // stays here: it gets the length and the caret's place, no words.
  on('ui.message', { element: 'pet' }, async ($, e, next) => {
    if (!isAsk(e.data)) return next(e)
    const { outfit } = e.data
    if (outfit) await $.store.set('outfit', toOutfit(outfit)).catch(() => undefined)
    if (reading.has(e.requestId)) return {}
    reading.add(e.requestId)
    try {
      const box = await $.prompt.read()
      const news = newsFor(e.data, box, { isWorking: isBusy, opens })
      return news ? { props: news } : {}
    } finally {
      reading.delete(e.requestId)
    }
  })
}
