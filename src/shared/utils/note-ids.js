import { buildFolderPathById, buildNotePath, parseNotePath } from '@/shared/utils/note-path'

import { PATH_SEPARATOR, TEMPLATES_FOLDER_NAME } from '@/shared/constants/file-storage'
import { TEMPLATE_TAB_PREFIX } from '@/shared/constants/tabs'

const TEMPLATES_PREFIX = `${TEMPLATES_FOLDER_NAME}${PATH_SEPARATOR}`

const joinPath = (folderPath, filename) => (
    folderPath ? `${folderPath}${PATH_SEPARATOR}${filename}` : filename
)

const splitPath = (path) => {
    const index = path.lastIndexOf(PATH_SEPARATOR)
    if (index === -1) return { folderPath: '', filename: path }

    return {
        folderPath: path.slice(0, index),
        filename: path.slice(index + PATH_SEPARATOR.length)
    }
}

export const buildFolderIdByPath = (folders) => (
    new Map([...buildFolderPathById(folders)].map(([id, path]) => [path, id]))
)

export const noteIdToPath = (id, pathByFolderId) => {
    if (id.startsWith(TEMPLATE_TAB_PREFIX)) {
        return `${TEMPLATES_PREFIX}${id.slice(TEMPLATE_TAB_PREFIX.length)}`
    }

    const { folderId, filename } = parseNotePath(id)
    if (!pathByFolderId.has(folderId)) return null

    return joinPath(pathByFolderId.get(folderId), filename)
}

export const notePathToId = (path, folderIdByPath) => {
    if (path.startsWith(TEMPLATES_PREFIX)) {
        return `${TEMPLATE_TAB_PREFIX}${path.slice(TEMPLATES_PREFIX.length)}`
    }

    const { folderPath, filename } = splitPath(path)
    const folderId = folderIdByPath.get(folderPath)

    return folderId === undefined ? null : buildNotePath(folderId, filename)
}
