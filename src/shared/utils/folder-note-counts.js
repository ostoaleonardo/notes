import { ROOT_FOLDER_PATH } from '@/shared/utils/folder-paths'

const ROOT_FOLDER = { path: ROOT_FOLDER_PATH }

export const getFolderNoteCount = async (rootPath, folderPath, scanMarkdownFiles) => (
    (await scanMarkdownFiles(rootPath, folderPath)).length
)

export const getRepositoryNoteCount = async (repository, folders, scanMarkdownFiles) => {
    const counts = await Promise.all(
        [ROOT_FOLDER, ...folders].map(({ path }) => (
            getFolderNoteCount(repository.rootPath, path, scanMarkdownFiles)
        ))
    )

    return counts.reduce((total, count) => total + count, 0)
}

export const getFolderNoteCounts = async (repositories, getFolders, scanMarkdownFiles) => (
    Object.fromEntries(await Promise.all(
        repositories.map(async (repository) => [
            repository.id,
            await getRepositoryNoteCount(repository, getFolders(repository.id), scanMarkdownFiles)
        ])
    ))
)

export const getChildFolderCounts = (descendants) => {
    const counts = {}

    descendants.forEach(({ parentPath }) => {
        if (parentPath) counts[parentPath] = (counts[parentPath] || 0) + 1
    })

    return counts
}
