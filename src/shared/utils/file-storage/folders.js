import { repositoryEngine } from '@/shared/utils/repository-engine'
import { invalidateMediaIndex } from '@/shared/utils/media-index'
import { joinPath } from '@/shared/utils/note-path'
import { scanMarkdownFiles } from './entries'
import { deleteNoteFile } from './notes'
import { deleteVersions } from './versions'

export const renameFolder = async ({ repositoryId, rootPath, folderPath, newName }) => {
    const renamed = await repositoryEngine.renameFolder(repositoryId, rootPath, folderPath, newName)
    invalidateMediaIndex()

    return renamed
}

export const removeFolder = async ({ repositoryId, rootPath, folderPath, dropVersions }) => {
    await repositoryEngine.removeFolder(repositoryId, rootPath, folderPath, dropVersions)
    invalidateMediaIndex()
}

export const clearRepository = async ({ rootPath, folderPath }) => {
    for (const file of await scanMarkdownFiles(rootPath, folderPath)) {
        deleteNoteFile(rootPath, folderPath, file.name)
        await deleteVersions(rootPath, joinPath(folderPath, file.name))
    }
}
