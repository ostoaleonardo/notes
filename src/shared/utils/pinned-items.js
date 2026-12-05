import { noteIdToPath, notePathToId } from '@/shared/utils/note-ids'

import { PINNED_TYPES } from '@/shared/constants/repository-state'

const isNoteItem = (item) => (
    item?.type === PINNED_TYPES.FILE && typeof item.path === 'string' && !item.subpath
)

export const pinnedIdsFromItems = (items) => new Set(
    items.filter(isNoteItem).map(({ path }) => notePathToId(path))
)

export const pinnedItemsWithIds = ({ items, previousIds, nextIds, now }) => {
    const removed = new Set(
        [...previousIds].filter((id) => !nextIds.has(id)).map(noteIdToPath)
    )
    const present = new Set(items.filter(isNoteItem).map((item) => item.path))

    const kept = items.filter((item) => !(isNoteItem(item) && removed.has(item.path)))
    const added = [...nextIds]
        .filter((id) => !previousIds.has(id))
        .map(noteIdToPath)
        .filter((path) => !present.has(path))
        .map((path) => ({ type: PINNED_TYPES.FILE, ctime: now, path }))

    return [...kept, ...added]
}
