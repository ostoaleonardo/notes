import { DELETE_BEHAVIORS } from '@/shared/constants/delete-behavior'
import { joinPath } from '@/shared/utils/note-path'

export const deleteNoteFiles = async (behavior, location, fileStorage) => {
    const { repositoryId, rootUri, folderPath, filename } = location
    const notePath = joinPath(folderPath, filename)

    if (behavior === DELETE_BEHAVIORS.REPOSITORY_TRASH) {
        return fileStorage.trashNote({ repositoryId, rootUri, folderPath, filename })
    }

    fileStorage.deleteNoteFile(rootUri, folderPath, filename)
    await fileStorage.deleteVersions(rootUri, notePath)
}
