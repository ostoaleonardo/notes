import { buildFolderPathById } from '@/shared/utils/note-path'
import { buildFolderIdByPath, noteIdToPath, notePathToId } from '@/shared/utils/note-ids'

import { PINNED_TYPES } from '@/shared/constants/repository-state'

const isNoteItem = (item) => (
    item?.type === PINNED_TYPES.FILE && typeof item.path === 'string' && !item.subpath
)

export const pinnedIdsFromItems = (items, folders) => {
    const folderIdByPath = buildFolderIdByPath(folders)

    return new Set(
        items
            .filter(isNoteItem)
            .map(({ path }) => notePathToId(path, folderIdByPath))
            .filter(Boolean)
    )
}

export const pinnedItemsWithIds = ({ items, previousIds, nextIds, folders, now }) => {
    const pathByFolderId = buildFolderPathById(folders)
    const toPath = (id) => noteIdToPath(id, pathByFolderId)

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
