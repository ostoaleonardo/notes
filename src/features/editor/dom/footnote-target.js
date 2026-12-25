import { FOOTNOTE_LINK_KIND, FOOTNOTE_LINK_PATTERN } from './constants/footnote-link'
import { readBlocks } from './virtual-read/footnotes'

export const parseFootnoteLink = (hash) => {
    const found = FOOTNOTE_LINK_PATTERN.exec(hash ?? '')

    return found ? { id: hash.slice(1), kind: found[1], number: Number(found[2]) } : null
}

export const locateFootnote = (link, readIndex) => {
    const footnote = readIndex.footnotes[link.number - 1]

    if (!footnote) return null

    return link.kind === FOOTNOTE_LINK_KIND.ENTRY
        ? { block: readBlocks(readIndex).length - 1 }
        : { block: footnote.firstBlock }
}

export const findFootnoteElement = (root, link) => (
    root.querySelector(`[id="${link.id}"]`)
    ?? (link.kind === FOOTNOTE_LINK_KIND.REFERENCE
        ? root.querySelector(`[id="${FOOTNOTE_LINK_KIND.REFERENCE}${link.number}"]`)
        : null)
)
