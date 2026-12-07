import { act, renderHook } from '@testing-library/react-native'

import { useFolderPicker } from '../use-folder-picker'
import { requestFolder } from '@/shared/utils/folder-picker'

const mockListDirectories = jest.fn()

jest.mock('@/shared/utils/repository-engine', () => ({
    repositoryEngine: {
        storageRoots: () => [{ name: 'Internal storage', path: '/storage/emulated/0' }],
        listDirectories: (...args) => mockListDirectories(...args),
        createDirectory: jest.fn()
    }
}))

describe('folder picker', () => {
    beforeEach(() => {
        jest.clearAllMocks()
    })

    test('lists the folders of the opened directory', async () => {
        mockListDirectories.mockResolvedValue(['Documents', 'Download'])
        const { result } = await renderHook(() => useFolderPicker())

        await act(async () => { requestFolder() })
        await act(async () => result.current.onOpen('/storage/emulated/0'))

        expect(result.current.folders).toEqual(['Documents', 'Download'])
    })

    test('shows an empty list when listing the directory fails', async () => {
        mockListDirectories.mockRejectedValue(new Error('no access'))
        const { result } = await renderHook(() => useFolderPicker())

        await act(async () => { requestFolder() })
        await act(async () => result.current.onOpen('/storage/emulated/0'))

        expect(result.current.folders).toEqual([])
    })

    test('resolves the request with the selected directory', async () => {
        mockListDirectories.mockResolvedValue([])
        const { result } = await renderHook(() => useFolderPicker())
        let picked

        await act(async () => { picked = requestFolder() })
        await act(async () => result.current.onOpen('/storage/emulated/0'))
        await act(async () => result.current.onSelect())

        await expect(picked).resolves.toBe('/storage/emulated/0')
    })
})
