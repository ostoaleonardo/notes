export const getFolderNoteCount = async (uri, scanMarkdownFiles) => (await scanMarkdownFiles(uri)).length

export const getRepositoryNoteCount = async (repository, folders, scanMarkdownFiles) => {
    const counts = await Promise.all(
        [repository, ...folders].map(({ uri }) => getFolderNoteCount(uri, scanMarkdownFiles))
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
