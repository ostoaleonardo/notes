import { repositoryEngine } from '@/shared/utils/repository-engine'
import { invalidateMediaIndex } from '@/shared/utils/media-index'
import { joinPath } from '@/shared/utils/note-path'
import { scanMarkdownFiles } from './entries'
import { deleteNoteFile } from './notes'
import { deleteVersions } from './versions'

export const renameFolder = async ({ repositoryId, rootUri, folderPath, newName }) => {
    const renamed = await repositoryEngine.renameFolder(repositoryId, rootUri, folderPath, newName)
    invalidateMediaIndex()

    return renamed
}

export const removeFolder = async ({ repositoryId, rootUri, folderPath, dropVersions }) => {
    await repositoryEngine.removeFolder(repositoryId, rootUri, folderPath, dropVersions)
    invalidateMediaIndex()
}

export const clearRepository = async ({ rootUri, folderPath }) => {
    for (const file of await scanMarkdownFiles(rootUri, folderPath)) {
        deleteNoteFile(rootUri, folderPath, file.name)
        await deleteVersions(rootUri, joinPath(folderPath, file.name))
    }
}
