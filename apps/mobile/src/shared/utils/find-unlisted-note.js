import { splitPath } from '@/shared/utils/note-path'
import { syncRepositoryIndex } from '@/shared/utils/repository-index'
import { loadNotesFromIndex } from '@/shared/utils/index-notes'

export const createUnlistedNoteFinder = ({ syncFolder, list }) => async (repository, path) => {
    const { folderPath } = splitPath(path)

    await syncFolder({ repositoryId: repository.id, path: folderPath })

    const notes = await list(repository, [folderPath])

    return notes.find((note) => note.path === path)
}

export const findUnlistedNote = createUnlistedNoteFinder({
    syncFolder: (folder) => syncRepositoryIndex.folder(folder),
    list: loadNotesFromIndex
})
