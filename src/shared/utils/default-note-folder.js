import { NEW_FILE_LOCATIONS } from '@/shared/constants/repository-settings'

export const resolveDefaultNoteFolder = ({ settings, activeFolder, folderIdByPath }) => {
    const { newFileLocation, newFileFolderPath } = settings
    if (newFileLocation !== NEW_FILE_LOCATIONS.FOLDER) return activeFolder.id

    return folderIdByPath.get(newFileFolderPath) ?? activeFolder.id
}

export const defaultNoteFolderSettings = (folderId, activeFolderId, pathById) => (
    folderId && folderId !== activeFolderId && pathById.has(folderId)
        ? { newFileLocation: NEW_FILE_LOCATIONS.FOLDER, newFileFolderPath: pathById.get(folderId) }
        : { newFileLocation: NEW_FILE_LOCATIONS.ROOT, newFileFolderPath: '' }
)
