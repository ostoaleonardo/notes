const isPlainObject = (value) => (
    value !== null && typeof value === 'object' && !Array.isArray(value)
)

export const parseRepositories = (stored) => (
    (Array.isArray(stored) ? stored : [])
        .filter((item) => isPlainObject(item) && !item.parentId)
        .map(({ id, uri, name, createdAt }) => ({ id, uri, name, createdAt }))
)

export const parseFolderEntries = (stored) => (isPlainObject(stored) ? stored : {})
