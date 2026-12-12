import { repositoryEngine } from '@/shared/utils/repository-engine'
import { invalidateMediaIndex } from '@/shared/utils/media-index'
import { joinPath } from '@/shared/utils/note-path'
import { runStateRewrite } from '@/shared/utils/repository-state-sync'
import { scanMarkdownFiles } from './entries'
import { deleteNoteFile } from './notes'
import { deleteVersions } from './versions'

export const renameFolder = async ({ repositoryId, folderPath, newName }) => {
    const renamed = await runStateRewrite(
        () => repositoryEngine.renameFolder(repositoryId, folderPath, newName)
    )
    invalidateMediaIndex()

    return renamed
}

export const removeFolder = async ({ repositoryId, folderPath, dropVersions }) => {
    await repositoryEngine.removeFolder(repositoryId, folderPath, dropVersions)
    invalidateMediaIndex()
}

export const clearRepository = async ({ repositoryId, folderPath }) => {
    for (const file of await scanMarkdownFiles(repositoryId, folderPath)) {
        deleteNoteFile(repositoryId, folderPath, file.name)
        await deleteVersions(repositoryId, joinPath(folderPath, file.name))
    }
}

export const renameRepositoryDirectory = async (repositoryId, newName) => {
    const rootPath = await repositoryEngine.renameRepository(repositoryId, newName)
    invalidateMediaIndex()

    return rootPath
}

export const isStorageRoot = (rootPath) => (
    repositoryEngine.storageRoots().some((root) => root.path === rootPath)
)
