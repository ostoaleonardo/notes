import { EditorState } from '@codemirror/state'

import { readDocumentRanges } from '../virtual-read/document-ranges'

const view = (text) => ({ state: EditorState.create({ doc: text }) })
const index = (end) => ({ blocks: [{ start: 0, end }] })

const read = (options) => readDocumentRanges({
    view: null,
    readRemote: jest.fn(),
    ranges: [[0, 1]],
    ...options
})

describe('reading ranges for the virtual reader', () => {
    test('returns the text of each range in order from the editor document', async () => {
        const result = await read({
            view: view('abcdef'),
            readIndex: index(6),
            ranges: [[0, 2], [4, 6]]
        })

        expect(result).toEqual(['ab', 'ef'])
    })

    test('counts characters outside the basic plane as two units like the index does', async () => {
        const result = await read({
            view: view('a\u{1f600}b'),
            readIndex: index(4),
            ranges: [[3, 4]]
        })

        expect(result).toEqual(['b'])
    })

    test('asks the note owner when the editor does not exist yet', async () => {
        const readRemote = jest.fn().mockResolvedValue(['bc'])

        const result = await read({ readIndex: index(3), ranges: [[1, 3]], readRemote })

        expect(result).toEqual(['bc'])
        expect(readRemote).toHaveBeenCalledWith([[1, 3]], 3)
    })

    test('asks the note owner when the editor document no longer matches the index', async () => {
        const readRemote = jest.fn().mockResolvedValue(['x'])

        await read({ view: view('abc'), readIndex: index(9), readRemote })

        expect(readRemote).toHaveBeenCalledWith([[0, 1]], 9)
    })

    test('passes on the failure of the note owner', async () => {
        const readRemote = jest.fn().mockRejectedValue(new Error('out of sync'))

        await expect(read({ readIndex: index(3), readRemote })).rejects.toThrow('out of sync')
    })
})
