import { EditorState } from '@codemirror/state'

import { readDocumentRanges } from '../virtual-read/document-ranges'

const view = (text) => ({ state: EditorState.create({ doc: text }) })
const index = (end) => ({ blocks: [{ start: 0, end }] })

describe('reading ranges from the editor document', () => {
    test('returns the text of each range in order', () => {
        expect(readDocumentRanges(view('abcdef'), '', index(6), [[0, 2], [4, 6]])).toEqual(['ab', 'ef'])
    })

    test('counts characters outside the basic plane as two units like the index does', () => {
        expect(readDocumentRanges(view('a\u{1f600}b'), '', index(4), [[3, 4]])).toEqual(['b'])
    })

    test('refuses to answer when the document no longer matches the index', () => {
        expect(() => readDocumentRanges(view('abc'), '', index(9), [[0, 1]])).toThrow('out of sync')
    })

    test('reads from the note text while the editor does not exist yet', () => {
        expect(readDocumentRanges(null, 'abc', index(3), [[1, 3]])).toEqual(['bc'])
    })

    test('refuses to answer when neither the editor nor a matching text exists', () => {
        expect(() => readDocumentRanges(null, '', index(3), [[0, 1]])).toThrow('out of sync')
    })
})
