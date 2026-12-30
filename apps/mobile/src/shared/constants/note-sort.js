import { STATE_FILES } from '@notes/shared/constants/repository-state'
import { defaultOf } from '@notes/shared/constants/state-schema-values'

export const NOTE_SORTS = {
    NAME_ASC: 'name-asc',
    NAME_DESC: 'name-desc',
    MODIFIED_DESC: 'modified-desc',
    MODIFIED_ASC: 'modified-asc',
    CREATED_DESC: 'created-desc',
    CREATED_ASC: 'created-asc'
}
export const DEFAULT_NOTE_SORT = defaultOf(STATE_FILES.DRAWER, 'sort')
export const NOTE_SORT_LABELS = {
    [NOTE_SORTS.NAME_ASC]: 'drawer.sort.name_asc',
    [NOTE_SORTS.NAME_DESC]: 'drawer.sort.name_desc',
    [NOTE_SORTS.MODIFIED_DESC]: 'drawer.sort.modified_desc',
    [NOTE_SORTS.MODIFIED_ASC]: 'drawer.sort.modified_asc',
    [NOTE_SORTS.CREATED_DESC]: 'drawer.sort.created_desc',
    [NOTE_SORTS.CREATED_ASC]: 'drawer.sort.created_asc'
}
