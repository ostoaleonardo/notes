import { sameReadIndex } from '../read-index'

const index = (length = 10) => ({
    version: 1,
    bodyStart: 0,
    blocks: { starts: [0, length], lengths: [length, 10], useCounts: [0, 0], uses: [] },
    definitions: { starts: [5], lengths: [3], footnote: [] },
    footnotes: { labels: [], references: [], firstBlocks: [] },
    headings: { levels: [], texts: [], blocks: [] }
})

const withFootnote = (label, before) => ({
    ...index(),
    blocks: { ...index().blocks, useCounts: [1, 0], uses: [0, before] },
    footnotes: { labels: [label], references: [2], firstBlocks: [0] }
})

describe('read index comparison', () => {
    test('treats two indexes with the same columns as equal', () => {
        expect(sameReadIndex(index(), index())).toBe(true)
    })

    test('notices a moved block boundary', () => {
        expect(sameReadIndex(index(10), index(11))).toBe(false)
    })

    test('notices a different number of blocks', () => {
        const fewer = { ...index(), blocks: { ...index().blocks, starts: [0], lengths: [10] } }

        expect(sameReadIndex(index(), fewer)).toBe(false)
    })

    test('notices a different footnote label with the same boundaries', () => {
        expect(sameReadIndex(withFootnote('a', 0), withFootnote('b', 0))).toBe(false)
    })

    test('notices a different count of earlier references in a block', () => {
        expect(sameReadIndex(withFootnote('a', 0), withFootnote('a', 1))).toBe(false)
    })

    test('notices a heading that moved to another block', () => {
        const heading = (block) => ({
            ...index(),
            headings: { levels: [1], texts: ['A'], blocks: [block] }
        })

        expect(sameReadIndex(heading(1), heading(0))).toBe(false)
    })

    test('treats a missing index as different', () => {
        expect(sameReadIndex(null, index())).toBe(false)
    })
})
