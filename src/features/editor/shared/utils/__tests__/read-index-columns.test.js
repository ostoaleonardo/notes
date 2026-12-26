import { decodeReadIndex } from '../read-index-columns'

const columns = {
    version: 1,
    bodyStart: 12,
    blocks: {
        starts: [12, 388],
        lengths: [388, 8600],
        firstLines: [0, 9],
        lineCounts: [9, 30],
        forced: [1],
        useCounts: [2, 0],
        uses: [0, 0, 1, 2]
    },
    definitions: {
        starts: [9000, 40],
        lengths: [40, 60],
        footnote: [0]
    },
    footnotes: {
        labels: ['a', 'b'],
        references: [2, 1],
        firstBlocks: [0, 0]
    },
    headings: {
        levels: [1, 2],
        texts: ['Title', 'Part'],
        blocks: [0, 1]
    }
}

describe('read index columns', () => {
    test('rebuilds the blocks with absolute positions, flags and footnote uses', () => {
        expect(decodeReadIndex(columns).blocks).toEqual([
            {
                start: 12,
                end: 400,
                firstLine: 0,
                lineCount: 9,
                forced: false,
                footnotes: [{ index: 0, before: 0 }, { index: 1, before: 2 }]
            },
            {
                start: 400,
                end: 9000,
                firstLine: 9,
                lineCount: 30,
                forced: true,
                footnotes: []
            }
        ])
    })

    test('rebuilds the definitions marking which ones are footnotes', () => {
        expect(decodeReadIndex(columns).definitions).toEqual([
            { start: 9000, end: 9040, footnote: true },
            { start: 9040, end: 9100, footnote: false }
        ])
    })

    test('rebuilds the footnotes and the headings', () => {
        const index = decodeReadIndex(columns)

        expect(index.footnotes[1]).toEqual({ label: 'b', references: 1, firstBlock: 0 })
        expect(index.headings[1]).toEqual({ level: 2, text: 'Part', block: 1 })
        expect(index.bodyStart).toBe(12)
    })

    test('rebuilds an index without blocks, definitions or headings', () => {
        const empty = {
            version: 1,
            bodyStart: 0,
            blocks: {
                starts: [],
                lengths: [],
                firstLines: [],
                lineCounts: [],
                forced: [],
                useCounts: [],
                uses: []
            },
            definitions: { starts: [], lengths: [], footnote: [] },
            footnotes: { labels: [], references: [], firstBlocks: [] },
            headings: { levels: [], texts: [], blocks: [] }
        }

        expect(decodeReadIndex(empty)).toEqual({
            bodyStart: 0,
            blocks: [],
            definitions: [],
            footnotes: [],
            headings: []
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
