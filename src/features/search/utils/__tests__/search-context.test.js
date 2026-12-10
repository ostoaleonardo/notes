import { getSnippets, splitByRanges } from '../search-context'

const LINE = 'A big apple'
const LIMIT = 3

const highlighted = (query, matchCase) => {
    const [snippet] = getSnippets(LINE, { query, matchCase }, LIMIT)

    return snippet.ranges.map(([start, end]) => snippet.text.slice(start, end))
}

describe('search highlights', () => {
    test('marks every case when match case is off', () => {
        expect(highlighted('A', false)).toEqual(['A', 'a'])
    })

    test('marks only the typed case when match case is on', () => {
        expect(highlighted('A', true)).toEqual(['A'])
    })

    test('follows the match case operator', () => {
        expect(highlighted('match-case:A', false)).toEqual(['A'])
    })

    test('follows the ignore case operator over the match case button', () => {
        expect(highlighted('ignore-case:A', true)).toEqual(['A', 'a'])
    })

    test('marks regex matches with the same case rule', () => {
        expect(highlighted('/A/', true)).toEqual(['A'])
        expect(highlighted('/A/', false)).toEqual(['A', 'a'])
    })
})

describe('split by ranges', () => {
    test('separates the matched text from the rest', () => {
        expect(splitByRanges('A big apple', [[2, 5]])).toEqual([
            { text: 'A ', match: false },
            { text: 'big', match: true },
            { text: ' apple', match: false }
        ])
    })

    test('keeps the whole text when there are no ranges', () => {
        expect(splitByRanges('A big apple', [])).toEqual([{ text: 'A big apple', match: false }])
    })
})
