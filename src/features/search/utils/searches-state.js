const isPlainObject = (value) => (
    value !== null && typeof value === 'object' && !Array.isArray(value)
)

const isSavedEntry = (entry) => isPlainObject(entry) && typeof entry.query === 'string'

export const parseSearches = (data) => {
    const { saved, recent, ...rest } = isPlainObject(data) ? data : {}

    return {
        saved: Array.isArray(saved)
            ? saved.filter(isSavedEntry).map(({ query, matchCase }) => ({
                query,
                matchCase: matchCase === true
            }))
            : [],
        recent: Array.isArray(recent) ? recent.filter((query) => typeof query === 'string') : [],
        rest
    }
}

export const serializeSearches = ({ saved, recent, rest }) => ({ ...rest, saved, recent })

export const isSameSearches = (first, second) => (
    first.saved.length === second.saved.length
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
