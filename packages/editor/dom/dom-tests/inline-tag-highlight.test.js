import { EditorState } from '@codemirror/state'
import { EditorView } from '@codemirror/view'
import { ensureSyntaxTree } from '@codemirror/language'
import { markdown } from '@codemirror/lang-markdown'
import { GFM } from '@lezer/markdown'

import { extensions } from '@notes/shared/syntax/note-parser'
import { inlineTagExtensions } from '@notes/editor/dom/inline-tag-highlight'

import { INLINE_TAG_CLASS } from '@notes/shared/constants/tags'

const mount = (doc, onPress = jest.fn()) => {
    const parent = document.createElement('div')
    document.body.appendChild(parent)

    const view = new EditorView({
        parent,
        state: EditorState.create({
            doc,
            extensions: [
                markdown({ extensions: [GFM, ...extensions] }),
                inlineTagExtensions({ current: onPress })
            ]
        })
    })

    ensureSyntaxTree(view.state, view.state.doc.length)
    view.dispatch({})

    return view
}

const highlighted = (view) => [...view.contentDOM.querySelectorAll(`.${INLINE_TAG_CLASS}`)]
    .map((element) => element.textContent)

describe('inline tag highlight', () => {
    test('marks every inline tag', () => {
        const view = mount('meeting #work and #home/garden')

        expect(highlighted(view)).toEqual(['#work', '#home/garden'])
    })

    test('ignores hashes inside code and headings', () => {
        const view = mount('# Heading\n`#code` text')

        expect(highlighted(view)).toEqual([])
    })

    test('updates the marks while typing', () => {
        const view = mount('plain ')

        view.dispatch({ changes: { from: 6, insert: '#new' } })
        ensureSyntaxTree(view.state, view.state.doc.length)
        view.dispatch({})

        expect(highlighted(view)).toEqual(['#new'])
    })
})
