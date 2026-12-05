import { PATH_SEPARATOR } from '@/shared/constants/file-storage'
import { REPOSITORY_SETTING_KEYS } from '@/shared/constants/repository-settings'

export const rewritePath = (path, from, to) => {
    if (!from) return path
    if (path === from) return to

    const prefix = from + PATH_SEPARATOR

    return path.startsWith(prefix) ? to + PATH_SEPARATOR + path.slice(prefix.length) : path
}

const rewriteList = (paths, from, to) => {
    const next = paths.map((path) => rewritePath(path, from, to))

    return next.every((path, index) => path === paths[index]) ? paths : [...new Set(next)]
}

export const rewritePinnedItems = (items, from, to) => {
    const next = items.map((item) => (
        typeof item?.path === 'string'
            ? { ...item, path: rewritePath(item.path, from, to) }
            : item
    ))

    return next.every((item, index) => item.path === items[index]?.path) ? items : next
}

export const rewriteRecents = (state, from, to) => {
    const active = rewritePath(state.active, from, to)
    const recents = rewriteList(state.recents, from, to)

    return active === state.active && recents === state.recents
        ? state
        : { ...state, active, recents }
}

export const rewriteDrawer = (state, from, to) => {
    const collapsed = rewriteList(state.collapsed, from, to)

    return collapsed === state.collapsed ? state : { ...state, collapsed }
}

export const rewriteDailyNote = (state, from, to) => {
    const folderPath = rewritePath(state.folderPath, from, to)

    return folderPath === state.folderPath ? state : { ...state, folderPath }
}

const REPOSITORY_PATH_FIELDS = ['newFileFolderPath', 'attachmentFolderPath']

export const rewriteRepositoryPaths = (values, from, to) => Object.fromEntries(
    REPOSITORY_PATH_FIELDS
        .map((field) => [REPOSITORY_SETTING_KEYS[field], values[REPOSITORY_SETTING_KEYS[field]]])
        .map(([key, value]) => [key, rewritePath(value, from, to)])
        .filter(([key, value]) => value !== values[key])
)
