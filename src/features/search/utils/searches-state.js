import { DEFAULT_NOTE_SORT, NOTE_SORT_LABELS } from '@/shared/constants/note-sort'

const isPlainObject = (value) => (
    value !== null && typeof value === 'object' && !Array.isArray(value)
)

const isSavedEntry = (entry) => isPlainObject(entry) && typeof entry.query === 'string'

export const parseSearches = (data) => {
    const { saved, recent, sort, matchCase, moreContext, ...rest } = isPlainObject(data) ? data : {}

    return {
        sort: NOTE_SORT_LABELS[sort] ? sort : DEFAULT_NOTE_SORT,
        matchCase: matchCase === true,
        moreContext: moreContext === true,
        saved: Array.isArray(saved)
            ? saved.filter(isSavedEntry).map((entry) => ({
                query: entry.query,
                matchCase: entry.matchCase === true
            }))
            : [],
        recent: Array.isArray(recent) ? recent.filter((query) => typeof query === 'string') : [],
        rest
    }
}

export const serializeSearches = ({ saved, recent, sort, matchCase, moreContext, rest }) => ({
    ...rest,
    saved,
    recent,
    sort,
    matchCase,
    moreContext
})

export const isSameSearches = (first, second) => (
    first.sort === second.sort
    && first.matchCase === second.matchCase
    && first.moreContext === second.moreContext
    && first.saved.length === second.saved.length
    && first.recent.length === second.recent.length
    && first.saved.every((entry, index) => (
        entry.query === second.saved[index].query
        && entry.matchCase === second.saved[index].matchCase
    ))
    && first.recent.every((query, index) => query === second.recent[index])
)

export const toggleSavedSearch = (state, query, matchCase) => {
    const trimmed = query.trim()
    if (!trimmed) return state

    const exists = state.saved.some((entry) => entry.query === trimmed)

    return {
        ...state,
        saved: exists
            ? state.saved.filter((entry) => entry.query !== trimmed)
            : [{ query: trimmed, matchCase }, ...state.saved]
    }
}

export const removeSavedSearch = (state, query) => ({
    ...state,
    saved: state.saved.filter((entry) => entry.query !== query)
})

export const registerRecentSearch = (state, query, limit) => (
    query
        ? {
            ...state,
            recent: [query, ...state.recent.filter((entry) => entry !== query)].slice(0, limit)
        }
        : state
)

export const removeRecentSearch = (state, query) => ({
    ...state,
    recent: state.recent.filter((entry) => entry !== query)
})
