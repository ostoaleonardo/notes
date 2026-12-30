import { splitLines } from '../split-lines'

describe('split lines', () => {
    test('splits on LF and tracks where each line starts', () => {
        expect(splitLines('ab\ncd')).toEqual([
            { text: 'ab', start: 0 },
            { text: 'cd', start: 3 }
        ])
    })

    test('splits on CRLF without keeping the carriage return', () => {
        expect(splitLines('ab\r\ncd\r\n')).toEqual([
            { text: 'ab', start: 0 },
            { text: 'cd', start: 4 },
            { text: '', start: 8 }
        ])
    })

    test('splits on a lone carriage return', () => {
        expect(splitLines('ab\rcd')).toEqual([
            { text: 'ab', start: 0 },
            { text: 'cd', start: 3 }
        ])
    })

    test('returns one empty line for empty text', () => {
        expect(splitLines('')).toEqual([{ text: '', start: 0 }])
    })
})
