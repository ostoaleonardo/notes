import { decodeReadIndex } from '../read-index-columns'

const columns = {
    version: 3,
    bodyStart: 12,
    blocks: {
        starts: [12, 388],
        lengths: [388, 8600],
        firstLines: [0, 9],
        lineCounts: [9, 30],
        forced: [1]
    },
    footnotes: 2
}

describe('read index columns', () => {
    test('rebuilds the blocks with absolute positions, and flags', () => {
        expect(decodeReadIndex(columns).blocks).toEqual([
            {
                position: 0,
                start: 12,
                end: 400,
                firstLine: 0,
                lineCount: 9,
                forced: false
            },
            {
                position: 1,
                start: 400,
                end: 9000,
                firstLine: 9,
                lineCount: 30,
                forced: true
            }
        ])
    })

    test('keeps the body start and the number of footnotes', () => {
        const index = decodeReadIndex(columns)

        expect(index.footnoteCount).toBe(2)
        expect(index.bodyStart).toBe(12)
    })

    test('rebuilds an index without blocks', () => {
        const empty = {
            version: 3,
            bodyStart: 0,
            blocks: {
                starts: [],
                lengths: [],
                firstLines: [],
                lineCounts: [],
                forced: []
            },
            footnotes: 0
        }

        expect(decodeReadIndex(empty)).toEqual({
            bodyStart: 0,
            blocks: [],
            footnoteCount: 0
        })
    })

    test('survives a trip through JSON', () => {
        const restored = JSON.parse(JSON.stringify(columns))

        expect(decodeReadIndex(restored)).toEqual(decodeReadIndex(columns))
    })

    test('rejects a format it does not know', () => {
        expect(() => decodeReadIndex({ ...columns, version: 99 })).toThrow('unsupported read index format')
    })
})
