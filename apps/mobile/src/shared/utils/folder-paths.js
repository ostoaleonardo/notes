import { PATH_SEPARATOR } from '@/shared/constants/file-storage'
import { splitPath } from '@/shared/utils/note-path'

export const ROOT_FOLDER_PATH = ''

export const parentFolderPath = (path) => splitPath(path).folderPath

export const folderNameOf = (path) => splitPath(path).filename

export const isFolderWithin = (path, ancestor) => (
    ancestor === ROOT_FOLDER_PATH || path === ancestor || path.startsWith(ancestor + PATH_SEPARATOR)
)

export const renameFolderPath = (path, from, to) => {
    if (path === from) return to

    return path.startsWith(from + PATH_SEPARATOR) ? to + path.slice(from.length) : path
}

export const buildRepositoryFolders = (repository, entries) => [
    {
        path: ROOT_FOLDER_PATH,
        repositoryId: repository.id,
        name: repository.name,
        parentPath: null,
        depth: 0
    },
    ...entries.map(({ path }) => ({
        repositoryId: repository.id,
        path,
        name: folderNameOf(path),
        parentPath: parentFolderPath(path),
        depth: path.split(PATH_SEPARATOR).length
    }))
]

export const getDescendantFolders = (folders, path) => (
    folders
        .filter((folder) => folder.path !== path && isFolderWithin(folder.path, path))
        .map((folder) => ({ ...folder, depth: folder.depth - (path ? path.split(PATH_SEPARATOR).length : 0) - 1 }))
)

export const findFolder = (folders, path) => folders.find((folder) => folder.path === path)

export const hasVanishedPaths = (previous, next) => {
    const present = new Set(next)

    return previous.some((path) => !present.has(path))
}
