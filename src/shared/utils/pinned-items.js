import { buildFolderPathById, buildNotePath, parseNotePath } from '@/shared/utils/note-path'

import { PATH_SEPARATOR, TEMPLATES_FOLDER_NAME } from '@/shared/constants/file-storage'
import { PINNED_TYPES } from '@/shared/constants/repository-state'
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

const isNoteItem = (item) => (
    item?.type === PINNED_TYPES.FILE && typeof item.path === 'string' && !item.subpath
)

const idToPath = (id, pathByFolderId) => {
    if (id.startsWith(TEMPLATE_TAB_PREFIX)) {
        return `${TEMPLATES_PREFIX}${id.slice(TEMPLATE_TAB_PREFIX.length)}`
    }

    const { folderId, filename } = parseNotePath(id)
    if (!pathByFolderId.has(folderId)) return null

    return joinPath(pathByFolderId.get(folderId), filename)
}

export const pinnedIdsFromItems = (items, folders) => {
    const pathByFolderId = buildFolderPathById(folders)
    const folderIdByPath = new Map([...pathByFolderId].map(([id, path]) => [path, id]))
    const ids = new Set()

    items.filter(isNoteItem).forEach(({ path }) => {
        if (path.startsWith(TEMPLATES_PREFIX)) {
            ids.add(`${TEMPLATE_TAB_PREFIX}${path.slice(TEMPLATES_PREFIX.length)}`)
            return
        }

        const { folderPath, filename } = splitPath(path)
        const folderId = folderIdByPath.get(folderPath)
        if (folderId !== undefined) ids.add(buildNotePath(folderId, filename))
    })

    return ids
}

export const pinnedItemsWithIds = ({ items, previousIds, nextIds, folders, now }) => {
    const pathByFolderId = buildFolderPathById(folders)
    const toPath = (id) => idToPath(id, pathByFolderId)

    const removed = new Set(
        [...previousIds].filter((id) => !nextIds.has(id)).map(toPath).filter(Boolean)
    )
    const present = new Set(items.filter(isNoteItem).map((item) => item.path))

    const kept = items.filter((item) => !(isNoteItem(item) && removed.has(item.path)))
    const added = [...nextIds]
        .filter((id) => !previousIds.has(id))
        .map(toPath)
        .filter((path) => path && !present.has(path))
        .map((path) => ({ type: PINNED_TYPES.FILE, ctime: now, path }))

    return [...kept, ...added]
}
