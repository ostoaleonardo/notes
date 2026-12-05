import {
    clearActivePath,
    clearRecentPaths,
    isSameRecents,
    parseRecents,
    registerRecentPath,
    removeRecentPath,
    serializeRecents
} from '../recents-state'

describe('parse recents', () => {
    test('returns an empty state for invalid data', () => {
        expect(parseRecents(null)).toEqual({ active: '', recents: [], rest: {} })
        expect(parseRecents([])).toEqual({ active: '', recents: [], rest: {} })
    })

    test('keeps only string paths', () => {
        const state = parseRecents({ active: 'a.md', recents: ['a.md', 1, null] })

        expect(state.recents).toEqual(['a.md'])
    })

    test('preserves unknown fields', () => {
        const state = parseRecents({ active: '', recents: [], extra: 1 })

        expect(serializeRecents(state)).toEqual({ active: '', recents: [], extra: 1 })
    })
})

describe('update recents', () => {
    const state = { active: 'a.md', recents: ['a.md', 'b.md'], rest: {} }

    test('registers a path first and active', () => {
        expect(registerRecentPath(state, 'c.md', 10)).toMatchObject({
            active: 'c.md',
            recents: ['c.md', 'a.md', 'b.md']
        })
    })

    test('does not duplicate an existing path', () => {
        expect(registerRecentPath(state, 'b.md', 10).recents).toEqual(['b.md', 'a.md'])
    })

    test('drops the oldest paths over the limit', () => {
        expect(registerRecentPath(state, 'c.md', 2).recents).toEqual(['c.md', 'a.md'])
    })

    test('removes a path', () => {
        expect(removeRecentPath(state, 'a.md').recents).toEqual(['b.md'])
    })

    test('clears the list', () => {
        expect(clearRecentPaths(state).recents).toEqual([])
    })

    test('clears the active path', () => {
        expect(clearActivePath(state).active).toBe('')
    })

    test('compares states by active path and list', () => {
        expect(isSameRecents(state, { ...state })).toBe(true)
        expect(isSameRecents(state, { ...state, active: 'b.md' })).toBe(false)
        expect(isSameRecents(state, { ...state, recents: ['a.md'] })).toBe(false)
    })
})
