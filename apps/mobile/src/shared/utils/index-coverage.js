import { repositoryEngine } from '@/shared/utils/repository-engine'

import { joinPath } from '@/shared/utils/note-path'

const createIndexCoverage = ({ listIndexedNotes }) => {
    let covered = new WeakSet()

    const refresh = async (notes, repositoryId) => {
        const { folderPaths, filenames, modified } = await listIndexedNotes(repositoryId)
        const indexed = new Map(filenames.map((filename, index) => [
            joinPath(folderPaths[index], filename),
            modified[index]
        ]))

        covered = new WeakSet(notes.filter((note) => indexed.get(note.path) === note.updatedAt))
    }

    const isCovered = (note) => covered.has(note)

    return { refresh, isCovered }
}

export const indexCoverage = createIndexCoverage({
    listIndexedNotes: (repositoryId) => repositoryEngine.listIndexedNotes(repositoryId)
})
