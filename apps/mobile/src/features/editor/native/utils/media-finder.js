import { parentFolderPath } from '@/shared/utils/folder-paths'
import { pushToMap } from '@notes/shared/utils/push-to-map'

import { PATH_SEPARATOR } from '@/shared/constants/file-storage'
import { CURRENT_SEGMENT, PARENT_SEGMENT } from '@/features/editor/constants/media-paths'

const normalizePath = (path) => path.split(PATH_SEPARATOR).reduce((segments, segment) => {
    if (segment === PARENT_SEGMENT) segments.pop()
    else if (segment && segment !== CURRENT_SEGMENT) segments.push(segment)

    return segments
}, []).join(PATH_SEPARATOR)

const nameIndexes = new WeakMap()

const toName = (path) => path.slice(path.lastIndexOf(PATH_SEPARATOR) + 1)

const getNameIndex = (paths) => {
    if (nameIndexes.has(paths)) return nameIndexes.get(paths)

    const index = new Map()

    for (const [path, uri] of paths) {
        const lowered = path.toLowerCase()
        pushToMap(index, toName(lowered), { path: lowered, uri })
    }

    nameIndexes.set(paths, index)
    return index
}

const findIgnoringCase = (paths, targets, reference) => {
    const fromRoot = targets[targets.length - 1]
    const candidates = getNameIndex(paths).get(toName(fromRoot)) ?? []
    const samePath = candidates.find(({ path }) => targets.includes(path))
    const ending = `${PATH_SEPARATOR}${fromRoot}`
    const isBareName = !reference.includes(PATH_SEPARATOR)

    return (samePath ?? candidates.find(({ path }) => isBareName || path.endsWith(ending)))?.uri
}

export const createMediaFinder = ({ paths, media }, notePath = '') => {
    const noteFolder = parentFolderPath(notePath)

    return (reference) => {
        const fromRoot = normalizePath(reference)
        const fromNote = reference.startsWith(PATH_SEPARATOR)
            ? fromRoot
            : normalizePath(`${noteFolder}${PATH_SEPARATOR}${reference}`)
        const found = paths.get(fromNote) ?? paths.get(fromRoot)

        if (found) return found

        const exactName = reference.includes(PATH_SEPARATOR) ? undefined : media.get(reference)
        const targets = [fromNote, fromRoot].map((path) => path.toLowerCase())

        return exactName ?? findIgnoringCase(paths, targets, reference)
    }
}
