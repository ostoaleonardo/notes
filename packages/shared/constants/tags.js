import { STATE_FILES } from '@notes/shared/constants/repository-state'
import { defaultOf } from '@notes/shared/constants/state-schema-values'

export const TAG_PATH_SEPARATOR = '/'
export const TAG_WORD_JOINER = '-'
export const TAG_LINK_SCHEME = 'tag://'
export const TAG_PROPERTY_KEYS = ['tags', 'tag']
export const TAG_SORTS = {
    NAME_ASC: 'name-asc',
    NAME_DESC: 'name-desc',
    COUNT_DESC: 'count-desc',
    COUNT_ASC: 'count-asc'
}
export const DEFAULT_TAG_SORT = defaultOf(STATE_FILES.DRAWER, 'tagSort')
export const TAG_SORT_LABELS = {
    [TAG_SORTS.NAME_ASC]: 'drawer.sort.name_asc',
    [TAG_SORTS.NAME_DESC]: 'drawer.sort.name_desc',
    [TAG_SORTS.COUNT_DESC]: 'drawer.sort.count_desc',
    [TAG_SORTS.COUNT_ASC]: 'drawer.sort.count_asc'
}
export const INLINE_TAG_CLASS = 'cm-inline-tag'
