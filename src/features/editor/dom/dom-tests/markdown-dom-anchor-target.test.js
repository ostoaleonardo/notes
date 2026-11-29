import { EditorState } from '@codemirror/state'
import { EditorView } from '@codemirror/view'

import { scrollToEditorTarget, scrollToPreviewTarget } from '@/features/editor/dom/markdown-dom-anchor-target'

import { BLOCK_HIGHLIGHT_CLASS, BLOCK_ID_ATTRIBUTE } from '@/shared/constants/block-refs'

const DOC = '# Intro\ntext\n## Next Steps\nfirst ^abc123\n## Next steps again'

beforeAll(() => {
    global.CSS = { escape: (value) => value }
})

const createView = () => new EditorView({ state: EditorState.create({ doc: DOC }) })

const cursorLine = (view) => view.state.doc.lineAt(view.state.selection.main.head).text

const createPreview = () => {
    const container = document.createElement('div')
    container.innerHTML = `
        <h1>Intro</h1>
        <h2>Next Steps</h2>
        <p ${BLOCK_ID_ATTRIBUTE}="abc123">first</p>
    `
    container.querySelectorAll('*').forEach((element) => { element.scrollIntoView = jest.fn() })

    return container
}

describe('jump to a target in the editor', () => {
    test('moves the cursor to the heading with the given name', () => {
        const view = createView()

        expect(scrollToEditorTarget(view, { anchor: 'next steps' })).toBe(true)
        expect(cursorLine(view)).toBe('## Next Steps')
    })

    test('moves the cursor to the heading at the given index', () => {
        const view = createView()

        scrollToEditorTarget(view, { headingIndex: 2 })

        expect(cursorLine(view)).toBe('## Next steps again')
    })

    test('moves the cursor to a block reference', () => {
        const view = createView()

        scrollToEditorTarget(view, { anchor: '^abc123' })

        expect(cursorLine(view)).toBe('first ^abc123')
    })

    test('reports a target that does not exist', () => {
        const view = createView()

        expect(scrollToEditorTarget(view, { anchor: 'missing' })).toBe(false)
        expect(view.state.selection.main.head).toBe(0)
    })
})

describe('jump to a target in read mode', () => {
    test('scrolls to the heading with the given name', () => {
        const container = createPreview()

        expect(scrollToPreviewTarget(container, { anchor: 'next steps' })).toBe(true)
        expect(container.querySelector('h2').scrollIntoView).toHaveBeenCalled()
    })

    test('scrolls to and highlights a block reference', () => {
        jest.useFakeTimers()
        const container = createPreview()
        const block = container.querySelector('p')

        scrollToPreviewTarget(container, { anchor: '^abc123' })

        expect(block.classList.contains(BLOCK_HIGHLIGHT_CLASS)).toBe(true)
        jest.runAllTimers()
        expect(block.classList.contains(BLOCK_HIGHLIGHT_CLASS)).toBe(false)
        jest.useRealTimers()
    })

    test('reports a target that does not exist', () => {
        expect(scrollToPreviewTarget(createPreview(), { headingIndex: 5 })).toBe(false)
    })
})
