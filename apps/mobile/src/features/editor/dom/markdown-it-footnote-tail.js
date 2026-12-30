import { FOOTNOTE_SEED_ENV } from './constants/virtual-read'
import { MARKDOWN_IT_TOKENS } from '@/features/editor/shared/constants/markdown-it-tokens'

const FOOTNOTE_TAIL_RULE = 'footnote_tail'

const extractDefinitions = (state) => {
    const definitions = new Map()
    let current = null
    let label = null

    state.tokens = state.tokens.filter((token) => {
        if (token.type === MARKDOWN_IT_TOKENS.FOOTNOTE_REFERENCE_OPEN) {
            current = []
            label = token.meta.label
            return false
        }

        if (token.type === MARKDOWN_IT_TOKENS.FOOTNOTE_REFERENCE_CLOSE) {
            definitions.set(label, current)
            current = null
            return false
        }

        current?.push(token)

        return !current
    })

    return definitions
}

const buildToken = (state, type, meta, tag = '', nesting = 0) => {
    const token = new state.Token(type, tag, nesting)
    token.meta = meta
    return token
}

const buildInlineBody = (state, footnote) => {
    const open = new state.Token(MARKDOWN_IT_TOKENS.PARAGRAPH_OPEN, 'p', 1)
    const inline = new state.Token(MARKDOWN_IT_TOKENS.INLINE, '', 0)
    const close = new state.Token(MARKDOWN_IT_TOKENS.PARAGRAPH_CLOSE, 'p', -1)

    open.block = true
    close.block = true
    inline.children = footnote.tokens
    inline.content = footnote.content

    return [open, inline, close]
}

const appendFootnote = (state, footnote, id, definitions) => {
    const { label } = footnote
    const body = footnote.tokens ? buildInlineBody(state, footnote) : definitions.get(label)

    state.tokens.push(buildToken(state, MARKDOWN_IT_TOKENS.FOOTNOTE_OPEN, { id, label }, '', 1))
    body?.forEach((token) => state.tokens.push(token))

    const last = state.tokens[state.tokens.length - 1]
    const closing = last.type === MARKDOWN_IT_TOKENS.PARAGRAPH_CLOSE ? state.tokens.pop() : null

    for (let subId = 0; subId < (footnote.count > 0 ? footnote.count : 1); subId++) {
        state.tokens.push(buildToken(state, MARKDOWN_IT_TOKENS.FOOTNOTE_ANCHOR, { id, subId, label }))
    }

    if (closing) state.tokens.push(closing)
    state.tokens.push(new state.Token(MARKDOWN_IT_TOKENS.FOOTNOTE_CLOSE, '', -1))
}

const linearFootnoteTail = (state) => {
    if (!state.env.footnotes) return

    const definitions = extractDefinitions(state)

    if (state.env[FOOTNOTE_SEED_ENV]) return

    const { list } = state.env.footnotes
    if (!list) return

    state.tokens.push(new state.Token(MARKDOWN_IT_TOKENS.FOOTNOTE_BLOCK_OPEN, '', 1))
    list.forEach((footnote, id) => appendFootnote(state, footnote, id, definitions))
    state.tokens.push(new state.Token(MARKDOWN_IT_TOKENS.FOOTNOTE_BLOCK_CLOSE, '', -1))
}

export const linearFootnotes = (md) => {
    md.core.ruler.at(FOOTNOTE_TAIL_RULE, linearFootnoteTail)
}
