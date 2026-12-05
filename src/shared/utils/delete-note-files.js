import { DELETE_BEHAVIORS } from '@/shared/constants/delete-behavior'
import { buildVersionKey } from '@/shared/utils/note-version-location'

export const deleteNoteFiles = async (behavior, location, fileStorage) => {
    const { uri, rootUri, folderId, folderPath, filename } = location
    const key = buildVersionKey(folderPath, filename)

    if (behavior === DELETE_BEHAVIORS.REPOSITORY_TRASH) {
        return fileStorage.trashNote({ rootUri, folderId, folderPath, filename })
    }

    fileStorage.deleteNoteFile(uri, filename)
    await fileStorage.deleteVersions(rootUri, key)
}
