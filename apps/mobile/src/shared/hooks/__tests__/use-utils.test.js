import { act, renderHook } from '@testing-library/react-native'

import { useUtils } from '../use-utils'
import { PinnedContext } from '@/shared/context/pinned-context'
import { DrawerStateContext } from '@/shared/context/drawer-state-context'
import { UtilsProvider } from '@/shared/context/utils-context'

const mockDrawer = {
    collapsedFolders: new Set(),
    setCollapsedFolders: jest.fn()
}

const mockPinned = { pinned: new Set(), updatePinned: jest.fn() }

const wrapper = ({ children }) => (
    <PinnedContext.Provider value={mockPinned}>
        <DrawerStateContext.Provider value={mockDrawer}>
            <UtilsProvider>{children}</UtilsProvider>
        </DrawerStateContext.Provider>
    </PinnedContext.Provider>
)

const setup = () => renderHook(() => useUtils(), { wrapper })

describe('utils hook', () => {
    beforeEach(() => {
        jest.clearAllMocks()
        mockDrawer.collapsedFolders = new Set()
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

    test('collapses a folder that is expanded', async () => {
        const { result } = await setup()

        await act(async () => result.current.toggleFolder('f'))

        expect(mockDrawer.setCollapsedFolders).toHaveBeenCalledWith(new Set(['f']))
    })

    test('expands a folder that is collapsed', async () => {
        mockDrawer.collapsedFolders = new Set(['f', 'g'])
        const { result } = await setup()

        await act(async () => result.current.toggleFolder('f'))

        expect(mockDrawer.setCollapsedFolders).toHaveBeenCalledWith(new Set(['g']))
    })

    test('collapses every given folder', async () => {
        const { result } = await setup()

        await act(async () => result.current.collapseAll(['a', 'b']))

        expect(mockDrawer.setCollapsedFolders).toHaveBeenCalledWith(new Set(['a', 'b']))
    })

    test('expands every folder', async () => {
        mockDrawer.collapsedFolders = new Set(['a'])
        const { result } = await setup()

        await act(async () => result.current.expandAll())

        expect(mockDrawer.setCollapsedFolders).toHaveBeenCalledWith(new Set())
    })

    test('collapses and expands only the given folders', async () => {
        mockDrawer.collapsedFolders = new Set(['a', 'b'])
        const { result } = await setup()

        await act(async () => result.current.setFoldersCollapsed(['b', 'c'], false))
        expect(mockDrawer.setCollapsedFolders).toHaveBeenLastCalledWith(new Set(['a']))

        await act(async () => result.current.setFoldersCollapsed(['c'], true))
        expect(mockDrawer.setCollapsedFolders).toHaveBeenLastCalledWith(
            new Set(['a', 'b', 'c'])
        )
    })

    test('keeps the same returned object while nothing changes', async () => {
        const { result, rerender } = await setup()
        const first = result.current

        await rerender()

        expect(result.current).toBe(first)
    })
})
