import {
    isSameSearches,
    parseSearches,
    registerRecentSearch,
    removeRecentSearch,
    removeSavedSearch,
    serializeSearches,
    toggleSavedSearch
} from '../searches-state'

import { DEFAULT_NOTE_SORT, NOTE_SORTS } from '@/shared/constants/note-sort'

const empty = parseSearches(null)

describe('parse searches', () => {
    test('returns an empty state for invalid data', () => {
        expect(empty).toEqual({
            saved: [],
            recent: [],
            sort: DEFAULT_NOTE_SORT,
            matchCase: false,
            moreContext: false,
            rest: {}
        })
        expect(parseSearches([])).toEqual(empty)
    })

    test('keeps saved searches with a string query and defaults match case', () => {
        const state = parseSearches({
            saved: [{ query: 'a', matchCase: true }, { query: 'b' }, { query: 1 }, 'c']
        })

        expect(state.saved).toEqual([
            { query: 'a', matchCase: true },
            { query: 'b', matchCase: false }
        ])
    })

    test('keeps only string recent searches', () => {
        expect(parseSearches({ recent: ['a', 1, null] }).recent).toEqual(['a'])
    })

    test('preserves unknown fields when serializing', () => {
        expect(serializeSearches(parseSearches({ extra: 1 }))).toEqual({
            extra: 1,
            saved: [],
            recent: [],
            sort: DEFAULT_NOTE_SORT,
            matchCase: false,
            moreContext: false
        })
    })

    test('keeps valid search options and falls back on invalid ones', () => {
        const state = parseSearches({ sort: NOTE_SORTS.NAME_DESC, matchCase: true, moreContext: 1 })

        expect(state.sort).toBe(NOTE_SORTS.NAME_DESC)
        expect(state.matchCase).toBe(true)
        expect(state.moreContext).toBe(false)
        expect(parseSearches({ sort: 'removed' }).sort).toBe(DEFAULT_NOTE_SORT)
    })
})

describe('toggle saved search', () => {
    test('saves the trimmed query with its match case', () => {
        const state = toggleSavedSearch(empty, '  tag:work  ', true)

        expect(state.saved).toEqual([{ query: 'tag:work', matchCase: true }])
    })

    test('removes the entry when the same query is toggled again', () => {
        const saved = toggleSavedSearch(empty, 'tag:work', false)

        expect(toggleSavedSearch(saved, 'tag:work', false).saved).toEqual([])
    })

    test('puts the new search before the existing ones', () => {
        const saved = toggleSavedSearch(empty, 'a', false)

        expect(toggleSavedSearch(saved, 'b', false).saved.map((entry) => entry.query)).toEqual([
            'b',
            'a'
        ])
    })

    test('ignores a blank query', () => {
        expect(toggleSavedSearch(empty, '   ', false)).toBe(empty)
    })
})

describe('remove saved search', () => {
    test('removes the entry with the matching query', () => {
        const state = toggleSavedSearch(toggleSavedSearch(empty, 'a', false), 'b', false)

        expect(removeSavedSearch(state, 'a').saved.map((entry) => entry.query)).toEqual(['b'])
    })
})

describe('recent searches', () => {
    const state = { ...empty, recent: ['a', 'b'] }

    test('registers a query first without duplicates', () => {
        expect(registerRecentSearch(state, 'b', 5).recent).toEqual(['b', 'a'])
    })

    test('drops the oldest queries over the limit', () => {
        expect(registerRecentSearch(state, 'c', 2).recent).toEqual(['c', 'a'])
    })

    test('ignores an empty query', () => {
        expect(registerRecentSearch(state, '', 5)).toBe(state)
    })

    test('removes a query', () => {
        expect(removeRecentSearch(state, 'a').recent).toEqual(['b'])
    })
})

describe('compare searches states', () => {
    const state = {
        ...empty,
        saved: [{ query: 'a', matchCase: false }],
        recent: ['x']
    }

    test('treats equal states as the same', () => {
        expect(isSameSearches(state, { ...state })).toBe(true)
    })

    test('detects different saved or recent lists', () => {
        const otherSaved = [{ query: 'a', matchCase: true }]

        expect(isSameSearches(state, { ...state, saved: otherSaved })).toBe(false)
        expect(isSameSearches(state, { ...state, recent: [] })).toBe(false)
    })
})
