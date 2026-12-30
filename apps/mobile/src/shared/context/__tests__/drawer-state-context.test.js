import { useContext } from 'react'
import { act, renderHook, waitFor } from '@testing-library/react-native'

import { DrawerStateContext, DrawerStateProvider } from '../drawer-state-context'

import { DRAWER_VIEWS } from '@/shared/constants/drawer-views'
import { DEFAULT_NOTE_SORT, NOTE_SORTS } from '@/shared/constants/note-sort'

const mockFileStorage = {
    readState: jest.fn(),
    writeState: jest.fn(),
    updateState: (...args) => require('../../../../jest/fake-update-state').updateState(mockFileStorage, ...args)
}

const mockFolders = { activeRepository: null }

jest.mock('@/shared/hooks/use-file-storage', () => ({
    useFileStorage: () => mockFileStorage
}))

jest.mock('@/shared/hooks/use-folders', () => ({
    useFolders: () => mockFolders
}))

jest.mock('@notes/shared/utils/log-error', () => ({
    logError: jest.fn()
}))


const setup = async (stored = {}) => {
    mockFileStorage.readState.mockResolvedValue(stored)
    const hook = await renderHook(() => useContext(DrawerStateContext), {
        wrapper: DrawerStateProvider
    })
    await waitFor(() => expect(mockFileStorage.readState).toHaveBeenCalled())
    return hook
}

const lastWrite = () => mockFileStorage.writeState.mock.calls.at(-1)[2]

describe('drawer state of the active repository', () => {
    beforeEach(() => {
        jest.clearAllMocks()
        mockFolders.activeRepository = { id: 'root' }
        mockFileStorage.writeState.mockResolvedValue()
    })

    test('starts with the default sort and view', async () => {
        const { result } = await setup()

        expect(result.current.sort).toBe(DEFAULT_NOTE_SORT)
        expect(result.current.view).toBe(DRAWER_VIEWS.NOTES)
        expect(result.current.collapsedFolders.size).toBe(0)
    })

    test('loads sort, view and collapsed folders from drawer.json', async () => {
        const { result } = await setup({
            sort: NOTE_SORTS.CREATED_DESC,
            view: DRAWER_VIEWS.TEMPLATES,
            collapsed: ['templates/a']
        })

        await waitFor(() => expect(result.current.view).toBe(DRAWER_VIEWS.TEMPLATES))
        expect(result.current.sort).toBe(NOTE_SORTS.CREATED_DESC)
        expect(result.current.collapsedFolders).toEqual(new Set(['template-folder:a']))
        expect(mockFileStorage.readState).toHaveBeenCalledWith('root', 'drawer.json', null)
    })

    test('does not read when there is no active repository', async () => {
        mockFolders.activeRepository = null

        await renderHook(() => useContext(DrawerStateContext), {
            wrapper: DrawerStateProvider
        })

        expect(mockFileStorage.readState).not.toHaveBeenCalled()
    })

    test('writes the new sort', async () => {
        const { result } = await setup()

        await act(async () => result.current.setSort(NOTE_SORTS.MODIFIED_ASC))

        expect(result.current.sort).toBe(NOTE_SORTS.MODIFIED_ASC)
        expect(lastWrite()).toMatchObject({ sort: NOTE_SORTS.MODIFIED_ASC })
    })

    test('writes the new tag sort', async () => {
        const { result } = await setup()

        await act(async () => result.current.setTagSort('count-desc'))

        expect(result.current.tagSort).toBe('count-desc')
        expect(lastWrite()).toMatchObject({ tagSort: 'count-desc' })
    })

    test('writes the new view', async () => {
        const { result } = await setup()

        await act(async () => result.current.setView(DRAWER_VIEWS.FILES))

        expect(result.current.view).toBe(DRAWER_VIEWS.FILES)
        expect(lastWrite()).toMatchObject({ view: DRAWER_VIEWS.FILES })
    })

    test('writes collapsed folders as repository paths', async () => {
        const { result } = await setup()

        await act(async () => result.current.setCollapsedFolders(new Set(['template-folder:a'])))

        expect(lastWrite().collapsed).toEqual(['templates/a'])
    })

    test('does not write when nothing changes', async () => {
        const { result } = await setup({ sort: NOTE_SORTS.NAME_ASC })

        await act(async () => result.current.setSort(NOTE_SORTS.NAME_ASC))

        expect(mockFileStorage.writeState).not.toHaveBeenCalled()
    })

    test('keeps unknown fields of the file when writing', async () => {
        const { result } = await setup({ extra: 1 })

        await act(async () => result.current.setView(DRAWER_VIEWS.TAGS))

        expect(lastWrite()).toMatchObject({ extra: 1, view: DRAWER_VIEWS.TAGS })
    })
})
