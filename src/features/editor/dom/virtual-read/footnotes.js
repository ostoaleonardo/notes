import { MARKDOWN_IT_TOKENS } from '@/features/editor/shared/constants/markdown-it-tokens'
import {
    FOOTER_LINES_PER_FOOTNOTE,
    FOOTER_MIN_LINES,
    REFERENCE_SEPARATOR
} from '../constants/virtual-read'

export const footnoteSeed = (block, footnotes) => (block.footnotes || []).map(({ index, before }) => ({
    label: footnotes[index].label,
    id: index,
    before
}))

export const footerReferences = (footnotes) => footnotes
    .flatMap(({ label, references }) => Array(references).fill(`[^${label}]`))
    .join(REFERENCE_SEPARATOR)

export const footnoteTail = (parsed) => {
    const start = parsed.tokens.findIndex((token) => token.type === MARKDOWN_IT_TOKENS.FOOTNOTE_BLOCK_OPEN)

    return start < 0 ? null : { ...parsed, tokens: parsed.tokens.slice(start) }
}

export const readBlocks = (readIndex) => {
    if (!readIndex.footnotes.length) return readIndex.blocks

    const end = readIndex.blocks[readIndex.blocks.length - 1].end
    const footer = {
        start: end,
        end,
        lineCount: Math.max(FOOTER_MIN_LINES, readIndex.footnotes.length * FOOTER_LINES_PER_FOOTNOTE),
        footer: true,
        footnotes: []
    }

    return [...readIndex.blocks, footer]
}
