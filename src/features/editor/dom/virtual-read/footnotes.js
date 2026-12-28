import { MARKDOWN_IT_TOKENS } from '@/features/editor/shared/constants/markdown-it-tokens'
import {
    FOOTER_LINES_PER_FOOTNOTE,
    FOOTER_MIN_LINES
} from '../constants/virtual-read'

export const footnoteTail = (parsed) => {
    const start = parsed.tokens.findIndex((token) => token.type === MARKDOWN_IT_TOKENS.FOOTNOTE_BLOCK_OPEN)

    return start < 0 ? null : { ...parsed, tokens: parsed.tokens.slice(start) }
}

export const readBlocks = (readIndex) => {
    if (!readIndex.footnoteCount) return readIndex.blocks

    const end = readIndex.blocks[readIndex.blocks.length - 1].end
    const footer = {
        position: readIndex.blocks.length,
        start: end,
        end,
        lineCount: Math.max(FOOTER_MIN_LINES, readIndex.footnoteCount * FOOTER_LINES_PER_FOOTNOTE),
        footer: true
    }

    return [...readIndex.blocks, footer]
}
