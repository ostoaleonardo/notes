import { repositoryEngine } from '@/shared/utils/repository-engine'
import { getAliases } from '@notes/shared/utils/wiki-links'

export const renameLinksInBodies = ({
    notes,
    folderPathByNote,
    resolvePaths = null,
    targetPath,
    newTitle,
    bodies
}) => (
    repositoryEngine.renameLinksInBodies(
        notes.map((note) => note.title || ''),
        notes.map(getAliases),
        notes.map((note) => note.path),
        Object.fromEntries(folderPathByNote),
        resolvePaths && Object.fromEntries(resolvePaths),
        targetPath,
        newTitle,
        bodies
    )
)
