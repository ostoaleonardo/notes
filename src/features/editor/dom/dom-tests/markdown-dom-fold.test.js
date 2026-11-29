import { EditorState } from '@codemirror/state'
import { ensureSyntaxTree, foldService } from '@codemirror/language'
import { markdown } from '@codemirror/lang-markdown'

import { headingFoldService } from '@/features/editor/dom/markdown-dom-fold'

const foldAt = (doc, lineNumber) => {
    const state = EditorState.create({ doc, extensions: [markdown(), headingFoldService] })
    ensureSyntaxTree(state, state.doc.length)

    const line = state.doc.line(lineNumber)
    const [fold] = state.facet(foldService)
    const range = fold(state, line.from, line.to)

    return range && state.sliceDoc(range.from, range.to)
}

describe('heading fold', () => {
    test('folds a section up to the next heading of the same level', () => {
        const doc = '# One\ntext\n## Sub\nmore\n# Two\nend'

        expect(foldAt(doc, 1)).toBe('\ntext\n## Sub\nmore')
    })

    test('folds a sub section up to the next heading of a higher level', () => {
        const doc = '# One\n## Sub\nmore\n# Two'

        expect(foldAt(doc, 2)).toBe('\nmore')
    })

    test('folds the last section to the end of the note', () => {
        expect(foldAt('# One\ntext\nmore', 1)).toBe('\ntext\nmore')
    })

    test('does not fold a heading without content', () => {
        expect(foldAt('# One\n# Two', 1)).toBeNull()
    })

    test('does not fold lines that are not headings', () => {
        expect(foldAt('text\nmore', 1)).toBeNull()
    })

    test('keeps code comments that look like headings inside the section', () => {
        const doc = '# One\n```sh\n# install\nnpm i\n```\nafter\n# Two'

        expect(foldAt(doc, 1)).toBe('\n```sh\n# install\nnpm i\n```\nafter')
    })
})
