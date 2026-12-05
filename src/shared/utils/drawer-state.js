import { DEFAULT_DRAWER_VIEW, DRAWER_VIEWS } from '@/shared/constants/drawer-views'
import { DEFAULT_NOTE_SORT, NOTE_SORT_LABELS } from '@/shared/constants/note-sort'
import { PATH_SEPARATOR, TEMPLATES_FOLDER_NAME } from '@/shared/constants/file-storage'
import { TEMPLATE_FOLDER_KEY_PREFIX } from '@/shared/constants/tabs'

const TEMPLATES_PREFIX = `${TEMPLATES_FOLDER_NAME}${PATH_SEPARATOR}`

const isPlainObject = (value) => (
    value !== null && typeof value === 'object' && !Array.isArray(value)
)

export const parseDrawer = (data) => {
    const { sort, view, collapsed, ...rest } = isPlainObject(data) ? data : {}

    return {
        sort: NOTE_SORT_LABELS[sort] ? sort : DEFAULT_NOTE_SORT,
        view: Object.values(DRAWER_VIEWS).includes(view) ? view : DEFAULT_DRAWER_VIEW,
        collapsed: Array.isArray(collapsed)
            ? collapsed.filter((path) => typeof path === 'string')
            : [],
        rest
    }
}

export const serializeDrawer = ({ sort, view, collapsed, rest }) => ({
    ...rest,
    sort,
    view,
    collapsed
})

export const isSameDrawer = (first, second) => (
    first.sort === second.sort
    && first.view === second.view
    && first.collapsed.length === second.collapsed.length
    && first.collapsed.every((path, index) => path === second.collapsed[index])
)

export const collapsedKeysFromPaths = (paths) => new Set(
    paths
        .filter((path) => path.startsWith(TEMPLATES_PREFIX))
        .map((path) => TEMPLATE_FOLDER_KEY_PREFIX + path.slice(TEMPLATES_PREFIX.length))
)

export const collapsedPathsFromKeys = (keys) => [...keys]
    .filter((key) => key.startsWith(TEMPLATE_FOLDER_KEY_PREFIX))
    .map((key) => TEMPLATES_PREFIX + key.slice(TEMPLATE_FOLDER_KEY_PREFIX.length))
