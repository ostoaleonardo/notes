export const getFolderNoteCount = async (uri, scanMarkdownFiles) => (await scanMarkdownFiles(uri)).length

export const getFolderNoteCounts = async (repositories, scanMarkdownFiles) => (
    Object.fromEntries(await Promise.all(
        repositories.map(async (repository) => [
            repository.id,
            await getFolderNoteCount(repository.uri, scanMarkdownFiles)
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
