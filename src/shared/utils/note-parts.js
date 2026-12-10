export const toNoteParts = (note, body = note.note) => ({
    body: body ?? '',
    tags: note.tags ?? [],
    propertiesJson: JSON.stringify(note.properties ?? {}),
    rawFrontmatter: note.rawFrontmatter ?? null,
    invalidFrontmatter: note.invalidFrontmatter ?? null
})

export const fromNoteParts = (parts) => ({
    note: parts.body,
    tags: parts.tags,
    properties: JSON.parse(parts.propertiesJson),
    rawFrontmatter: parts.rawFrontmatter,
    invalidFrontmatter: parts.invalidFrontmatter
})
