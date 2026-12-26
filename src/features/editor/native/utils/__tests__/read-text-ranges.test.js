import { readTextRanges } from '../read-text-ranges'

describe('reading ranges of the note text', () => {
    test('returns the text of each range in order', () => {
        expect(readTextRanges('abcdef', [[0, 2], [4, 6]], 6)).toEqual(['ab', 'ef'])
    })

    test('counts characters outside the basic plane as two units', () => {
        expect(readTextRanges('a\u{1f600}b', [[3, 4]], 4)).toEqual(['b'])
    })

    test('refuses to answer when the text no longer has the length of the index', () => {
        expect(() => readTextRanges('abc', [[0, 1]], 9)).toThrow('out of sync')
    })
})
