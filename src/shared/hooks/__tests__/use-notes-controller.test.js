import { useMemo, useState } from 'react'
import { act, renderHook } from '@testing-library/react-native'

import { useNotesController } from '../use-notes-controller'
import { MOCK_REPO_URI } from '../__fixtures__/constants'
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
import { parseFrontmatter } from '@/shared/utils/frontmatter'

const mockFileStorage = {
    fileExists: jest.fn(),
    listMarkdownFiles: jest.fn(() => []),
    writeNoteFile: jest.fn(),
    saveNoteFile: jest.fn(),
    saveNoteFiles: jest.fn(),
    saveRenamedNoteFile: jest.fn(),
    deleteNoteFile: jest.fn(),
    findFile: jest.fn(),
    getExistingFile: jest.fn(),
    deleteVersions: jest.fn(),
    trashNote: jest.fn(async () => 'Groceries.md')
}

let mockDeleteBehavior = null

jest.mock('@react-native-async-storage/async-storage', () => ({
    default: {}
}))
jest.mock('../use-file-storage', () => ({
    useFileStorage: () => mockFileStorage
}))
const mockStorage = { getItem: jest.fn(async () => mockDeleteBehavior) }

jest.mock('../use-storage', () => ({
    useStorage: () => mockStorage
}))
jest.mock('../use-repository-data', () => ({
    useRepositoryData: () => async () => ({ notes: [], tags: [] })
}))
jest.mock('../use-folders', () => ({
    useFolders: () => ({
        activeFolder: { id: 'repo-1', uri: MOCK_REPO_URI },
        folders: [{ id: 'repo-1', uri: MOCK_REPO_URI }],
        getRootRepository: (folder) => folder
    })
}))

let files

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
    mockDeleteBehavior = null

    jest.clearAllMocks()
    mockFileStorage.fileExists.mockImplementation((_uri, name) => files.has(name))
    mockFileStorage.listMarkdownFiles.mockImplementation(() => (
        [...files.keys()].map((name) => ({ name }))
    ))
    mockFileStorage.getExistingFile.mockImplementation((name) => (
        files.has(name)
            ? {
                name,
                text: async () => files.get(name),
                delete: () => files.delete(name)
            }
            : undefined
    ))
    mockFileStorage.writeNoteFile.mockImplementation((_uri, filename, content) => {
        files.set(filename, content)
        return { name: filename, creationTime: 1000, lastModified: 2000 }
    })
    mockFileStorage.saveNoteFile.mockImplementation(async ({ filename, content }) => {
        files.set(filename, content)
        return { fileUri: `file:///repo/${filename}`, updatedAt: 2000 }
    })
    mockFileStorage.saveNoteFiles.mockImplementation(async ({ files: batch }) => batch.map((file) => {
        files.set(file.filename, file.content)
        return { fileUri: `file:///repo/${file.filename}`, updatedAt: 2000 }
    }))
    mockFileStorage.saveRenamedNoteFile.mockImplementation(async ({ from, to, content }) => {
        files.delete(from)
        files.set(to, content)
        return { fileUri: `file:///repo/${to}`, updatedAt: 2000 }
    })
    mockFileStorage.deleteNoteFile.mockImplementation((_uri, filename) => {
        files.delete(filename)
    })
    mockFileStorage.findFile.mockImplementation((_uri, filename) => (
        files.has(filename)
            ? {
                name: filename,
                text: async () => files.get(filename),
                delete: () => files.delete(filename)
            }
            : undefined
    ))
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
            path: 'repo-1::Groceries.md',
            filename: 'Groceries.md',
            fileUri: 'file:///repo/Groceries.md',
            createdAt: 2000,
            updatedAt: 2000
        })
        expect(result.current.notes).toHaveLength(1)
        expect(result.current.notes[0].folderId).toBe('repo-1')
        expect(result.current.notes[0].path).toBe('repo-1::Groceries.md')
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
        expect(mockFileStorage.listMarkdownFiles).not.toHaveBeenCalled()
        expect(mockFileStorage.writeNoteFile).not.toHaveBeenCalled()
    })
})

describe('update note', () => {
    test('saves updates of the same note one after another', async () => {
        files.set('Groceries.md', '---\ntags: []\n---\n\nold content')
        const { result } = await renderNotesHook([MOCK_GROCERIES_NOTE])
        const order = []
        let releaseFirst

        mockFileStorage.saveNoteFile.mockImplementationOnce(() => new Promise((resolve) => {
            order.push('first-start')
            releaseFirst = () => {
                order.push('first-end')
                resolve({ fileUri: 'file:///repo/Groceries.md', updatedAt: 3000 })
            }
        }))
        mockFileStorage.saveNoteFile.mockImplementationOnce(async () => {
            order.push('second-start')
            return { fileUri: 'file:///repo/Groceries.md', updatedAt: 4000 }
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
        expect(mockFileStorage.saveRenamedNoteFile).not.toHaveBeenCalled()
        expect(result.current.notes[0].note).toBe('updated content')
    })

    test('checks the new title against the listed notes and finds the old file by name', async () => {
        files.set('Old title.md', '---\ntags: []\n---\n\ncontent')
        const { result } = await renderNotesHook([MOCK_OLD_TITLE_NOTE])

        await act(async () => {
            await result.current.updateNote({ ...MOCK_OLD_TITLE_NOTE, title: 'New title' })
        })

        expect(mockFileStorage.listMarkdownFiles).toHaveBeenCalledWith(MOCK_REPO_URI)
        expect(mockFileStorage.findFile).toHaveBeenCalledTimes(1)
    })

    test('throws a duplicate-title error without touching the filesystem', async () => {
        files.set('Old title.md', '---\ntags: []\n---\n\ncontent')
        files.set('Groceries.md', '---\ntags: []\n---\n\nmilk, eggs')
        const { result } = await renderNotesHook([MOCK_OLD_TITLE_NOTE, MOCK_GROCERIES_NOTE])

        await expect(act(async () => {
            await result.current.updateNote({ ...MOCK_OLD_TITLE_NOTE, title: 'Groceries' })
        })).rejects.toMatchObject({ code: 'DUPLICATE_TITLE' })

        expect(mockFileStorage.writeNoteFile).not.toHaveBeenCalled()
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
            path: 'repo-1::New title.md',
            filename: 'New title.md',
            fileUri: 'file:///repo/New title.md',
            createdAt: 1,
            updatedAt: 2000
        })
        expect(mockFileStorage.saveRenamedNoteFile).toHaveBeenCalledWith(
            expect.objectContaining({
                history: {
                    rootUri: MOCK_REPO_URI,
                    fromKey: 'Old title.md',
                    toKey: 'New title.md'
                }
            })
        )
        expect(files.has('Old title.md')).toBe(false)
        expect(readFrontmatter('New title.md')).toEqual({})
        expect(result.current.notes[0].path).toBe('repo-1::New title.md')
    })

    test('never touches wiki-links in other notes, even if the title changes', async () => {
        const linkingNote = {
            path: 'repo-1::Linker.md',
            filename: 'Linker.md',
            title: 'Linker',
            note: 'See [[Old title]] for details',
            tags: [],
            folderId: 'repo-1',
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
            result.current.notes.find((n) => n.path === 'repo-1::Linker.md').note
        ).toBe('See [[Old title]] for details')
        expect(readFrontmatter('New title.md')).toEqual({})
    })

    test('updates other notes independently of updateNote', async () => {
        const linkingNote = {
            path: 'repo-1::Linker.md',
            filename: 'Linker.md',
            title: 'Linker',
            note: 'See [[Old title]] for details',
            tags: [],
            folderId: 'repo-1',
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
                'repo-1::Old title.md',
                'New title',
                [MOCK_OLD_TITLE_NOTE, linkingNote],
                new Map()
            )
        })

        expect(readBody('Linker.md')).toBe('See [[New title]] for details')
        expect(
            result.current.notes.find((n) => n.path === 'repo-1::Linker.md').note
        ).toBe('See [[New title]] for details')
    })

    test('rewrites heading links in other notes when a heading is renamed', async () => {
        const targetNote = {
            ...MOCK_OLD_TITLE_NOTE,
            note: '# Old'
        }
        const linkingNote = {
            path: 'repo-1::Linker.md',
            filename: 'Linker.md',
            title: 'Linker',
            note: 'See [[Old title#Old]] and [[Other#Old]]',
            tags: [],
            folderId: 'repo-1',
            createdAt: 1
        }

        files.set('Old title.md', '# Old')
        files.set('Linker.md', linkingNote.note)

        const { result } = await renderNotesHook([targetNote, linkingNote])

        await act(async () => {
            await result.current.propagateHeadingRename(
                'repo-1::Old title.md',
                [{ from: 'Old', to: 'New' }],
                [targetNote, linkingNote],
                new Map()
            )
        })

        expect(readBody('Linker.md')).toBe('See [[Old title#New]] and [[Other#Old]]')
        expect(result.current.notes.find((n) => n.path === 'repo-1::Linker.md').note)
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

        expect(mockFileStorage.findFile).not.toHaveBeenCalled()
        expect(mockFileStorage.writeNoteFile).not.toHaveBeenCalled()
    })

    test('creates the note instead of dropping an edit missing from state', async () => {
        const { result } = await renderNotesHook([])
        let saved

        await act(async () => {
            saved = await result.current.updateNote(MOCK_UNSAVED_NOTE)
        })

        expect(saved).toEqual({
            path: 'repo-1::Untitled.md',
            filename: 'Untitled.md',
            fileUri: 'file:///repo/Untitled.md',
            createdAt: 2000,
            updatedAt: 2000
        })
        expect(result.current.notes).toHaveLength(1)
        expect(result.current.notes[0].path).toBe('repo-1::Untitled.md')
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
            await result.current.deleteNote('repo-1::Groceries.md')
        })

        expect(result.current.notes).toEqual([])
        expect(files.has('Groceries.md')).toBe(false)
        expect(mockFileStorage.deleteVersions).toHaveBeenCalledWith(MOCK_REPO_URI, 'Groceries.md')
    })

    test('moves the note to the repository trash folder by default', async () => {
        files.set('Groceries.md', '---\ntags: []\n---\n\ncontent')
        const { result } = await renderNotesHook([MOCK_GROCERIES_NOTE])

        await act(async () => {
            await result.current.deleteNote('repo-1::Groceries.md')
        })

        expect(mockFileStorage.trashNote).toHaveBeenCalledWith({
            rootUri: MOCK_REPO_URI,
            folderId: 'repo-1',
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
                result.current.deleteNote('repo-1::Groceries.md')
            ).rejects.toThrow('move failed')
        })

        expect(result.current.notes).toEqual([MOCK_GROCERIES_NOTE])
    })

    test('is a no-op when the note path does not exist', async () => {
        const { result } = await renderNotesHook([])

        await act(async () => {
            await result.current.deleteNote('repo-1::missing.md')
        })

        expect(mockFileStorage.deleteNoteFile).not.toHaveBeenCalled()
    })

    test('removes the note from state only when the folder is unknown', async () => {
        const { result } = await renderNotesHook([MOCK_ORPHANED_NOTE])

        await act(async () => {
            await result.current.deleteNote('missing-repo::Orphaned.md')
        })

        expect(result.current.notes).toEqual([])
        expect(mockFileStorage.findFile).not.toHaveBeenCalled()
        expect(mockFileStorage.deleteNoteFile).not.toHaveBeenCalled()
    })
})

describe('get note', () => {
    test('returns the matching note', async () => {
        const { result } = await renderNotesHook([MOCK_MINIMAL_NOTE])

        expect(result.current.getNote('repo-1::Groceries.md')).toBe(MOCK_MINIMAL_NOTE)
    })

    test('returns an empty object when no note matches', async () => {
        const { result } = await renderNotesHook([])

        expect(result.current.getNote('repo-1::missing.md')).toEqual({})
    })
})
