const isPlainObject = (value) => (
    value !== null && typeof value === 'object' && !Array.isArray(value)
)

export const parseRecents = (data) => {
    const { active, recents, ...rest } = isPlainObject(data) ? data : {}

    return {
        active: typeof active === 'string' ? active : '',
        recents: Array.isArray(recents) ? recents.filter((path) => typeof path === 'string') : [],
        rest
    }
}

export const serializeRecents = ({ active, recents, rest }) => ({ ...rest, active, recents })

export const registerRecentPath = (state, path, limit) => ({
    ...state,
    active: path,
    recents: [path, ...state.recents.filter((entry) => entry !== path)].slice(0, limit)
})

export const removeRecentPath = (state, path) => ({
    ...state,
    recents: state.recents.filter((entry) => entry !== path)
})

export const clearRecentPaths = (state) => ({ ...state, recents: [] })

export const clearActivePath = (state) => ({ ...state, active: '' })

export const isSameRecents = (first, second) => (
    first.active === second.active
    && first.recents.length === second.recents.length
    && first.recents.every((path, index) => path === second.recents[index])
)
