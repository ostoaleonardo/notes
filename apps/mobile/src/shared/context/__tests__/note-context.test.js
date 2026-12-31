import { useContext } from 'react'
import { act, renderHook, waitFor } from '@testing-library/react-native'

import { NoteContext, NoteProvider } from '../note-context'
import { getIndexingStatus, setIndexingStatus } from '@/shared/utils/indexing-status'

import { INDEXING_COMPLETE, INDEXING_NOTICE_MIN_FILES, INDEXING_STARTED } from '@/shared/constants/indexing'

const mockLoadRepositoryData = jest.fn()
const mockUpdatePinned = jest.fn()
const mockRemoveRecent = jest.fn()
const mockLoadNotesFromIndex = jest.fn()
const mockStopTracking = jest.fn()
let mockReportProgress = () => {}

let mockActiveRepository = null
let mockFolders = []
let mockScanningFolders = false
let mockPinned = new Set()
let mockRecent = []
const mockEntryInfo = jest.fn()

jest.mock('@react-native-async-storage/async-storage', () => ({
    default: {}
}))
jest.mock('@/shared/utils/index-progress', () => ({
    trackIndexProgress: (_repositoryId, onProgress) => {
        mockReportProgress = onProgress

        return mockStopTracking
    }
}))
jest.mock('@/shared/utils/file-storage/entries', () => ({
    entryInfo: (...args) => mockEntryInfo(...args)
}))
jest.mock('@/shared/utils/repository-index', () => ({
    syncRepositoryIndex: jest.fn().mockResolvedValue(false)
}))
jest.mock('@/shared/utils/index-notes', () => ({
    loadNotesFromIndex: (...args) => mockLoadNotesFromIndex(...args)
}))
jest.mock('../../hooks/use-repository-data', () => ({
    useRepositoryData: () => mockLoadRepositoryData
}))
jest.mock('../../hooks/use-folders', () => ({
    useFolders: () => ({
        activeRepository: mockActiveRepository,
        folders: mockFolders,
        scanningFolders: mockScanningFolders
    })
}))
jest.mock('../../hooks/use-utils', () => ({
    useUtils: () => ({ pinned: mockPinned, updatePinned: mockUpdatePinned })
}))
jest.mock('../../hooks/use-recent-notes', () => ({
    useRecentNotes: () => ({ recent: mockRecent, removeRecent: mockRemoveRecent })
}))

const renderNoteContext = () => renderHook(() => useContext(NoteContext), { wrapper: NoteProvider })

beforeEach(() => {
    jest.clearAllMocks()
    mockActiveRepository = null
    mockFolders = []
    mockScanningFolders = false
    mockPinned = new Set()
    mockRecent = []
    mockEntryInfo.mockReturnValue(null)
    mockLoadNotesFromIndex.mockResolvedValue([])
    setIndexingStatus(null)
})

describe('loading notes on mount', () => {
    test('does nothing while there is no active repository', async () => {
        const { result } = await renderNoteContext()

        expect(mockLoadRepositoryData).not.toHaveBeenCalled()
        expect(result.current.loading).toBe(true)
    })

    test('clears the indexing notice when the active repository disappears', async () => {
        const root = { id: 'repo-1', uri: 'content://repo-1', path: '' }
        mockActiveRepository = root
        mockFolders = [root]
        mockLoadRepositoryData.mockReturnValue(new Promise(() => {}))
        setIndexingStatus(INDEXING_STARTED)

        const { rerender } = await renderNoteContext()

        mockActiveRepository = null
        mockFolders = []
        await rerender({})

        expect(getIndexingStatus()).toBe(null)
    })

    test('loads notes and tags for the active folder tree', async () => {
        const root = { id: 'repo-1', uri: 'content://repo-1', path: '' }
        mockActiveRepository = root
        mockFolders = [root]
        mockLoadRepositoryData.mockResolvedValue({
            notes: [{ path: 'note-1.md', title: 'Hello', tags: ['work'], note: 'a #work/todo' }],
            changed: true
        })

        const { result } = await renderNoteContext()

        expect(mockLoadRepositoryData).toHaveBeenCalledWith(
            [root],
            root,
            [],
            { sync: expect.any(Function), list: expect.any(Function) }
        )
        expect(result.current.notes).toHaveLength(1)
        expect(result.current.tags).toEqual(['work', 'work/todo'])
        expect(result.current.loading).toBe(false)
    })

    test('loads notes when a root-only repository becomes active', async () => {
        const root = { id: 'repo-1', uri: 'content://repo-1', path: '' }
        mockLoadRepositoryData.mockResolvedValue({ notes: [], changed: false })

        const { result, rerender } = await renderNoteContext()

        mockActiveRepository = root
        mockFolders = [root]
        await rerender({})

        await waitFor(() => expect(result.current.loading).toBe(false))
        expect(mockLoadRepositoryData).toHaveBeenCalledTimes(1)
    })

    test('stops loading and keeps prior state when loadRepositoryData throws', async () => {
        const root = { id: 'repo-1', uri: 'content://repo-1', path: '' }
        mockActiveRepository = root
        mockFolders = [root]
        mockLoadRepositoryData.mockRejectedValue(new Error('disk error'))

        const { result } = await renderNoteContext()

        expect(result.current.loading).toBe(false)
        expect(result.current.notes).toEqual([])
    })
})

describe('loading from the folder index', () => {
    const root = { id: 'repo-1', uri: 'content://repo-1', path: '' }
    const cached = [{ path: 'A.md', title: 'A' }]

    beforeEach(() => {
        mockActiveRepository = root
        mockFolders = [root]
        mockLoadNotesFromIndex.mockResolvedValue(cached)
    })

    test('shows the indexed notes before the folder is synchronized', async () => {
        mockLoadRepositoryData.mockReturnValue(new Promise(() => {}))

        const { result } = await renderNoteContext()

        expect(mockLoadNotesFromIndex).toHaveBeenCalledWith(root, [''])
        expect(result.current.notes).toBe(cached)
        expect(result.current.loading).toBe(false)
    })

    test('hands the loader the index source to synchronize and list from', async () => {
        mockLoadRepositoryData.mockReturnValue(new Promise(() => {}))

        await renderNoteContext()

        const [tree, repository, previous, indexed] = mockLoadRepositoryData.mock.calls[0]

        expect([tree, repository, previous]).toEqual([[root], root, cached])
        expect(indexed).toEqual({ sync: expect.any(Function), list: expect.any(Function) })

        await indexed.list(['repo-1'])

        expect(mockLoadNotesFromIndex).toHaveBeenLastCalledWith(['repo-1'])
    })

    test('keeps the indexed notes when nothing changed', async () => {
        mockLoadRepositoryData.mockResolvedValue({
            notes: [...cached],
            changed: false
        })

        const { result } = await renderNoteContext()

        expect(result.current.notes).toBe(cached)
    })

    test('shows the notes found by the synchronization when the folder changed', async () => {
        const loaded = [{ path: 'B.md', title: 'B' }]
        mockLoadRepositoryData.mockResolvedValue({
            notes: loaded,
            changed: true
        })

        const { result } = await renderNoteContext()

        expect(result.current.notes).toBe(loaded)
    })

    test('starts with no notes when the index cannot be listed', async () => {
        mockLoadNotesFromIndex.mockRejectedValue(new Error('index unavailable'))
        mockLoadRepositoryData.mockReturnValue(new Promise(() => {}))

        const { result } = await renderNoteContext()

        expect(result.current.notes).toEqual([])
    })

    test('keeps a note edited while the folder was being synchronized', async () => {
        let finishLoading
        mockLoadRepositoryData.mockReturnValue(new Promise((resolve) => {
            finishLoading = resolve
        }))

        const { result } = await renderNoteContext()
        const edited = { path: 'A.md', title: 'A', note: 'edited' }

        await act(async () => {
            result.current.setNotes([edited])
        })
        await act(async () => {
            finishLoading({
                notes: [{ path: 'A.md', title: 'A', note: 'stale' }],
                changed: true
            })
        })

        expect(result.current.notes).toEqual([edited])
    })
})

describe('indexing status', () => {
    const root = { id: 'repo-1', uri: 'content://repo-1', path: '' }

    const loadReporting = () => {
        mockActiveRepository = root
        mockFolders = [root]
        mockLoadNotesFromIndex.mockResolvedValue([{ path: 'A.md' }])

        let finishLoading
        mockLoadRepositoryData.mockReturnValue(new Promise((resolve) => {
            finishLoading = resolve
        }))

        return () => act(async () => {
            finishLoading({ notes: [], changed: true })
        })
    }

    test('reports progress while many files are read and completes afterwards', async () => {
        const finish = loadReporting()

        await renderNoteContext()
        await act(async () => {
            mockReportProgress(INDEXING_NOTICE_MIN_FILES / 2, INDEXING_NOTICE_MIN_FILES)
        })
        expect(getIndexingStatus()).toEqual({ progress: 0.5 })

        await finish()
        expect(getIndexingStatus()).toBe(INDEXING_COMPLETE)
    })

    test('stays silent when only a few files changed', async () => {
        const finish = loadReporting()

        await renderNoteContext()
        await act(async () => {
            mockReportProgress(1, INDEXING_NOTICE_MIN_FILES - 1)
        })
        await finish()

        expect(getIndexingStatus()).toBeNull()
    })

    test('turns the first indexing notice into a progress bar', async () => {
        mockActiveRepository = root
        mockFolders = [root]
        mockLoadRepositoryData.mockReturnValue(new Promise(() => {}))

        await renderNoteContext()
        expect(getIndexingStatus()).toBe(INDEXING_STARTED)

        await act(async () => {
            mockReportProgress(1, 4)
        })

        expect(getIndexingStatus()).toEqual({ progress: 0.25 })
    })

    test('stops listening once the load finishes', async () => {
        const finish = loadReporting()

        await renderNoteContext()
        await finish()

        expect(mockStopTracking).toHaveBeenCalled()
    })

    test('announces indexing right away when the folder has no index yet', async () => {
        mockActiveRepository = root
        mockFolders = [root]
        mockLoadRepositoryData.mockReturnValue(new Promise(() => {}))

        const { result } = await renderNoteContext()

        expect(getIndexingStatus()).toBe(INDEXING_STARTED)
        expect(result.current.loading).toBe(true)
    })

    test('completes the notice once the first indexing finishes', async () => {
        mockActiveRepository = root
        mockFolders = [root]
        mockLoadRepositoryData.mockResolvedValue({ notes: [{ path: 'A.md' }], changed: true })

        await renderNoteContext()

        expect(getIndexingStatus()).toBe(INDEXING_COMPLETE)
    })

    test('clears the status when loading fails', async () => {
        mockActiveRepository = root
        mockFolders = [root]
        mockLoadRepositoryData.mockRejectedValue(new Error('disk error'))

        await renderNoteContext()

        expect(getIndexingStatus()).toBeNull()
    })
})

describe('reload after a folder scan', () => {
    const root = { id: 'repo-1', uri: 'content://repo-1', path: '' }

    test('shows the indexed notes and syncs only once the scan ends', async () => {
        mockActiveRepository = root
        mockFolders = [root]
        mockScanningFolders = true
        mockLoadNotesFromIndex.mockResolvedValue([{ path: 'note-1.md', title: 'Stored' }])
        mockLoadRepositoryData.mockResolvedValue({ notes: [], changed: false })

        const { result, rerender } = await renderNoteContext()

        expect(result.current.notes).toEqual([{ path: 'note-1.md', title: 'Stored' }])
        expect(mockLoadRepositoryData).not.toHaveBeenCalled()

        const child = { id: 'repo-1', path: 'child' }
        mockFolders = [root, child]
        mockScanningFolders = false
        await rerender({})

        expect(mockLoadRepositoryData).toHaveBeenCalledTimes(1)
        expect(mockLoadRepositoryData.mock.calls[0][0]).toEqual([root, child])
    })

    test('refreshes notes without toggling the loading flag', async () => {
        mockActiveRepository = root
        mockFolders = [root]
        mockLoadRepositoryData.mockResolvedValue({ notes: [] })

        const { result, rerender } = await renderNoteContext()

        mockLoadRepositoryData.mockResolvedValue({
            notes: [{ path: 'note-2.md', title: 'Fresh' }],
            changed: true
        })
        mockScanningFolders = true
        await rerender({})
        mockScanningFolders = false
        await rerender({})

        expect(mockLoadRepositoryData).toHaveBeenCalledTimes(2)
        expect(result.current.notes).toEqual([{ path: 'note-2.md', title: 'Fresh' }])
        expect(result.current.loading).toBe(false)
    })
})

describe('pruning stale pinned and recent entries', () => {
    test('removes pinned and recent notes that no longer resolve after loading', async () => {
        const root = { id: 'repo-1', uri: 'content://repo-1', path: '' }
        mockActiveRepository = root
        mockFolders = [root]
        mockPinned = new Set(['Gone.md', 'Kept.md'])
        mockRecent = ['Gone.md', 'AlsoGone.md']
        mockLoadRepositoryData.mockResolvedValue({
            notes: [{ path: 'Kept.md', title: 'Kept' }],
            changed: true
        })

        await renderNoteContext()

        expect(mockUpdatePinned).toHaveBeenCalledWith(new Set(['Kept.md']))
        expect(mockRemoveRecent).toHaveBeenCalledWith('Gone.md')
        expect(mockRemoveRecent).toHaveBeenCalledWith('AlsoGone.md')
    })

    test('keeps entries that are missing from the loaded list but exist on disk', async () => {
        const root = { id: 'repo-1', uri: 'content://repo-1', path: '' }
        mockActiveRepository = root
        mockFolders = [root]
        mockPinned = new Set(['Renamed/a.md'])
        mockRecent = ['Renamed/a.md']
        mockEntryInfo.mockReturnValue({ isDirectory: false })
        mockLoadRepositoryData.mockResolvedValue({ notes: [], changed: true })

        await renderNoteContext()

        expect(mockUpdatePinned).not.toHaveBeenCalled()
        expect(mockRemoveRecent).not.toHaveBeenCalled()
    })

    test('never prunes pinned template entries', async () => {
        const root = { id: 'repo-1', uri: 'content://repo-1', path: '' }
        mockActiveRepository = root
        mockFolders = [root]
        mockPinned = new Set(['templates/Weekly.md'])
        mockLoadRepositoryData.mockResolvedValue({ notes: [] })

        await renderNoteContext()

        expect(mockUpdatePinned).not.toHaveBeenCalled()
    })

    test('does nothing when every pinned and recent entry still resolves', async () => {
        const root = { id: 'repo-1', uri: 'content://repo-1', path: '' }
        mockActiveRepository = root
        mockFolders = [root]
        mockPinned = new Set(['Kept.md'])
        mockRecent = ['Kept.md']
        mockLoadRepositoryData.mockResolvedValue({
            notes: [{ path: 'Kept.md', title: 'Kept' }],
            changed: true
        })

        await renderNoteContext()

        expect(mockUpdatePinned).not.toHaveBeenCalled()
        expect(mockRemoveRecent).not.toHaveBeenCalled()
    })
})

describe('clear', () => {
    test('empties notes and the tags derived from them', async () => {
        const root = { id: 'repo-1', uri: 'content://repo-1', path: '' }
        mockActiveRepository = root
        mockFolders = [root]
        mockLoadRepositoryData.mockResolvedValue({
            notes: [{ path: 'note-1.md', title: 'Hello', tags: ['work'] }],
            changed: true
        })

        const { result } = await renderNoteContext()
        await waitFor(() => expect(result.current.notes).toHaveLength(1))

        await act(async () => {
            result.current.clear()
        })

        expect(result.current.notes).toEqual([])
        expect(result.current.tags).toEqual([])
    })
})

describe('tags across saves', () => {
    const loadOneNote = async () => {
        const root = { id: 'repo-1', uri: 'content://repo-1', path: '' }
        mockActiveRepository = root
        mockFolders = [root]
        mockLoadRepositoryData.mockResolvedValue({
            notes: [{ path: 'A.md', title: 'A', note: 'one', tags: ['work'] }],
            changed: true
        })

        const rendered = await renderNoteContext()
        await waitFor(() => expect(rendered.result.current.notes).toHaveLength(1))

        return rendered
    }

    test('keeps the same tags list when a save does not change any tag', async () => {
        const { result } = await loadOneNote()
        const before = result.current.tags

        await act(async () => {
            result.current.setNotes((notes) => notes.map((note) => ({ ...note, note: 'two' })))
        })

        expect(result.current.notes[0].note).toBe('two')
        expect(result.current.tags).toBe(before)
    })

    test('returns a new tags list when a save adds a tag', async () => {
        const { result } = await loadOneNote()

        await act(async () => {
            result.current.setNotes((notes) => notes.map((note) => ({ ...note, tags: ['work', 'home'] })))
        })

        expect(result.current.tags).toEqual(['home', 'work'])
    })
})

describe('a load that replaces an unfinished one', () => {
    const root = { id: 'repo-1', uri: 'content://repo-1', path: '' }
    const sub = { id: 'repo-1', uri: 'content://repo-1', path: 'sub' }
    const stored = [{ path: 'note-1.md', title: 'Hello', tags: [], updatedAt: 1 }]

    const loadLikeTheApp = async (tree, repository, previous, indexed) => {
        if ((await indexed.sync(tree)) === false) return { notes: previous, changed: false }

        const notes = await indexed.list(repository, tree.map((folder) => folder.path))

        return { notes, changed: notes.length !== previous.length }
    }

    const replaceTheFirstLoad = async () => {
        mockActiveRepository = root
        mockFolders = [root]
        const hook = await renderNoteContext()

        mockFolders = [root, sub]
        await hook.rerender({})

        return hook
    }

    beforeEach(() => mockLoadRepositoryData.mockImplementation(loadLikeTheApp))

    test('lists the notes when the first snapshot never arrived', async () => {
        mockLoadNotesFromIndex
            .mockReturnValueOnce(new Promise(() => {}))
            .mockResolvedValue(stored)

        const { result } = await replaceTheFirstLoad()

        await waitFor(() => expect(result.current.notes).toHaveLength(1))
    })

    test('lists the notes when the first sync was still running', async () => {
        mockLoadNotesFromIndex
            .mockResolvedValueOnce([])
            .mockResolvedValue(stored)
        mockLoadRepositoryData
            .mockReturnValueOnce(new Promise(() => {}))
            .mockImplementation(loadLikeTheApp)

        const { result } = await replaceTheFirstLoad()

        await waitFor(() => expect(result.current.notes).toHaveLength(1))
    })

    test('keeps the snapshot without listing again when nothing changed', async () => {
        mockActiveRepository = root
        mockFolders = [root]
        mockLoadNotesFromIndex.mockResolvedValue(stored)

        const { result } = await renderNoteContext()

        await waitFor(() => expect(result.current.loading).toBe(false))
        expect(result.current.notes).toHaveLength(1)
        expect(mockLoadNotesFromIndex).toHaveBeenCalledTimes(1)
    })
})
