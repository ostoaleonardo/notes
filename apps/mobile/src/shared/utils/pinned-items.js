import { PINNED_TYPES } from '@notes/shared/constants/repository-state'

const isNoteItem = (item) => (
    item?.type === PINNED_TYPES.FILE && typeof item.path === 'string' && !item.subpath
)

export const pinnedPathsFromItems = (items) => new Set(
    items.filter(isNoteItem).map(({ path }) => path)
)
