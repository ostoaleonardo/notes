import { findFolderIdByPath, folderPathOf } from '@/shared/utils/folder-ids'

import { NEW_FILE_LOCATIONS } from '@/shared/constants/repository-settings'

export const resolveDefaultNoteFolder = ({ settings, activeFolder, tree }) => {
    const { newFileLocation, newFileFolderPath } = settings
    if (newFileLocation !== NEW_FILE_LOCATIONS.FOLDER) return activeFolder.id

    return findFolderIdByPath(tree, newFileFolderPath) ?? activeFolder.id
}

export const defaultNoteFolderSettings = (folderId, activeFolderId) => (
    folderId && folderId !== activeFolderId
        ? { newFileLocation: NEW_FILE_LOCATIONS.FOLDER, newFileFolderPath: folderPathOf(folderId) }
        : { newFileLocation: NEW_FILE_LOCATIONS.ROOT, newFileFolderPath: '' }
)
