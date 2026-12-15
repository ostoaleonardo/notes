import { folderNameOf } from '@/shared/utils/folder-paths'

const isPlainObject = (value) => (
    value !== null && typeof value === 'object' && !Array.isArray(value)
)

export const needsPathMigration = (stored) => (
    Array.isArray(stored) && stored.some((item) => isPlainObject(item) && !item.rootPath)
)

export const parseRepositories = (stored, pathFromTreeUri) => (
    (Array.isArray(stored) ? stored : [])
        .filter((item) => isPlainObject(item) && !item.parentId)
        .map(({ id, rootPath, uri, createdAt }) => ({
            id,
            rootPath: rootPath ?? pathFromTreeUri(uri),
            createdAt
        }))
        .filter((repository) => repository.rootPath)
        .map((repository) => ({ ...repository, name: folderNameOf(repository.rootPath) }))
)

export const serializeRepositories = (repositories) => JSON.stringify(
    repositories.map(({ id, rootPath, createdAt }) => ({ id, rootPath, createdAt }))
)

export const parseFolderEntries = (stored) => (isPlainObject(stored) ? stored : {})
