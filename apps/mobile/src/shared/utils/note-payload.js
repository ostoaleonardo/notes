export const buildNotePayload = ({
    path,
    title,
    note,
    tags,
    properties,
    folderPath,
    invalidFrontmatter = null,
    rawFrontmatter = null
}) => ({
    path,
    title: title.trim(),
    note,
    tags,
    properties,
    folderPath,
    invalidFrontmatter,
    rawFrontmatter
})
