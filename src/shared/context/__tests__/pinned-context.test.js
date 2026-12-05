import { useContext } from 'react'
import { act, renderHook, waitFor } from '@testing-library/react-native'

import { PinnedContext, PinnedProvider } from '../pinned-context'
import { buildNotePath } from '@/shared/utils/note-path'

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
    { id: 'root/Work', uri: `${ROOT_URI}/Work`, alias: 'Work', parentId: 'root' }
]

const setup = () => renderHook(() => useContext(PinnedContext), { wrapper: PinnedProvider })

describe('pinned notes of the active repository', () => {
    beforeEach(() => {
        jest.clearAllMocks()
        mockFolders.activeFolderTree = tree
        mockFileStorage.readState.mockResolvedValue([])
        mockFileStorage.writeState.mockResolvedValue()
    })

    test('loads the pinned file of the active repository', async () => {
        mockFileStorage.readState.mockResolvedValue([
            { type: 'file', ctime: 1, path: 'Work/b.md' }
        ])

        const { result } = await setup()

        await waitFor(() => {
            expect(result.current.pinned).toEqual(new Set([buildNotePath('root/Work', 'b.md')]))
        })
        expect(mockFileStorage.readState).toHaveBeenCalledWith(ROOT_URI, 'pinned.json', [])
    })

    test('starts empty when there is no active repository', async () => {
        mockFolders.activeFolderTree = []

        const { result } = await setup()

        expect(result.current.pinned.size).toBe(0)
        expect(mockFileStorage.readState).not.toHaveBeenCalled()
    })

    test('writes the relative path of a note that gets pinned', async () => {
        const { result } = await setup()
        await waitFor(() => expect(mockFileStorage.readState).toHaveBeenCalled())

        await act(async () => result.current.updatePinned(new Set([buildNotePath('root', 'a.md')])))

        expect(result.current.pinned).toEqual(new Set([buildNotePath('root', 'a.md')]))
        expect(mockFileStorage.writeState).toHaveBeenCalledWith(
            ROOT_URI,
            'pinned.json',
            [expect.objectContaining({ type: 'file', path: 'a.md' })]
        )
    })

    test('keeps items it does not understand when pinning', async () => {
        const folder = { type: 'folder', ctime: 1, path: 'Work' }
        mockFileStorage.readState.mockResolvedValue([folder])
        const { result } = await setup()
        await waitFor(() => expect(mockFileStorage.readState).toHaveBeenCalled())

        await act(async () => result.current.updatePinned(new Set([buildNotePath('root', 'a.md')])))

        expect(mockFileStorage.writeState.mock.calls[0][2][0]).toEqual(folder)
    })

    test('removes the item of a note that gets unpinned', async () => {
        mockFileStorage.readState.mockResolvedValue([
            { type: 'file', ctime: 1, path: 'a.md' }
        ])
        const { result } = await setup()
        await waitFor(() => expect(result.current.pinned.size).toBe(1))

        await act(async () => result.current.updatePinned(new Set()))

        expect(result.current.pinned.size).toBe(0)
        expect(mockFileStorage.writeState).toHaveBeenCalledWith(ROOT_URI, 'pinned.json', [])
    })
})
