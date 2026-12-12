import { getDateNames } from '../date-names'

describe('date names', () => {
    test('lists months, weekdays and meridiems in the order the core expects', () => {
        const names = getDateNames('en')

        expect(names).toHaveLength(40)
        expect(names.slice(0, 2)).toEqual(['January', 'February'])
        expect(names.slice(12, 14)).toEqual(['Jan', 'Feb'])
        expect(names.slice(24, 26)).toEqual(['Sunday', 'Monday'])
        expect(names.slice(31, 33)).toEqual(['Sun', 'Mon'])
        expect(names.slice(38)).toEqual(['am', 'pm'])
    })

    test('follows the language', () => {
        expect(getDateNames('es')[0]).toBe('enero')
    })

    test('reuses the names of a language already built', () => {
        expect(getDateNames('en')).toBe(getDateNames('en'))
    })
})
