import { EditorState, StateEffect, Text } from '@codemirror/state'
import { ensureSyntaxTree } from '@codemirror/language'
import { markdown } from '@codemirror/lang-markdown'
import { GFM } from '@lezer/markdown'

import { liveFormatting } from '../live-formatting/live-formatting'
import {
    decorationWindowField,
    moveDecorationWindow,
    nextWindow,
    windowAround
} from '../live-formatting/decoration-window'
import { buildDocument } from '../../../../apps/mobile/jest/perf-fixtures'

import {
    DECORATION_FULL_DOC_MAX_CHARS,
    DECORATION_WINDOW_MARGIN_CHARS,
    DECORATION_WINDOW_MAX_CHARS,
    DECORATION_WINDOW_SAFE_MARGIN_CHARS
} from '@notes/editor/dom/constants/decoration-window'

const LARGE_DOC_SIZE = DECORATION_FULL_DOC_MAX_CHARS * 4
const PARSE_BUDGET_MS = 60000
const VIEWPORT_CHARS = 2000
const LINE_CHARS = 50
const WINDOW_EDGE_TOLERANCE = 200

const createState = (doc, anchor = 0) => {
    const parsed = EditorState.create({
        doc,
        selection: { anchor },
        extensions: [markdown({ extensions: GFM })]
    })

    ensureSyntaxTree(parsed, doc.length, PARSE_BUDGET_MS)

    return parsed.update({ effects: StateEffect.appendConfig.of(liveFormatting) }).state
}

const decoratedRanges = (state) => {
    const found = []

    state.field(liveFormatting).between(0, state.doc.length, (from, to) => {
        found.push({ from, to })
    })

    return found
}

const textOfLength = (length) => Text.of(
    Array.from({ length: Math.ceil(length / LINE_CHARS) }, () => ' '.repeat(LINE_CHARS - 1))
)

describe('decoration window of a small note', () => {
    test('covers the whole document', () => {
        const doc = buildDocument(DECORATION_FULL_DOC_MAX_CHARS / 2)
        const state = createState(doc, 100)

        expect(state.field(decorationWindowField)).toMatchObject({ from: 0, to: doc.length })
    })

    test('decorates the end of the document as well as the start', () => {
        const doc = buildDocument(DECORATION_FULL_DOC_MAX_CHARS / 2)
        const ranges = decoratedRanges(createState(doc))

        expect(ranges[ranges.length - 1].to).toBeGreaterThan(doc.length - 500)
    })
})

describe('decoration window of a large note', () => {
    const doc = buildDocument(LARGE_DOC_SIZE)

    test('covers the surroundings of the cursor only', () => {
        const middle = Math.floor(doc.length / 2)
        const window = createState(doc, middle).field(decorationWindowField)

        expect(window.from).toBeGreaterThan(middle - DECORATION_WINDOW_MARGIN_CHARS - 200)
        expect(window.to).toBeLessThan(middle + DECORATION_WINDOW_MARGIN_CHARS + 200)
    })

    test('decorates only inside the window', () => {
        const state = createState(doc, 0)
        const { to } = state.field(decorationWindowField)
        const ranges = decoratedRanges(state)

        expect(ranges.length).toBeGreaterThan(0)
        expect(Math.max(...ranges.map((range) => range.from))).toBeLessThanOrEqual(to + WINDOW_EDGE_TOLERANCE)
    })

    test('decorates the new area and drops the old one when the window moves', () => {
        const state = createState(doc, 0)
        const target = windowAround(state.doc, doc.length - 1, doc.length - 1)
        const moved = state.update({ effects: moveDecorationWindow.of(target) }).state
        const ranges = decoratedRanges(moved)

        expect(moved.field(decorationWindowField)).toMatchObject(target)
        expect(Math.min(...ranges.map((range) => range.from))).toBeGreaterThanOrEqual(target.from - 200)
        expect(Math.max(...ranges.map((range) => range.to))).toBeGreaterThan(doc.length - 500)
    })

    test('keeps decorating while typing inside the window', () => {
        const state = createState(doc, 0)
        const before = decoratedRanges(state).length
        const typed = state.update({ changes: { from: 0, insert: '**bold**\n\n' } }).state

        expect(decoratedRanges(typed).length).toBeGreaterThan(before)
    })

    test('keeps the window around the cursor while typing', () => {
        const state = createState(doc, 0)
        const typed = state.update({ changes: { from: 0, insert: 'x'.repeat(50) } }).state
        const window = typed.field(decorationWindowField)

        expect(window.from).toBe(0)
        expect(window.to).toBe(state.field(decorationWindowField).to + 50)
    })

    test('does not decorate the text typed outside the window', () => {
        const state = createState(doc, 0)
        const before = decoratedRanges(state).length
        const typed = state.update({ changes: { from: doc.length, insert: '\n**far**' } }).state

        expect(decoratedRanges(typed).length).toBe(before)
    })

    test('marks the window as parsed once the tree reaches its end', () => {
        expect(createState(doc, 0).field(decorationWindowField).parsed).toBe(true)
    })
})

describe('next decoration window', () => {
    const doc = textOfLength(LARGE_DOC_SIZE)
    const middle = Math.floor(doc.length / 2)
    const around = windowAround(doc, middle, middle + VIEWPORT_CHARS)

    test('stays when the viewport is well inside the window', () => {
        expect(nextWindow(doc, around, { from: middle, to: middle + VIEWPORT_CHARS })).toBeNull()
    })

    test('moves when the viewport gets close to the start of the window', () => {
        const viewport = { from: around.from + DECORATION_WINDOW_SAFE_MARGIN_CHARS - 1, to: middle }

        expect(nextWindow(doc, around, viewport)).not.toBeNull()
    })

    test('moves when the viewport gets close to the end of the window', () => {
        const viewport = { from: middle, to: around.to - DECORATION_WINDOW_SAFE_MARGIN_CHARS + 1 }

        expect(nextWindow(doc, around, viewport)).not.toBeNull()
    })

    test('does not move when the window already touches the start of the document', () => {
        const start = windowAround(doc, 0, VIEWPORT_CHARS)

        expect(nextWindow(doc, start, { from: 0, to: VIEWPORT_CHARS })).toBeNull()
    })

    test('does not move when the window already touches the end of the document', () => {
        const end = windowAround(doc, doc.length - VIEWPORT_CHARS, doc.length)
        const viewport = { from: doc.length - VIEWPORT_CHARS, to: doc.length }

        expect(nextWindow(doc, end, viewport)).toBeNull()
    })

    test('shrinks a window that grew past the limit', () => {
        const grown = { from: 0, to: DECORATION_WINDOW_MAX_CHARS + 1 }
        const viewport = { from: 1000, to: 1000 + VIEWPORT_CHARS }
        const next = nextWindow(doc, grown, viewport)

        expect(next.to - next.from).toBeLessThan(grown.to - grown.from)
    })

    test('widens to the whole document when the document becomes small', () => {
        const small = textOfLength(DECORATION_FULL_DOC_MAX_CHARS / 2)

        expect(nextWindow(small, { from: 10, to: 100 }, { from: 0, to: 50 })).toEqual({ from: 0, to: small.length })
    })

    test('snaps both edges to whole lines', () => {
        const lines = Text.of(
            Array.from({ length: LARGE_DOC_SIZE / LINE_CHARS }, (_, index) => `line ${index} `.padEnd(LINE_CHARS - 1, 'x'))
        )
        const window = windowAround(lines, lines.length / 2, lines.length / 2)

        expect(lines.lineAt(window.from).from).toBe(window.from)
        expect(lines.lineAt(window.to).to).toBe(window.to)
    })
})
