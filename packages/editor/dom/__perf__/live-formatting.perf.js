import { EditorState, StateEffect } from '@codemirror/state'
import { ensureSyntaxTree } from '@codemirror/language'
import { markdown } from '@codemirror/lang-markdown'
import { GFM } from '@lezer/markdown'

import { liveFormatting } from '../live-formatting/live-formatting'
import { moveDecorationWindow, windowAround } from '../live-formatting/decoration-window'
import { buildDocument, measure, report } from '../../../../apps/mobile/jest/perf-fixtures'

const SIZES = [1500, 7000, 30000, 120000]
const LARGE_SIZES = [1000000, 5000000]
const LARGE_RUNS = 3
const LARGE_BUDGET_MS = { open: 150, typing: 120, cursor: 30, scroll: 150 }

const parseDocument = (doc, anchor = 0) => {
    const parsed = EditorState.create({
        doc,
        selection: { anchor },
        extensions: [markdown({ extensions: GFM })]
    })

    ensureSyntaxTree(parsed, doc.length, 600000)

    return parsed
}

const addLiveFormatting = (parsed) => (
    parsed.update({ effects: StateEffect.appendConfig.of(liveFormatting) }).state
)

const createState = (doc) => addLiveFormatting(parseDocument(doc))

describe('live formatting decorations', () => {
    const results = []

    test.each(SIZES)('moves the cursor in a %i character note', (size) => {
        const doc = buildDocument(size)
        const state = createState(doc)
        const middle = Math.floor(doc.length / 2)
        let toggle = 0

        const cursorMove = measure(() => {
            toggle = toggle ? 0 : 1
            state.update({ selection: { anchor: middle + toggle } }).state
        })

        const typing = measure(() => {
            state.update({ changes: { from: middle, insert: 'x' } }).state
        })

        results.push(`${String(size).padStart(7)} chars  cursor ${cursorMove.toFixed(1)} ms  typing ${typing.toFixed(1)} ms`)
    })

    afterAll(() => report('Live formatting (median)', results))
})

describe('live formatting on large documents', () => {
    const results = []

    test.each(LARGE_SIZES)('opens, edits and scrolls a %i character note', (size) => {
        const doc = buildDocument(size)
        const middle = Math.floor(doc.length / 2)
        const parsed = parseDocument(doc, middle)
        const state = addLiveFormatting(parsed)
        const target = windowAround(state.doc, 0, 0)
        const scrollTo = windowAround(state.doc, doc.length - 1, doc.length - 1)

        const open = measure(() => addLiveFormatting(parsed), LARGE_RUNS)
        const typing = measure(() => {
            state.update({ changes: { from: middle, insert: 'x' } }).state
        }, LARGE_RUNS)
        const cursorMove = measure(() => {
            state.update({ selection: { anchor: middle + 1 } }).state
        }, LARGE_RUNS)
        const scroll = measure(() => {
            state.update({ effects: moveDecorationWindow.of(scrollTo) }).state
        }, LARGE_RUNS)

        results.push([
            `${String(size).padStart(8)} chars`,
            `open ${open.toFixed(0)} ms`,
            `typing ${typing.toFixed(0)} ms`,
            `cursor ${cursorMove.toFixed(0)} ms`,
            `scroll ${scroll.toFixed(0)} ms`
        ].join('  '))

        expect(target.to - target.from).toBeLessThan(size)
        expect(open).toBeLessThan(LARGE_BUDGET_MS.open)
        expect(typing).toBeLessThan(LARGE_BUDGET_MS.typing)
        expect(cursorMove).toBeLessThan(LARGE_BUDGET_MS.cursor)
        expect(scroll).toBeLessThan(LARGE_BUDGET_MS.scroll)
    })

    afterAll(() => report('Live formatting on large notes (median)', results))
})
