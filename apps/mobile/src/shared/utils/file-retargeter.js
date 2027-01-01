import { parentFolderPath } from '@/shared/utils/folder-paths'
import { pushToMap } from '@notes/shared/utils/push-to-map'
import { logError } from '@notes/shared/utils/log-error'

import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'

const toFilename = (path) => path.slice(path.lastIndexOf('/') + 1)

export const createFileRetargeter = ({ fileStorage, confirm, reportFailure, publish }) => {
    const plan = async (repositoryId, from, to) => {
        try {
            return await fileStorage.planFileRetargets(repositoryId, from, to)
        } catch (error) {
            logError(LOG_MESSAGES.ERROR_UPDATING_FILE_LINKS, error)
            return []
        }
    }

    const saveFolder = async (repositoryId, folderPath, changes) => {
        try {
            return await fileStorage.saveNoteFiles({
                repositoryId,
                folderPath,
                files: changes.map(({ path, text, modified }) => ({
                    filename: toFilename(path),
                    content: text,
                    expectedModified: modified
                }))
            })
        } catch (error) {
            logError(LOG_MESSAGES.ERROR_UPDATING_FILE_LINKS, error)
            return changes.map(() => null)
        }
    }

    const apply = async (repositoryId, changes) => {
        const saved = new Map()
        if (!changes.length || !await confirm(changes.length)) return saved

        const folders = new Map()
        changes.forEach((change) => pushToMap(folders, parentFolderPath(change.path), change))

        const failed = []

        for (const [folderPath, group] of folders) {
            const stamps = await saveFolder(repositoryId, folderPath, group)

            group.forEach(({ path, text }, index) => {
                if (stamps[index]) saved.set(path, { text, updatedAt: stamps[index].updatedAt })
                else failed.push(path)
            })
        }

        if (saved.size) publish(saved)
        if (failed.length) reportFailure(failed)

        return saved
    }

    return { plan, apply }
}
