import { sameReadIndex } from '../read-index'

const index = (end = 10) => ({
    bodyStart: 0,
    blocks: [
        { start: 0, end, footnotes: [] },
        { start: end, end: 20, footnotes: [] }
    ],
    definitions: [{ start: 5, end: 8 }],
    footnotes: [],
    headings: []
})

const withFootnotes = (label, before) => ({
    ...index(),
    blocks: [{ start: 0, end: 10, footnotes: [{ index: 0, before }] }, { start: 10, end: 20, footnotes: [] }],
    footnotes: [{ label, references: 2, firstBlock: 0 }]
})

describe('read index comparison', () => {
    test('treats two indexes with the same boundaries as equal', () => {
        expect(sameReadIndex(index(), index())).toBe(true)
    })

    test('notices a moved block boundary', () => {
        expect(sameReadIndex(index(10), index(11))).toBe(false)
    })

    test('notices a different number of blocks', () => {
        expect(sameReadIndex(index(), { ...index(), blocks: [] })).toBe(false)
    })

    test('notices a different footnote label with the same boundaries', () => {
        expect(sameReadIndex(withFootnotes('a', 0), withFootnotes('b', 0))).toBe(false)
    })

    test('notices a different count of earlier references in a block', () => {
        expect(sameReadIndex(withFootnotes('a', 0), withFootnotes('a', 1))).toBe(false)
    })

    test('notices a heading that moved to another block', () => {
        const moved = { ...index(), headings: [{ level: 1, text: 'A', block: 1 }] }
        const original = { ...index(), headings: [{ level: 1, text: 'A', block: 0 }] }

        expect(sameReadIndex(moved, original)).toBe(false)
    })

    test('treats a missing index as different', () => {
        expect(sameReadIndex(null, index())).toBe(false)
    })
})
