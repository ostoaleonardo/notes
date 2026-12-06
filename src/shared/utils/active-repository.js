import { repositoryEngine } from '@/shared/utils/repository-engine'
import { folderPathOf, repositoryIdOf } from '@/shared/utils/folder-ids'

const rootUris = new Map()

let active = null

export const setActiveRepository = ({ id, uri }) => {
    rootUris.set(id, uri)
    if (active?.repositoryId === id && active.rootUri === uri) return

    active = { repositoryId: id, rootUri: uri }
    repositoryEngine.setActiveRepository?.(id, uri)
}

export const getActiveRepository = () => active

export const locateFolder = (folderId) => {
    const repositoryId = repositoryIdOf(folderId)

    return { repositoryId, rootUri: rootUris.get(repositoryId), folderPath: folderPathOf(folderId) }
}
