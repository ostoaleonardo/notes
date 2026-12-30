import { repositoryEngine } from '@/shared/utils/repository-engine'

const toParts = (note) => ({
    body: note.note ?? '',
    tags: note.tags ?? [],
    propertiesJson: JSON.stringify(note.properties ?? {}),
    rawFrontmatter: note.rawFrontmatter ?? null,
    invalidFrontmatter: note.invalidFrontmatter ?? null
})

export const mergeNoteChanges = ({ base, mine, theirs }) => {
    const result = repositoryEngine.mergeNote(toParts(base), toParts(mine), toParts(theirs))

    return {
        merged: {
            note: result.body,
            tags: result.tags,
            properties: JSON.parse(result.propertiesJson),
            rawFrontmatter: result.rawFrontmatter,
            invalidFrontmatter: result.invalidFrontmatter
        },
        lostExternalText: result.lostText
    }
}
