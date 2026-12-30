import { ROOT_FOLDER_PATH, findFolder } from '@/shared/utils/folder-paths'

import { NEW_FILE_LOCATIONS } from '@/shared/constants/repository-settings'

export const resolveDefaultNoteFolder = ({ settings, folders }) => {
    const { newFileLocation, newFileFolderPath } = settings
    if (newFileLocation !== NEW_FILE_LOCATIONS.FOLDER) return ROOT_FOLDER_PATH

    return findFolder(folders, newFileFolderPath)?.path ?? ROOT_FOLDER_PATH
}

export const defaultNoteFolderSettings = (folderPath) => (
    folderPath
        ? { newFileLocation: NEW_FILE_LOCATIONS.FOLDER, newFileFolderPath: folderPath }
        : { newFileLocation: NEW_FILE_LOCATIONS.ROOT, newFileFolderPath: ROOT_FOLDER_PATH }
)
