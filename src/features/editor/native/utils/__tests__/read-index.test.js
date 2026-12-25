import { sameReadIndex } from '../read-index'

const index = (end = 10) => ({
    bodyStart: 0,
    blocks: [{ start: 0, end }, { start: end, end: 20 }],
    definitions: [{ start: 5, end: 8 }]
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

    test('treats a missing index as different', () => {
        expect(sameReadIndex(null, index())).toBe(false)
    })
})
