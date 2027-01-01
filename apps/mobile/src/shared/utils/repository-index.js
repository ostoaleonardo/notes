import { repositoryEngine } from '@/shared/utils/repository-engine'

import { bootMark } from '@/shared/utils/boot-mark'

import { BOOT_MARKS } from '@/shared/constants/boot-marks'
import { COUNTED_INDEX_CHANGES } from '@/shared/constants/repository-index'
import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'
import { logError } from '@notes/shared/utils/log-error'

const hasChanges = (stats) => (
    !stats ||
    COUNTED_INDEX_CHANGES.some((name) => typeof stats[name] !== 'number') ||
    COUNTED_INDEX_CHANGES.some((name) => stats[name] > 0)
)

export const createRepositoryIndexSync = (fs) => {
    const syncTree = async (tree) => {
        let changed = false

        try {
            for (const folder of tree) {
                if (!fs.entryInfo(folder.repositoryId, '')) return false

                const stats = await fs.indexRepository(folder.repositoryId, folder.path)

                bootMark(BOOT_MARKS.INDEX_SYNC, { folderPath: folder.path, ...stats })
                changed = hasChanges(stats) || changed
            }
        } catch (error) {
            logError(LOG_MESSAGES.ERROR_INDEXING_REPOSITORY, error)
            return true
        }

        return changed
    }

    let last = Promise.resolve()
    let queued = null
    let latestTree = []

    const sync = (tree) => {
        latestTree = tree

        if (!queued) {
            queued = last.then(() => {
                queued = null
                return syncTree(latestTree)
            })
            last = queued
        }

        return queued
    }

    sync.folder = (folder) => {
        last = last.then(() => syncTree([folder]))

        return last
    }

    return sync
}

export const syncRepositoryIndex = createRepositoryIndexSync(repositoryEngine)
