import { getUniqueTitle } from '@/shared/utils/note-filename'
import { sameList } from '@/shared/utils/same-list'

export const toDraft = (stored, untitled, body) => {
    const {
        title = '',
        note = '',
        tags = [],
        properties = {},
        folderPath = '',
        filename = '',
        invalidFrontmatter = null,
        rawFrontmatter = null
    } = stored

    return {
        title: title || untitled,
        note: body ?? note,
        tags,
        properties,
        folderPath,
        filename,
        invalidFrontmatter,
        rawFrontmatter
    }
}

export const toSavedSnapshot = ({ note, tags, properties, invalidFrontmatter, rawFrontmatter }) => ({
    note,
    tags,
    properties: JSON.stringify(properties),
    invalidFrontmatter,
    rawFrontmatter
})

export const fromSavedSnapshot = (saved) => ({
    ...saved,
    properties: JSON.parse(saved.properties)
})

export const isDraftSaved = (draft, saved) => (
    draft.note === saved.note &&
    sameList(draft.tags, saved.tags) &&
    JSON.stringify(draft.properties) === saved.properties &&
    draft.invalidFrontmatter === saved.invalidFrontmatter &&
    draft.rawFrontmatter === saved.rawFrontmatter
)

export const resolveNewNoteFolderPath = ({ targetFolderPath, defaultFolderPath }) => (
    targetFolderPath ?? defaultFolderPath
)

export const getNewNoteTitle = (notes, folderPath, untitled) => getUniqueTitle(
    notes.filter((note) => note.folderPath === folderPath).map((note) => note.title),
    untitled
)
