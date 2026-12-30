import { useMemo, useState } from 'react'
import { act, renderHook } from '@testing-library/react-native'

import { useNotesController } from '../use-notes-controller'
import {
    MOCK_DUPLICATE_TITLE_DRAFT,
    MOCK_GHOST_NOTE,
    MOCK_GROCERIES_DRAFT,
    MOCK_GROCERIES_NOTE,
    MOCK_MINIMAL_NOTE,
    MOCK_OLD_TITLE_NOTE,
    MOCK_ORPHANED_NOTE,
    MOCK_UNSAVED_NOTE
} from '../__fixtures__/notes'
import { NoteContext } from '@/shared/context/note-context'
import { parseFrontmatter } from '@notes/shared/utils/frontmatter'

const { sanitizeFilename, uniqueFilename } = require('../../../../jest/core-names')
const { buildNoteFileContent } = require('../../../../jest/core-compose')

jest.mock('@/shared/utils/link-index', () => require('../../../../jest/fake-link-index'))

const mockFileStorage = {
    fileExists: jest.fn(),
    scanMarkdownFiles: jest.fn(() => []),
    writeNoteFile: jest.fn(),
    saveNoteFile: jest.fn(),
    saveNoteFiles: jest.fn(),
    saveRenamedNoteFile: jest.fn(),
    planNoteUpdateFile: jest.fn(),
    createNoteFile: jest.fn(),
    updateNoteFile: jest.fn(),
    deleteNoteFile: jest.fn(),
    noteModified: jest.fn(),
    readNotes: jest.fn(),
    deleteVersions: jest.fn(),
    trashNote: jest.fn(async () => 'Groceries.md')
}

let mockDeleteBehavior = 'repository-trash'

jest.mock('@react-native-async-storage/async-storage', () => ({
    default: {}
}))
jest.mock('../use-file-storage', () => ({
    useFileStorage: () => mockFileStorage
}))
jest.mock('../use-setting', () => ({
    useSetting: () => [mockDeleteBehavior]
}))
jest.mock('../use-settings', () => ({
    useSettings: () => ({ values: {} })
}))
jest.mock('../use-repository-data', () => ({
    useRepositoryData: () => async () => ({ notes: [], tags: [] })
}))
jest.mock('../use-folders', () => ({
    useFolders: () => ({
        activeRepository: { id: 'repo-1' },
        folders: [{ repositoryId: 'repo-1', path: '' }]
    })
}))

let files

const NOTE_EXTENSION = '.md'
const SAVED_TIME = 2000

const contentOf = (parts) => buildNoteFileContent({
    tags: parts.tags,
    properties: JSON.parse(parts.propertiesJson),
    invalidFrontmatter: parts.invalidFrontmatter,
    rawFrontmatter: parts.rawFrontmatter
}, parts.body)

const freeFilename = (title, current) => uniqueFilename(
    [...files.keys()],
    sanitizeFilename(title, NOTE_EXTENSION),
    NOTE_EXTENSION,
    current
)

const readFrontmatter = (filename) => parseFrontmatter(files.get(filename)).frontmatter
const readBody = (filename) => parseFrontmatter(files.get(filename)).body

const renderNotesHook = (initialNotes = [], select = (controller) => controller.api) => {
    const Wrapper = ({ children }) => {
        const [notes, setNotes] = useState(initialNotes)
        const [tags, setTags] = useState([])
        const notesByPath = useMemo(() => new Map(notes.map((note) => [note.path, note])), [notes])

        return (
            <NoteContext.Provider
                value={{
                    notes,
                    notesByPath,
                    setNotes,
                    tags,
                    setTags,
                    loading: false,
                    clear: () => { }
                }}
            >
                {children}
            </NoteContext.Provider>
        )
    }

    return renderHook(() => select(useNotesController()), { wrapper: Wrapper })
}

beforeEach(() => {
    files = new Map()
    mockDeleteBehavior = 'repository-trash'

    jest.clearAllMocks()
    mockFileStorage.fileExists.mockImplementation((_repositoryId, _folderPath, name) => files.has(name))
    mockFileStorage.scanMarkdownFiles.mockImplementation(() => (
        [...files.keys()].map((name) => ({ name }))
    ))
    mockFileStorage.noteModified.mockImplementation(async (_repositoryId, _folderPath, filename) => (
        files.has(filename) ? 2000 : null
    ))
    mockFileStorage.readNotes.mockImplementation(async (_repositoryId, paths) => (
        paths.map((path) => files.get(path) ?? null)
    ))
    mockFileStorage.writeNoteFile.mockImplementation((_uri, filename, content) => {
        files.set(filename, content)
        return { name: filename, creationTime: 1000, lastModified: 2000 }
    })
    mockFileStorage.saveNoteFile.mockImplementation(async ({ filename, content }) => {
        files.set(filename, content)
        return { updatedAt: 2000 }
    })
    mockFileStorage.saveNoteFiles.mockImplementation(async ({ files: batch }) => batch.map((file) => {
        files.set(file.filename, file.content)
        return { updatedAt: 2000 }
    }))
    mockFileStorage.saveRenamedNoteFile.mockImplementation(async ({ from, to, content }) => {
        files.delete(from)
        files.set(to, content)
        return { updatedAt: 2000 }
    })
    mockFileStorage.deleteNoteFile.mockImplementation((_repositoryId, _folderPath, filename) => {
        files.delete(filename)
    })
    mockFileStorage.fileExists.mockImplementation((_repositoryId, _folderPath, filename) => (
        files.has(filename)
    ))
    mockFileStorage.planNoteUpdateFile.mockImplementation(async ({ previousFilename, previousTitle, title }) => {
        const modified = files.has(previousFilename) ? SAVED_TIME : null

        if (title === previousTitle && modified !== null) {
            return { status: 'planned', filename: previousFilename, path: previousFilename, renamed: false, modified }
        }

        const filename = freeFilename(title, previousFilename)

        if (title !== previousTitle && files.has(`${sanitizeFilename(title, NOTE_EXTENSION)}${NOTE_EXTENSION}`)) {
            return { status: 'duplicateTitle' }
        }

        return { status: 'planned', filename, path: filename, renamed: filename !== previousFilename, modified }
    })
    mockFileStorage.createNoteFile.mockImplementation(async ({ title, parts }) => {
        const filename = freeFilename(title, null)

        files.set(filename, contentOf(parts))

        return { filename, path: filename, updatedAt: SAVED_TIME }
    })
    mockFileStorage.updateNoteFile.mockImplementation(async ({ request }) => {
        const { previousFilename, plan, draft } = request

        if (plan.renamed) files.delete(previousFilename)
        files.set(plan.filename, contentOf(draft))

        return { updatedAt: SAVED_TIME, merged: null, keptVersionFailed: false }
    })
})

describe('split values', () => {
    test('keeps the same actions when the notes change', async () => {
        const { result } = await renderNotesHook([MOCK_GROCERIES_NOTE], (controller) => controller)
        const { actions } = result.current

        await act(async () => {
            await result.current.api.updateNote({ ...MOCK_GROCERIES_NOTE, note: 'changed' })
        })

        expect(result.current.api.notes[0].note).toBe('changed')
        expect(result.current.actions).toBe(actions)
    })
})

describe('save note', () => {
    test('adds the note to state and writes its file and frontmatter', async () => {
        const { result } = await renderNotesHook()
        let saved

        await act(async () => {
            saved = await result.current.saveNote(MOCK_GROCERIES_DRAFT)
        })

        expect(saved).toEqual({
            path: 'Groceries.md',
            filename: 'Groceries.md',
            createdAt: 2000,
            updatedAt: 2000
        })
        expect(result.current.notes).toHaveLength(1)
        expect(result.current.notes[0].folderPath).toBe('')
        expect(result.current.notes[0].path).toBe('Groceries.md')
        expect(readBody('Groceries.md')).toBe('milk, eggs')
        expect(readFrontmatter('Groceries.md')).toEqual({})
    })

    test('disambiguates the filename when the title is already taken', async () => {
        files.set('Groceries.md', 'existing')
        const { result } = await renderNotesHook()

        await act(async () => {
            await result.current.saveNote(MOCK_DUPLICATE_TITLE_DRAFT)
        })

        expect(readBody('Groceries (2).md')).toBe('new content')
        expect(readFrontmatter('Groceries (2).md')).toEqual({})
    })

    test('adds the note to state only when the folder is unknown', async () => {
        const { result } = await renderNotesHook()

        await act(async () => {
            await result.current.saveNote(MOCK_GROCERIES_DRAFT, 'missing-repo')
        })

        expect(result.current.notes).toHaveLength(1)
        expect(mockFileStorage.createNoteFile).not.toHaveBeenCalled()
    })
})

describe('update note', () => {
    test('saves updates of the same note one after another', async () => {
        files.set('Groceries.md', '---\ntags: []\n---\n\nold content')
        const { result } = await renderNotesHook([MOCK_GROCERIES_NOTE])
        const order = []
        let releaseFirst

        mockFileStorage.updateNoteFile.mockImplementationOnce(() => new Promise((resolve) => {
            order.push('first-start')
            releaseFirst = () => {
                order.push('first-end')
                resolve({ updatedAt: 3000, merged: null })
            }
        }))
        mockFileStorage.updateNoteFile.mockImplementationOnce(async () => {
            order.push('second-start')
            return { updatedAt: 4000, merged: null }
        })

        let first
        let second

        await act(async () => {
            first = result.current.updateNote({ ...MOCK_GROCERIES_NOTE, note: 'one' })
            second = result.current.updateNote({ ...MOCK_GROCERIES_NOTE, note: 'two' })
            await new Promise((resolve) => { setTimeout(resolve, 0) })
            releaseFirst()
            await Promise.all([first, second])
        })

        expect(order).toEqual(['first-start', 'first-end', 'second-start'])
    })

    test('rewrites the file content without renaming when the title is unchanged', async () => {
        files.set('Groceries.md', '---\ntags: []\n---\n\nold content')
        const { result } = await renderNotesHook([MOCK_GROCERIES_NOTE])

        await act(async () => {
            await result.current.updateNote({ ...MOCK_GROCERIES_NOTE, note: 'updated content' })
        })

        expect(readBody('Groceries.md')).toBe('updated content')
        expect(mockFileStorage.updateNoteFile.mock.calls[0][0].request.plan.renamed).toBe(false)
        expect(result.current.notes[0].note).toBe('updated content')
    })

    test('plans the update with the previous and the new title', async () => {
        files.set('Old title.md', '---\ntags: []\n---\n\ncontent')
        const { result } = await renderNotesHook([MOCK_OLD_TITLE_NOTE])

        await act(async () => {
            await result.current.updateNote({ ...MOCK_OLD_TITLE_NOTE, title: 'New title' })
        })

        expect(mockFileStorage.planNoteUpdateFile).toHaveBeenCalledWith({
            repositoryId: 'repo-1',
            folderPath: '',
            previousFilename: 'Old title.md',
            previousTitle: 'Old title',
            title: 'New title'
        })
    })

    test('throws a duplicate-title error without touching the filesystem', async () => {
        files.set('Old title.md', '---\ntags: []\n---\n\ncontent')
        files.set('Groceries.md', '---\ntags: []\n---\n\nmilk, eggs')
        const { result } = await renderNotesHook([MOCK_OLD_TITLE_NOTE, MOCK_GROCERIES_NOTE])

        await expect(act(async () => {
            await result.current.updateNote({ ...MOCK_OLD_TITLE_NOTE, title: 'Groceries' })
        })).rejects.toMatchObject({ code: 'DUPLICATE_TITLE' })

        expect(mockFileStorage.updateNoteFile).not.toHaveBeenCalled()
        expect(files.has('Old title.md')).toBe(true)
    })

    test('renames the file and its version history when the title changes', async () => {
        files.set('Old title.md', '---\ntags: []\n---\n\ncontent')
        const { result } = await renderNotesHook([MOCK_OLD_TITLE_NOTE])
        let updated

        await act(async () => {
            updated = await result.current.updateNote({
                ...MOCK_OLD_TITLE_NOTE,
                title: 'New title'
            })
        })

        expect(updated).toEqual({
            path: 'New title.md',
            filename: 'New title.md',
            createdAt: 1,
            updatedAt: 2000
        })
        expect(mockFileStorage.updateNoteFile.mock.calls[0][0].request).toEqual(
            expect.objectContaining({
                previousFilename: 'Old title.md',
                plan: expect.objectContaining({ filename: 'New title.md', renamed: true })
            })
        )
        expect(files.has('Old title.md')).toBe(false)
        expect(readFrontmatter('New title.md')).toEqual({})
        expect(result.current.notes[0].path).toBe('New title.md')
    })

    test('never touches wiki-links in other notes, even if the title changes', async () => {
        const linkingNote = {
            path: 'Linker.md',
            filename: 'Linker.md',
            title: 'Linker',
            note: 'See [[Old title]] for details',
            tags: [],
            folderPath: '',
            createdAt: 1
        }

        files.set('Old title.md', '---\ntags: []\n---\n\ncontent')
        files.set('Linker.md', linkingNote.note)

        const { result } = await renderNotesHook([MOCK_OLD_TITLE_NOTE, linkingNote])

        await act(async () => {
            await result.current.updateNote({ ...MOCK_OLD_TITLE_NOTE, title: 'New title' })
        })

        expect(files.get('Linker.md')).toBe('See [[Old title]] for details')
        expect(
            result.current.notes.find((n) => n.path === 'Linker.md').note
        ).toBe('See [[Old title]] for details')
        expect(readFrontmatter('New title.md')).toEqual({})
    })

    test('updates other notes independently of updateNote', async () => {
        const linkingNote = {
            path: 'Linker.md',
            filename: 'Linker.md',
            title: 'Linker',
            note: 'See [[Old title]] for details',
            tags: [],
            folderPath: '',
            createdAt: 1
        }

        files.set('Old title.md', '---\ntags: []\n---\n\ncontent')
        files.set('Linker.md', linkingNote.note)

        const { result } = await renderNotesHook([MOCK_OLD_TITLE_NOTE, linkingNote])

        await act(async () => {
            await result.current.updateNote({ ...MOCK_OLD_TITLE_NOTE, title: 'New title' })
        })

        await act(async () => {
            await result.current.propagateWikiLinkRename(
                'Old title.md',
                'New title',
                [MOCK_OLD_TITLE_NOTE, linkingNote],
                new Map()
            )
        })

        expect(readBody('Linker.md')).toBe('See [[New title]] for details')
        expect(
            result.current.notes.find((n) => n.path === 'Linker.md').note
        ).toBe('See [[New title]] for details')
    })

    test('rewrites heading links in other notes when a heading is renamed', async () => {
        const targetNote = {
            ...MOCK_OLD_TITLE_NOTE,
            note: '# Old'
        }
        const linkingNote = {
            path: 'Linker.md',
            filename: 'Linker.md',
            title: 'Linker',
            note: 'See [[Old title#Old]] and [[Other#Old]]',
            tags: [],
            folderPath: '',
            createdAt: 1
        }

        files.set('Old title.md', '# Old')
        files.set('Linker.md', linkingNote.note)

        const { result } = await renderNotesHook([targetNote, linkingNote])

        await act(async () => {
            await result.current.propagateHeadingRename(
                'Old title.md',
                [{ from: 'Old', to: 'New' }],
                [targetNote, linkingNote],
                new Map()
            )
        })

        expect(readBody('Linker.md')).toBe('See [[Old title#New]] and [[Other#Old]]')
        expect(result.current.notes.find((n) => n.path === 'Linker.md').note)
            .toBe('See [[Old title#New]] and [[Other#Old]]')
    })

    test('does nothing when the note file no longer exists on disk', async () => {
        const { result } = await renderNotesHook([MOCK_GHOST_NOTE])

        await act(async () => {
            await result.current.updateNote({ ...MOCK_GHOST_NOTE, note: 'y' })
        })

        expect(mockFileStorage.writeNoteFile).not.toHaveBeenCalled()
    })

    test('does nothing when the note folder cannot be resolved', async () => {
        const { result } = await renderNotesHook([MOCK_ORPHANED_NOTE])

        await act(async () => {
            await result.current.updateNote({ ...MOCK_ORPHANED_NOTE, note: 'y' })
        })

        expect(mockFileStorage.writeNoteFile).not.toHaveBeenCalled()
    })

    test('creates the note instead of dropping an edit missing from state', async () => {
        const { result } = await renderNotesHook([])
        let saved

        await act(async () => {
            saved = await result.current.updateNote(MOCK_UNSAVED_NOTE)
        })

        expect(saved).toEqual({
            path: 'Untitled.md',
            filename: 'Untitled.md',
            createdAt: 2000,
            updatedAt: 2000
        })
        expect(result.current.notes).toHaveLength(1)
        expect(result.current.notes[0].path).toBe('Untitled.md')
        expect(readBody('Untitled.md')).toBe('quick note content')
        expect(readFrontmatter('Untitled.md')).toEqual({})
    })
})

describe('delete note', () => {
    test('removes the note from state and permanently deletes its file and versions', async () => {
        mockDeleteBehavior = 'permanent'
        files.set('Groceries.md', '---\ntags: []\n---\n\ncontent')
        const { result } = await renderNotesHook([MOCK_GROCERIES_NOTE])

        await act(async () => {
            await result.current.deleteNote('Groceries.md')
        })

        expect(result.current.notes).toEqual([])
        expect(files.has('Groceries.md')).toBe(false)
        expect(mockFileStorage.deleteVersions).toHaveBeenCalledWith('repo-1', 'Groceries.md')
    })

    test('moves the note to the repository trash folder by default', async () => {
        files.set('Groceries.md', '---\ntags: []\n---\n\ncontent')
        const { result } = await renderNotesHook([MOCK_GROCERIES_NOTE])

        await act(async () => {
            await result.current.deleteNote('Groceries.md')
        })

        expect(mockFileStorage.trashNote).toHaveBeenCalledWith({
            repositoryId: 'repo-1',
            folderPath: '',
            filename: 'Groceries.md'
        })
    })

    test('restores the note in state when moving it fails', async () => {
        mockFileStorage.trashNote.mockRejectedValueOnce(new Error('move failed'))
        files.set('Groceries.md', '---\ntags: []\n---\n\ncontent')
        const { result } = await renderNotesHook([MOCK_GROCERIES_NOTE])

        await act(async () => {
            await expect(
                result.current.deleteNote('Groceries.md')
            ).rejects.toThrow('move failed')
        })

        expect(result.current.notes).toEqual([MOCK_GROCERIES_NOTE])
    })

    test('is a no-op when the note path does not exist', async () => {
        const { result } = await renderNotesHook([])

        await act(async () => {
            await result.current.deleteNote('missing.md')
        })

        expect(mockFileStorage.deleteNoteFile).not.toHaveBeenCalled()
    })

    test('removes the note from state only when the folder is unknown', async () => {
        const { result } = await renderNotesHook([MOCK_ORPHANED_NOTE])

        await act(async () => {
            await result.current.deleteNote('Orphaned.md')
        })

        expect(result.current.notes).toEqual([])
        expect(mockFileStorage.fileExists).not.toHaveBeenCalled()
        expect(mockFileStorage.deleteNoteFile).not.toHaveBeenCalled()
    })
})

describe('get note', () => {
    test('returns the matching note', async () => {
        const { result } = await renderNotesHook([MOCK_MINIMAL_NOTE])

        expect(result.current.getNote('Groceries.md')).toBe(MOCK_MINIMAL_NOTE)
    })

    test('returns an empty object when no note matches', async () => {
        const { result } = await renderNotesHook([])

        expect(result.current.getNote('missing.md')).toEqual({})
    })
})
