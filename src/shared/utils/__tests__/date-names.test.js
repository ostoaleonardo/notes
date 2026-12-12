import { getDateNames } from '../date-names'

describe('date names', () => {
    test('lists months, weekdays and meridiems in the order the core expects', () => {
        const names = getDateNames('en')

        expect(names).toHaveLength(71)
        expect(names.slice(0, 2)).toEqual(['January', 'February'])
        expect(names.slice(12, 14)).toEqual(['Jan', 'Feb'])
        expect(names.slice(24, 26)).toEqual(['Sunday', 'Monday'])
        expect(names.slice(31, 33)).toEqual(['Sun', 'Mon'])
        expect(names.slice(38, 40)).toEqual(['am', 'pm'])
    })

    describe('day ordinals', () => {
        const ordinals = (language) => getDateNames(language).slice(40)

        test('lists one ordinal per day of the month', () => {
            expect(ordinals('en')).toHaveLength(31)
        })

        test('follows the english rule for st, nd, rd and th', () => {
            const english = ordinals('en')

            expect([english[0], english[1], english[2], english[3]])
                .toEqual(['1st', '2nd', '3rd', '4th'])
            expect([english[10], english[11], english[12]]).toEqual(['11th', '12th', '13th'])
            expect([english[20], english[21], english[22]]).toEqual(['21st', '22nd', '23rd'])
        })

        test.each([
            ['es', '12º'],
            ['fr', '12e'],
            ['de', '12.'],
            ['sv', '12:e'],
            ['ru', '12-го'],
            ['ja', '12日'],
            ['ko', '12일'],
            ['ar', '12'],
            ['nl', '12de'],
            ['tr', '12\'nci']
        ])('writes the day in %s as %s', (language, expected) => {
            expect(ordinals(language)[11]).toBe(expected)
        })

        test.each([
            ['fr', '1er'],
            ['sv', '2:a'],
            ['nl', '1ste'],
            ['nl', '8ste'],
            ['nl', '20ste']
        ])('uses the special form in %s for %s', (language, expected) => {
            const day = Number.parseInt(expected, 10)

            expect(ordinals(language)[day - 1]).toBe(expected)
        })

        test('falls back to the plain number for an unknown language', () => {
            expect(ordinals('xx')[11]).toBe('12')
        })
    })

    test('follows the language', () => {
        expect(getDateNames('es')[0]).toBe('enero')
    })

    test('reuses the names of a language already built', () => {
        expect(getDateNames('en')).toBe(getDateNames('en'))
    })
})
