import { EditorState } from '@codemirror/state'
import { EditorView } from '@codemirror/view'

import { buildInvalidFrontmatterHighlight } from '@/features/editor/dom/markdown-dom-invalid-frontmatter'

const COLOR = 'rgb(255, 0, 0)'

const mount = (doc) => new EditorView({
    parent: document.body,
    state: EditorState.create({ doc, extensions: [buildInvalidFrontmatterHighlight(COLOR)] })
})

const highlightedLines = (view) => [...view.contentDOM.querySelectorAll('.cm-line')]
    .filter((line) => line.style.backgroundColor === COLOR)
    .map((line) => line.textContent)

describe('invalid frontmatter highlight', () => {
    test('marks the lines of a frontmatter that cannot be parsed', () => {
        const view = mount('---\ntags: [open\n---\nbody')

        expect(highlightedLines(view)).toEqual(expect.arrayContaining(['tags: [open']))
        expect(highlightedLines(view)).not.toContain('body')
    })

    test('leaves a valid frontmatter alone', () => {
        const view = mount('---\ntags: [a]\n---\nbody')

        expect(highlightedLines(view)).toEqual([])
    })

    test('clears the mark once the frontmatter is fixed', () => {
        const view = mount('---\ntags: [open\n---\nbody')
        const from = view.state.doc.toString().indexOf('[open') + '[open'.length

        view.dispatch({ changes: { from, insert: ']' } })

        expect(highlightedLines(view)).toEqual([])
    })
})
