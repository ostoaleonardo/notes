import { buildNoteFromMetadata, createIndexedNotesCounter, createIndexedNotesLoader } from '../index-notes'
import { getNoteLinkTexts } from '../note-links'
import { getNoteTags } from '../note-tags'
import { buildNotePath } from '../note-path'

const metadata = (overrides = {}) => ({
    folderId: 'repo',
    folderPath: '',
    filename: 'Daily.md',
    fileUri: 'file:///Daily.md',
    title: 'Daily',
    createdAt: 5,
    updatedAt: 5,
    size: 10,
    tags: ['work'],
    inlineTags: ['idea', 'Work'],
    properties: { status: 'open', aliases: ['D'] },
    linkTexts: ['Other', 'Third#Part'],
    invalidFrontmatter: null,
    rawFrontmatter: 'status: open',
    ...overrides
})

describe('build a note from index metadata', () => {
    test('copies the file and frontmatter fields', () => {
        const note = buildNoteFromMetadata(metadata())

        expect(note).toEqual({
            filename: 'Daily.md',
            folderId: 'repo',
            path: buildNotePath('repo', 'Daily.md'),
            fileUri: 'file:///Daily.md',
            title: 'Daily',
            tags: ['work'],
            properties: { status: 'open', aliases: ['D'] },
            invalidFrontmatter: null,
            rawFrontmatter: 'status: open',
            createdAt: 5,
            updatedAt: 5
        })
    })

    test('has no body until it is loaded on demand', () => {
        expect(buildNoteFromMetadata(metadata())).not.toHaveProperty('note')
    })

    test('seeds the combined tags without reading the body', () => {
        expect(getNoteTags(buildNoteFromMetadata(metadata()))).toEqual(['work', 'idea'])
    })

    test('seeds the link texts without reading the body', () => {
        expect(getNoteLinkTexts(buildNoteFromMetadata(metadata()))).toEqual(['Other', 'Third#Part'])
    })

    test('keeps the raw text of an invalid frontmatter', () => {
        const note = buildNoteFromMetadata(metadata({
            invalidFrontmatter: 'tags: [a',
            rawFrontmatter: null
        }))

        expect(note.invalidFrontmatter).toBe('tags: [a')
        expect(note.rawFrontmatter).toBeNull()
    })
})

describe('load notes from the index', () => {
    const locate = (folderId) => ({ repositoryId: folderId.split('/')[0], rootUri: 'file:///repo' })

    const buildFs = (items) => ({
        listNoteMetadata: jest.fn(async () => JSON.stringify(items)),
        noteUris: jest.fn(async (rootUri, paths) => paths.map((path) => `${rootUri}/${path}`))
    })

    test('asks for the folder paths and builds every note in order', async () => {
        const fs = buildFs([
            metadata({ folderPath: 'child', filename: 'B.md', title: 'B' }),
            metadata({ folderPath: '', filename: 'A.md', title: 'A' })
        ])

        const notes = await createIndexedNotesLoader(fs, locate)(['repo', 'repo/child'])

        expect(fs.listNoteMetadata).toHaveBeenCalledWith('repo', ['', 'child'])
        expect(notes.map((note) => note.title)).toEqual(['B', 'A'])
        expect(notes.map((note) => note.folderId)).toEqual(['repo/child', 'repo'])
        expect(notes.map((note) => note.path)).toEqual(['child/B.md', 'A.md'])
    })

    test('resolves the uri of every note from its path', async () => {
        const fs = buildFs([metadata({ folderPath: 'child', filename: 'B.md' })])

        const [note] = await createIndexedNotesLoader(fs, locate)(['repo/child'])

        expect(fs.noteUris).toHaveBeenCalledWith('file:///repo', ['child/B.md'])
        expect(note.fileUri).toBe('file:///repo/child/B.md')
    })

    test('returns no notes for an empty index', async () => {
        const load = createIndexedNotesLoader(buildFs([]), locate)

        expect(await load(['repo'])).toEqual([])
    })
})

describe('count the indexed notes', () => {
    test('asks the index of the repository for its notes', async () => {
        const query = jest.fn(async () => [{ count: 42 }])

        const count = await createIndexedNotesCounter(query)(['repo'])

        expect(count).toBe(42)
        expect(query).toHaveBeenCalledWith('repo', 'SELECT COUNT(*) AS count FROM notes')
    })

    test('counts zero when the index returns no row', async () => {
        expect(await createIndexedNotesCounter(async () => [])(['repo'])).toBe(0)
    })
})
