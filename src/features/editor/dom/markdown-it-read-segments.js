import { MARKDOWN_IT_TOKENS } from '@/features/editor/shared/constants/markdown-it-tokens'
import {
    SEGMENT_CLASS,
    SEGMENT_FIRST_CLASS,
    SEGMENT_LAST_CLASS,
    SEGMENT_LINES,
    SEGMENT_MIN_BREAKS
} from './constants/read-chunks'

const RULE_NAME = 'read_segments'
const PARAGRAPH_TAG = 'p'
const ROOT_LEVEL = 0

const isBreak = ({ type }) => type === MARKDOWN_IT_TOKENS.SOFTBREAK || type === MARKDOWN_IT_TOKENS.HARDBREAK

const groupLines = (children) => {
    const groups = [[]]
    let depth = 0

    for (const token of children) {
        depth += token.nesting

        if (depth === 0 && isBreak(token) && groups[groups.length - 1].filter(isBreak).length >= SEGMENT_LINES - 1) {
            groups.push([])
            continue
        }

        groups[groups.length - 1].push(token)
    }

    return groups
}

const segmentClasses = (index, count) => [
    SEGMENT_CLASS,
    index === 0 ? SEGMENT_FIRST_CLASS : '',
    index === count - 1 ? SEGMENT_LAST_CLASS : ''
].filter(Boolean).join(' ')

const buildSegment = (Token, { children, index, count, firstLine }) => {
    const lines = children.filter(isBreak).length + 1
    const map = [firstLine, firstLine + lines]
    const open = new Token(MARKDOWN_IT_TOKENS.PARAGRAPH_OPEN, PARAGRAPH_TAG, 1)
    const inline = new Token(MARKDOWN_IT_TOKENS.INLINE, '', 0)
    const close = new Token(MARKDOWN_IT_TOKENS.PARAGRAPH_CLOSE, PARAGRAPH_TAG, -1)

    open.attrs = [['class', segmentClasses(index, count)]]
    open.block = true
    open.map = map
    inline.children = children
    inline.content = ''
    inline.map = map
    inline.level = open.level + 1
    close.block = true

    return [open, inline, close]
}

const splitParagraph = (Token, open, inline) => {
    const groups = groupLines(inline.children)
    const firstLine = open.map?.[0] ?? 0
    let offset = 0

    return groups.flatMap((children, index) => {
        const segment = buildSegment(Token, { children, index, count: groups.length, firstLine: firstLine + offset })
        offset += children.filter(isBreak).length + 1

        return segment
    })
}

const isLongParagraph = (tokens, index) => {
    const [open, inline] = [tokens[index], tokens[index + 1]]

    return open.type === MARKDOWN_IT_TOKENS.PARAGRAPH_OPEN
        && open.level === ROOT_LEVEL
        && inline?.type === MARKDOWN_IT_TOKENS.INLINE
        && inline.children.filter(isBreak).length > SEGMENT_MIN_BREAKS
}

const segmentLongParagraphs = (state) => {
    if (!state.env.segments) return

    const result = []

    for (let index = 0; index < state.tokens.length; index++) {
        if (!isLongParagraph(state.tokens, index)) {
            result.push(state.tokens[index])
            continue
        }

        result.push(...splitParagraph(state.Token, state.tokens[index], state.tokens[index + 1]))
        index += 2
    }

    state.tokens = result
}

export const readSegments = (md) => {
    md.core.ruler.push(RULE_NAME, segmentLongParagraphs)
}
