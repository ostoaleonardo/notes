import { EditorState } from '@codemirror/state'
import { CompletionContext } from '@codemirror/autocomplete'

import { knownTagsFacet, tagCompletionSource } from '@/features/editor/dom/tag-completion'

const complete = (doc, tags = ['work', 'work/meetings', 'homework', 'Personal']) => {
    const state = EditorState.create({ doc, extensions: [knownTagsFacet.of(tags)] })

    return tagCompletionSource(new CompletionContext(state, doc.length, false))
}

describe('tag completion', () => {
    test('suggests known tags containing the typed text, prefix matches first', () => {
        const result = complete('note #wor')

        expect(result.from).toBe('note #'.length)
        expect(result.options).toEqual([
            { label: 'work', boost: 1 },
            { label: 'work/meetings', boost: 1 },
            { label: 'homework', boost: 0 }
        ])
    })

    test('ignores case when matching', () => {
        expect(complete('#pers').options).toEqual([{ label: 'Personal', boost: 1 }])
    })

    test('does not suggest the tag already typed in full', () => {
        expect(complete('#homework')).toBeNull()
    })

    test('ignores a hash that is part of a word', () => {
        expect(complete('issue#wor')).toBeNull()
    })

    test('returns nothing without a hash before the cursor', () => {
        expect(complete('plain words')).toBeNull()
    })
})
