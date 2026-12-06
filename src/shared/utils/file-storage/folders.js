import { File } from 'expo-file-system'

import { repositoryEngine } from '@/shared/utils/repository-engine'
import { invalidateMediaIndex } from '@/shared/utils/media-index'
import { folderPathOf, repositoryIdOf } from '@/shared/utils/folder-ids'
import { buildVersionPath } from '@/shared/utils/note-version-location'
import { scanMarkdownFiles } from './entries'
import { deleteVersions } from './versions'

export const renameFolder = async ({ rootUri, folderId, newName }) => {
    const renamed = await repositoryEngine.renameFolder(
        repositoryIdOf(folderId),
        rootUri,
        folderPathOf(folderId),
        newName
    )
    invalidateMediaIndex()

    return renamed
}

export const removeFolder = async ({ rootUri, folderId, dropVersions }) => {
    await repositoryEngine.removeFolder(repositoryIdOf(folderId), rootUri, folderPathOf(folderId), dropVersions)
    invalidateMediaIndex()
}

export const clearRepository = async (directoryUri, { rootUri, folderPath }) => {
    for (const file of await scanMarkdownFiles(directoryUri)) {
        new File(file.uri).delete()
        await deleteVersions(rootUri, buildVersionPath(folderPath, file.name))
    }
}
