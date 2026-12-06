import { DELETE_BEHAVIORS } from '@/shared/constants/delete-behavior'
import { joinPath } from '@/shared/utils/note-path'

export const deleteNoteFiles = async (behavior, location, fileStorage) => {
    const { repositoryId, folderPath, filename } = location
    const notePath = joinPath(folderPath, filename)

    if (behavior === DELETE_BEHAVIORS.REPOSITORY_TRASH) {
        return fileStorage.trashNote({ repositoryId, folderPath, filename })
    }

    fileStorage.deleteNoteFile(repositoryId, folderPath, filename)
    await fileStorage.deleteVersions(repositoryId, notePath)
}
