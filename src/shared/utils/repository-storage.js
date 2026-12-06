const isPlainObject = (value) => (
    value !== null && typeof value === 'object' && !Array.isArray(value)
)

export const needsPathMigration = (stored) => (
    Array.isArray(stored) && stored.some((item) => isPlainObject(item) && !item.rootPath)
)

export const parseRepositories = (stored, pathFromTreeUri) => (
    (Array.isArray(stored) ? stored : [])
        .filter((item) => isPlainObject(item) && !item.parentId)
        .map(({ id, rootPath, uri, name, createdAt }) => ({
            id,
            rootPath: rootPath ?? pathFromTreeUri(uri),
            name,
            createdAt
        }))
        .filter((repository) => repository.rootPath)
)

export const parseFolderEntries = (stored) => (isPlainObject(stored) ? stored : {})
