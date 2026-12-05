import { act, renderHook } from '@testing-library/react-native'

import { useUtils } from '../use-utils'
import { PinnedContext } from '@/shared/context/pinned-context'
import { UtilsProvider } from '@/shared/context/utils-context'
import { STORAGE_KEYS } from '@/shared/constants/storage-keys'

const mockStorage = {
    getItem: jest.fn(),
    setItem: jest.fn()
}

jest.mock('../use-storage', () => ({
    useStorage: () => mockStorage
}))

const mockPinned = { pinned: new Set(), updatePinned: jest.fn() }

const wrapper = ({ children }) => (
    <PinnedContext.Provider value={mockPinned}>
        <UtilsProvider>{children}</UtilsProvider>
    </PinnedContext.Provider>
)

const setup = () => renderHook(() => useUtils(), { wrapper })

describe('utils hook', () => {
    beforeEach(() => {
        jest.clearAllMocks()
        mockStorage.getItem.mockResolvedValue(null)
        mockPinned.pinned = new Set()
    })

    test('pins a note that is not pinned yet', async () => {
        const { result } = await setup()

        await act(async () => result.current.onPinned('a'))

        expect(mockPinned.updatePinned).toHaveBeenCalledWith(new Set(['a']))
    })

    test('unpins a note that is already pinned', async () => {
        mockPinned.pinned = new Set(['a', 'b'])
        const { result } = await setup()

        await act(async () => result.current.onPinned('a'))

        expect(mockPinned.updatePinned).toHaveBeenCalledWith(new Set(['b']))
    })

    test('toggles a folder and persists the collapsed ids', async () => {
        const { result } = await setup()

        await act(async () => result.current.toggleFolder('f'))

        expect(result.current.collapsedFolders.has('f')).toBe(true)
        expect(mockStorage.setItem).toHaveBeenCalledWith(
            STORAGE_KEYS.COLLAPSED_FOLDERS,
            JSON.stringify(['f'])
        )
    })

    test('collapses every given folder and expands them all again', async () => {
        const { result } = await setup()

        await act(async () => result.current.collapseAll(['a', 'b']))
        expect([...result.current.collapsedFolders]).toEqual(['a', 'b'])

        await act(async () => result.current.expandAll())
        expect(result.current.collapsedFolders.size).toBe(0)
    })

    test('collapses and expands only the given folders', async () => {
        const { result } = await setup()

        await act(async () => result.current.collapseAll(['a']))
        await act(async () => result.current.setFoldersCollapsed(['b', 'c'], true))
        expect([...result.current.collapsedFolders]).toEqual(['a', 'b', 'c'])

        await act(async () => result.current.setFoldersCollapsed(['a', 'b'], false))
        expect([...result.current.collapsedFolders]).toEqual(['c'])
    })

    test('keeps the same returned object while nothing changes', async () => {
        const { result, rerender } = await setup()
        const first = result.current

        await rerender()

        expect(result.current).toBe(first)
    })
})
