import { useContext } from 'react'
import { act, renderHook, waitFor } from '@testing-library/react-native'

import { RecentNotesContext, RecentNotesProvider } from '../recent-notes-context'
import { buildNotePath } from '@/shared/utils/note-path'

import { RECENT_NOTES_LIMIT } from '@/shared/constants/default-values'

const mockFileStorage = {
    readState: jest.fn(),
    writeState: jest.fn()
}

const mockFolders = { activeFolderTree: [] }

jest.mock('@/shared/hooks/use-file-storage', () => ({
    useFileStorage: () => mockFileStorage
}))

jest.mock('@/shared/hooks/use-folders', () => ({
    useFolders: () => mockFolders
}))

jest.mock('@/shared/utils/log-error', () => ({
    logError: jest.fn()
}))

const ROOT_URI = 'content://repo'

const tree = [
    { id: 'root', uri: ROOT_URI, alias: 'repo', parentId: null },
    { id: 'work', uri: `${ROOT_URI}/Work`, alias: 'Work', parentId: 'root' }
]

const rootNote = (name) => buildNotePath('root', name)
const workNote = (name) => buildNotePath('work', name)

const setup = async (stored = {}) => {
    mockFileStorage.readState.mockResolvedValue(stored)
    const hook = await renderHook(() => useContext(RecentNotesContext), {
        wrapper: RecentNotesProvider
    })
    await waitFor(() => expect(mockFileStorage.readState).toHaveBeenCalled())
    return hook
}

const lastWrite = () => mockFileStorage.writeState.mock.calls.at(-1)[2]

describe('recent notes of the active repository', () => {
    beforeEach(() => {
        jest.clearAllMocks()
        mockFolders.activeFolderTree = tree
        mockFileStorage.writeState.mockResolvedValue()
    })

    test('loads recents and the active note from recents.json', async () => {
        const { result } = await setup({
            active: 'Work/b.md',
            recents: ['Work/b.md', 'a.md']
        })

        await waitFor(() => {
            expect(result.current.recent).toEqual([workNote('b.md'), rootNote('a.md')])
        })
        expect(result.current.activeId).toBe(workNote('b.md'))
        expect(mockFileStorage.readState).toHaveBeenCalledWith(ROOT_URI, 'recents.json', {})
    })

    test('ignores paths that no longer match a folder', async () => {
        const { result } = await setup({
            active: 'Gone/x.md',
            recents: ['Gone/x.md', 'a.md']
        })

        await waitFor(() => expect(result.current.recent).toEqual([rootNote('a.md')]))
        expect(result.current.activeId).toBe('')
    })

    test('starts empty when there is no active repository', async () => {
        mockFolders.activeFolderTree = []

        const { result } = await renderHook(() => useContext(RecentNotesContext), {
            wrapper: RecentNotesProvider
        })

        expect(result.current.recent).toEqual([])
        expect(mockFileStorage.readState).not.toHaveBeenCalled()
    })

    test('registers a note as active and first in the list', async () => {
        const { result } = await setup({ active: 'a.md', recents: ['a.md', 'b.md'] })
        await waitFor(() => expect(result.current.recent).toHaveLength(2))

        await act(async () => result.current.registerCurrent(workNote('c.md')))

        expect(result.current.activeId).toBe(workNote('c.md'))
        expect(lastWrite()).toEqual({
            active: 'Work/c.md',
            recents: ['Work/c.md', 'a.md', 'b.md']
        })
    })

    test('moves an already listed note to the front', async () => {
        const { result } = await setup({ active: 'a.md', recents: ['a.md', 'b.md'] })
        await waitFor(() => expect(result.current.recent).toHaveLength(2))

        await act(async () => result.current.registerCurrent(rootNote('b.md')))

        expect(lastWrite().recents).toEqual(['b.md', 'a.md'])
    })

    test('caps the list at the limit', async () => {
        const paths = Array.from({ length: RECENT_NOTES_LIMIT }, (_, index) => `n${index}.md`)
        const { result } = await setup({ active: paths[0], recents: paths })
        await waitFor(() => expect(result.current.recent).toHaveLength(RECENT_NOTES_LIMIT))

        await act(async () => result.current.registerCurrent(rootNote('new.md')))

        expect(lastWrite().recents).toHaveLength(RECENT_NOTES_LIMIT)
        expect(lastWrite().recents[0]).toBe('new.md')
    })

    test('does not write when the note is already the latest active one', async () => {
        const { result } = await setup({ active: 'a.md', recents: ['a.md'] })
        await waitFor(() => expect(result.current.recent).toHaveLength(1))

        await act(async () => result.current.registerCurrent(rootNote('a.md')))

        expect(mockFileStorage.writeState).not.toHaveBeenCalled()
    })

    test('clears the active note without touching the list', async () => {
        const { result } = await setup({ active: 'a.md', recents: ['a.md'] })
        await waitFor(() => expect(result.current.activeId).toBe(rootNote('a.md')))

        await act(async () => result.current.registerCurrent(''))

        expect(lastWrite()).toEqual({ active: '', recents: ['a.md'] })
    })

    test('removes a note from the list', async () => {
        const { result } = await setup({ active: '', recents: ['a.md', 'b.md'] })
        await waitFor(() => expect(result.current.recent).toHaveLength(2))

        await act(async () => result.current.removeRecent(rootNote('a.md')))

        expect(result.current.recent).toEqual([rootNote('b.md')])
        expect(lastWrite().recents).toEqual(['b.md'])
    })

    test('clears every recent note', async () => {
        const { result } = await setup({ active: '', recents: ['a.md', 'b.md'] })
        await waitFor(() => expect(result.current.recent).toHaveLength(2))

        await act(async () => result.current.clearRecent())

        expect(result.current.recent).toEqual([])
        expect(lastWrite().recents).toEqual([])
    })

    test('keeps unknown fields of the file when writing', async () => {
        const { result } = await setup({ active: '', recents: [], extra: 1 })

        await act(async () => result.current.registerCurrent(rootNote('a.md')))

        expect(lastWrite()).toEqual({ active: 'a.md', recents: ['a.md'], extra: 1 })
    })
})
