import { FOOTNOTE_LINK_KIND, FOOTNOTE_LINK_PATTERN } from './constants/footnote-link'
import { readBlocks } from './virtual-read/footnotes'

export const parseFootnoteLink = (hash) => {
    const found = FOOTNOTE_LINK_PATTERN.exec(hash ?? '')

    return found ? { id: hash.slice(1), kind: found[1], number: Number(found[2]) } : null
}

export const hasFootnote = (link, readIndex) => link.number >= 1 && link.number <= readIndex.footnoteCount

export const locateFootnote = async (link, readIndex, footnoteBlock) => (
    link.kind === FOOTNOTE_LINK_KIND.ENTRY
        ? { block: readBlocks(readIndex).length - 1 }
        : { block: await footnoteBlock(link.number) }
)

export const findFootnoteElement = (root, link) => (
    root.querySelector(`[id="${link.id}"]`)
    ?? (link.kind === FOOTNOTE_LINK_KIND.REFERENCE
        ? root.querySelector(`[id="${FOOTNOTE_LINK_KIND.REFERENCE}${link.number}"]`)
        : null)
)
