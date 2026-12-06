import { folderPathOf, repositoryIdOf } from '@/shared/utils/folder-ids'

const rootUris = new Map()

export const registerRepositoryRoot = ({ id, uri }) => {
    rootUris.set(id, uri)
}

export const locateFolder = (folderId) => {
    const repositoryId = repositoryIdOf(folderId)

    return { repositoryId, rootUri: rootUris.get(repositoryId), folderPath: folderPathOf(folderId) }
}
