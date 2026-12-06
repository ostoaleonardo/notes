import { applyLineDelta } from './line-delta'
import { joinPath } from '@/shared/utils/note-path'

export const unpackVersions = (raw, limit = Infinity) => {
    if (Array.isArray(raw)) return raw.slice(-limit)

    const { head, entries } = raw
    const stop = Math.max(0, entries.length - limit)
    const versions = []
    let content = head

    for (let index = entries.length - 1; index >= stop; index--) {
        const { id, title, createdAt } = entries[index]
        versions.push({ id, title, createdAt, content })

        if (index > stop) content = applyLineDelta(content, entries[index - 1].delta)
    }

    return versions.reverse()
}

export const loadNoteVersions = async (fileStorage, location, filename, limit) => {
    const notePath = joinPath(location.folderPath, filename)
    return unpackVersions(await fileStorage.readVersions(location.repositoryId, notePath), limit)
}

export const commitNoteVersion = async (fileStorage, location, filename, title, content, limits) => {
    if (!location || !fileStorage.fileExists(location.repositoryId, location.folderPath, filename)) return false

    return fileStorage.commitVersion(
        location.repositoryId,
        joinPath(location.folderPath, filename),
        title,
        content,
        limits
    )
}
