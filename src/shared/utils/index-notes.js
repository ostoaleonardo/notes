import { repositoryEngine } from '@/shared/utils/repository-engine'

import { bootMark } from '@/shared/utils/boot-mark'
import { queryIndex } from '@/shared/utils/index-query'
import { locateFolder } from '@/shared/utils/repository-roots'
import { folderIdOf, folderPathOf, repositoryIdOf } from '@/shared/utils/folder-ids'
import { buildNotePath, joinPath } from '@/shared/utils/note-path'
import { seedNoteLinkTexts } from '@/shared/utils/note-links'
import { seedNoteTags } from '@/shared/utils/note-tags'
import { dedupeTags } from '@/shared/utils/tag-names'

import { BOOT_MARKS } from '@/shared/constants/boot-marks'
import { COUNT_INDEXED_NOTES } from '@/shared/constants/index-notes'

export const buildNoteFromMetadata = (metadata) => {
    const note = {
        filename: metadata.filename,
        folderId: metadata.folderId,
        path: buildNotePath(metadata.folderId, metadata.filename),
        fileUri: metadata.fileUri,
        title: metadata.title,
        tags: metadata.tags,
        properties: metadata.properties,
        invalidFrontmatter: metadata.invalidFrontmatter,
        rawFrontmatter: metadata.rawFrontmatter,
        createdAt: metadata.createdAt,
        updatedAt: metadata.updatedAt
    }

    seedNoteTags(note, dedupeTags([...metadata.tags, ...metadata.inlineTags]))
    seedNoteLinkTexts(note, metadata.linkTexts)

    return note
}

export const createIndexedNotesLoader = (fs, locate = locateFolder) => async (folderIds) => {
    if (!folderIds.length) return []

    const { repositoryId, rootUri } = locate(folderIds[0])
    const nativeStart = Date.now()
    const json = await fs.listNoteMetadata(repositoryId, folderIds.map(folderPathOf))
    const parseStart = Date.now()
    const metadata = JSON.parse(json)
    const uris = await fs.noteUris(rootUri, metadata.map((item) => joinPath(item.folderPath, item.filename)))
    const buildStart = Date.now()
    const notes = metadata.map((item, index) => buildNoteFromMetadata({
        ...item,
        folderId: folderIdOf(repositoryId, item.folderPath),
        fileUri: uris[index]
    }))

    bootMark(BOOT_MARKS.INDEX_LIST, {
        bytes: json.length,
        notes: notes.length,
        nativeMs: parseStart - nativeStart,
        parseMs: buildStart - parseStart,
        buildMs: Date.now() - buildStart
    })

    return notes
}

export const loadNotesFromIndex = createIndexedNotesLoader(repositoryEngine)

export const createIndexedNotesCounter = (query) => async (folderIds) => {
    if (!folderIds.length) return 0

    const [row] = await query(repositoryIdOf(folderIds[0]), COUNT_INDEXED_NOTES)

    return row?.count ?? 0
}

export const countIndexedNotes = createIndexedNotesCounter(queryIndex)
