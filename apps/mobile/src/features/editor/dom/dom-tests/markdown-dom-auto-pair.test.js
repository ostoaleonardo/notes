import { EditorState } from '@codemirror/state'
import { EditorView, runScopeHandlers } from '@codemirror/view'
import { markdown } from '@codemirror/lang-markdown'
import { ensureSyntaxTree } from '@codemirror/language'

import { markdownAutoPair } from '@/features/editor/dom/markdown-dom-auto-pair'

const createView = (doc, anchor, head = anchor) => {
    const view = new EditorView({
        state: EditorState.create({
            doc,
            selection: { anchor, head },
            extensions: [markdown(), markdownAutoPair]
        })
    })

    ensureSyntaxTree(view.state, view.state.doc.length)

    return view
}

const type = (view, text) => {
    const { from, to } = view.state.selection.main
    const handlers = view.state.facet(EditorView.inputHandler)

    return handlers.some((handler) => handler(view, from, to, text, () => null))
}

const pressBackspace = (view) => runScopeHandlers(
    view,
    new KeyboardEvent('keydown', { key: 'Backspace' }),
    'editor'
)

const textWithCursor = (view) => {
    const doc = view.state.doc.toString()
    const head = view.state.selection.main.head

    return `${doc.slice(0, head)}|${doc.slice(head)}`
}

describe('markdown auto pair', () => {
    test('closes a marker typed before a space', () => {
        const view = createView('say ', 4)

        expect(type(view, '*')).toBe(true)
        expect(textWithCursor(view)).toBe('say *|*')
    })

    test('wraps the selected text', () => {
        const view = createView('say word', 4, 8)

        type(view, '_')

        expect(view.state.doc.toString()).toBe('say _word_')
        expect(view.state.sliceDoc(view.state.selection.main.from, view.state.selection.main.to)).toBe('word')
    })

    test('steps over the closing marker instead of typing another', () => {
        const view = createView('*bold*', 5)

        type(view, '*')

        expect(textWithCursor(view)).toBe('*bold*|')
    })

    test('turns an empty pair into a double marker', () => {
        const view = createView('**', 1)

        type(view, '*')

        expect(textWithCursor(view)).toBe('**|**')
    })

    test('leaves markers typed right after a word alone', () => {
        const view = createView('word', 4)

        expect(type(view, '*')).toBe(false)
        expect(view.state.doc.toString()).toBe('word')
    })

    test('leaves characters that are not markers alone', () => {
        const view = createView('', 0)

        expect(type(view, '(')).toBe(false)
    })

    test('does not pair inside inline code', () => {
        const view = createView('`code `', 6)

        expect(type(view, '*')).toBe(false)
    })

    test('does not pair inside a fenced code block', () => {
        const doc = '```\nlet x \n```'
        const view = createView(doc, doc.indexOf('x ') + 2)

        expect(type(view, '_')).toBe(false)
    })

    test('backspace removes both halves of an empty pair', () => {
        const view = createView('say **', 5)

        expect(pressBackspace(view)).toBe(true)
        expect(textWithCursor(view)).toBe('say |')
    })

    test('backspace keeps a pair that has content', () => {
        const view = createView('say *a*', 5)

        expect(pressBackspace(view)).toBe(false)
    })
})
