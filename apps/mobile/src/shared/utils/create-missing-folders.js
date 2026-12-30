import { joinPath } from '@/shared/utils/note-path'
import { sanitizeFilename } from '@/shared/utils/note-filename'

export const createMissingFolders = ({ basePath, names, known, canAdd, create }) => {
    const added = []
    let current = basePath
    let failure = null

    try {
        for (const name of names) {
            const path = joinPath(current, sanitizeFilename(name, ''))

            if (!known(path) && !added.some((entry) => entry.path === path)) {
                if (!canAdd(current)) break

                create(path)
                added.push({ path })
            }

            current = path
        }
    } catch (error) {
        failure = error
    }

    return { added, current, failure }
}
