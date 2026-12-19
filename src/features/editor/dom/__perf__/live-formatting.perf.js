import { EditorState, StateEffect } from '@codemirror/state'
import { ensureSyntaxTree } from '@codemirror/language'
import { markdown } from '@codemirror/lang-markdown'
import { GFM } from '@lezer/markdown'

import { liveFormatting } from '../live-formatting/live-formatting'
import { buildDocument, measure, report } from '../../../../../jest/perf-fixtures'

const SIZES = [1500, 7000, 30000, 120000]
const LARGE_SIZES = [1000000, 5000000]
const LARGE_RUNS = 3

const parseDocument = (doc) => {
    const parsed = EditorState.create({
        doc,
        selection: { anchor: 0 },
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

    test.each(LARGE_SIZES)('opens and edits a %i character note', (size) => {
        const doc = buildDocument(size)
        const parsed = parseDocument(doc)
        const middle = Math.floor(doc.length / 2)
        const state = addLiveFormatting(parsed)

        const open = measure(() => addLiveFormatting(parsed), LARGE_RUNS)
        const typing = measure(() => {
            state.update({ changes: { from: middle, insert: 'x' } }).state
        }, LARGE_RUNS)
        const cursorMove = measure(() => {
            state.update({ selection: { anchor: middle } }).state
        }, LARGE_RUNS)

        results.push(
            `${String(size).padStart(8)} chars  open ${open.toFixed(0)} ms  typing ${typing.toFixed(0)} ms  cursor ${cursorMove.toFixed(0)} ms`
        )
    })

    afterAll(() => report('Live formatting on large notes (median)', results))
})
