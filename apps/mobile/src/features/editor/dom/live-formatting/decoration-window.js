import { StateEffect, StateField } from '@codemirror/state'
import { syntaxTreeAvailable } from '@codemirror/language'

import {
    DECORATION_FULL_DOC_MAX_CHARS,
    DECORATION_WINDOW_MARGIN_CHARS,
    DECORATION_WINDOW_MAX_CHARS,
    DECORATION_WINDOW_SAFE_MARGIN_CHARS
} from '@/features/editor/dom/constants/decoration-window'

export const moveDecorationWindow = StateEffect.define({
    map: ({ from, to }, mapping) => ({ from: mapping.mapPos(from, -1), to: mapping.mapPos(to, 1) })
})

export const isWindowMove = (tr) => tr.effects.some((effect) => effect.is(moveDecorationWindow))

const isWholeDoc = (doc, window) => window.from === 0 && window.to === doc.length

export const windowAround = (doc, from, to) => {
    if (doc.length <= DECORATION_FULL_DOC_MAX_CHARS) return { from: 0, to: doc.length }

    return {
        from: doc.lineAt(Math.max(0, from - DECORATION_WINDOW_MARGIN_CHARS)).from,
        to: doc.lineAt(Math.min(doc.length, to + DECORATION_WINDOW_MARGIN_CHARS)).to
    }
}

export const nextWindow = (doc, current, viewport) => {
    if (doc.length <= DECORATION_FULL_DOC_MAX_CHARS) {
        return isWholeDoc(doc, current) ? null : { from: 0, to: doc.length }
    }

    const tooLarge = current.to - current.from > DECORATION_WINDOW_MAX_CHARS
    const leftSafe = current.from === 0 || viewport.from - current.from >= DECORATION_WINDOW_SAFE_MARGIN_CHARS
    const rightSafe = current.to === doc.length || current.to - viewport.to >= DECORATION_WINDOW_SAFE_MARGIN_CHARS

    if (!tooLarge && leftSafe && rightSafe) return null

    return windowAround(doc, viewport.from, viewport.to)
}

export const becameParsed = (before, after) => !before.parsed && after.parsed

export const decorationWindowField = StateField.define({
    create: (state) => {
        const { head } = state.selection.main
        const window = windowAround(state.doc, head, head)

        return { ...window, parsed: syntaxTreeAvailable(state, window.to) }
    },
    update: (value, tr) => {
        let { from, to } = value

        if (tr.docChanged) {
            from = tr.changes.mapPos(from, -1)
            to = tr.changes.mapPos(to, 1)
        }

        const moved = tr.effects.filter((effect) => effect.is(moveDecorationWindow)).pop()
        if (moved) ({ from, to } = moved.value)

        const parsed = (moved ? false : value.parsed) || syntaxTreeAvailable(tr.state, to)

        if (from === value.from && to === value.to && parsed === value.parsed) return value

        return { from, to, parsed }
    }
})
