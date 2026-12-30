import { Directory, Paths } from 'expo-file-system'

import { repositoryEngine } from '@/shared/utils/repository-engine'
import { logError } from '@notes/shared/utils/log-error'

import { LEGACY_SNAPSHOT_FOLDER_NAME } from '@/shared/constants/file-storage'
import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'

export const deleteFolderIndex = (repositoryId, folderPath) => {
    const removal = folderPath
        ? repositoryEngine.deleteFolderIndex(repositoryId, folderPath)
        : repositoryEngine.removeRepositoryIndex(repositoryId)

    removal.catch((error) => {
        logError(LOG_MESSAGES.ERROR_DELETING_NATIVE_INDEX, error)
    })
}

export const removeLegacySnapshots = () => {
    try {
        const folder = new Directory(Paths.document, LEGACY_SNAPSHOT_FOLDER_NAME)
        if (folder.exists) folder.delete()
    } catch (error) {
        logError(LOG_MESSAGES.ERROR_DELETING_LEGACY_SNAPSHOTS, error)
    }
}
