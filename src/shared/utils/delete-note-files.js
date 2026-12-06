import { DELETE_BEHAVIORS } from '@/shared/constants/delete-behavior'
import { joinPath } from '@/shared/utils/note-path'

export const deleteNoteFiles = async (behavior, location, fileStorage) => {
    const { repositoryId, rootPath, folderPath, filename } = location
    const notePath = joinPath(folderPath, filename)

    if (behavior === DELETE_BEHAVIORS.REPOSITORY_TRASH) {
        return fileStorage.trashNote({ repositoryId, rootPath, folderPath, filename })
    }

    fileStorage.deleteNoteFile(rootPath, folderPath, filename)
    await fileStorage.deleteVersions(rootPath, notePath)
}
