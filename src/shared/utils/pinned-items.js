import { PINNED_TYPES } from '@/shared/constants/repository-state'

const isNoteItem = (item) => (
    item?.type === PINNED_TYPES.FILE && typeof item.path === 'string' && !item.subpath
)

export const pinnedPathsFromItems = (items) => new Set(
    items.filter(isNoteItem).map(({ path }) => path)
)

export const pinnedItemsFromPaths = ({ items, previousPaths, nextPaths, now }) => {
    const removed = new Set([...previousPaths].filter((path) => !nextPaths.has(path)))
    const present = new Set(items.filter(isNoteItem).map((item) => item.path))

    const kept = items.filter((item) => !(isNoteItem(item) && removed.has(item.path)))
    const added = [...nextPaths]
        .filter((path) => !previousPaths.has(path) && !present.has(path))
        .map((path) => ({ type: PINNED_TYPES.FILE, ctime: now, path }))

    return [...kept, ...added]
}
