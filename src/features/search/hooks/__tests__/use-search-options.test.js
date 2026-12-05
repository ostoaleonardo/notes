import { act, renderHook, waitFor } from '@testing-library/react-native'

import { useSearchOptions } from '../use-search-options'

import { NOTE_SORTS } from '@/shared/constants/note-sort'
import { STORAGE_KEYS } from '@/shared/constants/storage-keys'

const mockStored = new Map()
const mockStorage = {
    getItem: async (key) => mockStored.get(key) ?? null,
    setItem: jest.fn()
}

jest.mock('@/shared/hooks/use-storage', () => ({
    useStorage: () => mockStorage
}))

describe('search options', () => {
    beforeEach(() => {
        jest.clearAllMocks()
        mockStored.clear()
    })

    test('restores the stored sort and toggles', async () => {
        mockStored.set(STORAGE_KEYS.SEARCH_SORT, NOTE_SORTS.MODIFIED_DESC)
        mockStored.set(STORAGE_KEYS.SEARCH_MATCH_CASE, 'true')

        const { result } = await renderHook(() => useSearchOptions())

        await waitFor(() => expect(result.current.sort).toBe(NOTE_SORTS.MODIFIED_DESC))
        expect(result.current.matchCase).toBe(true)
        expect(result.current.moreContext).toBe(false)
    })

    test('ignores a stored sort that no longer exists', async () => {
        mockStored.set(STORAGE_KEYS.SEARCH_SORT, 'removed-sort')

        const { result } = await renderHook(() => useSearchOptions())
        const initial = result.current.sort

        await waitFor(() => expect(mockStored.has(STORAGE_KEYS.SEARCH_SORT)).toBe(true))
        expect(result.current.sort).toBe(initial)
    })

    test('stores a new sort', async () => {
        const { result } = await renderHook(() => useSearchOptions())

        await act(async () => result.current.onChangeSort(NOTE_SORTS.NAME_DESC))

        expect(result.current.sort).toBe(NOTE_SORTS.NAME_DESC)
        expect(mockStorage.setItem).toHaveBeenCalledWith(STORAGE_KEYS.SEARCH_SORT, NOTE_SORTS.NAME_DESC)
    })

    test('toggles match case and more context and stores them', async () => {
        const { result } = await renderHook(() => useSearchOptions())

        await act(async () => result.current.onToggleMatchCase())
        await act(async () => result.current.onToggleMoreContext())

        expect(result.current.matchCase).toBe(true)
        expect(result.current.moreContext).toBe(true)
        expect(mockStorage.setItem).toHaveBeenCalledWith(STORAGE_KEYS.SEARCH_MATCH_CASE, 'true')
        expect(mockStorage.setItem).toHaveBeenCalledWith(STORAGE_KEYS.SEARCH_MORE_CONTEXT, 'true')
    })

    test('sets match case to a given value and stores it', async () => {
        const { result } = await renderHook(() => useSearchOptions())

        await act(async () => result.current.onSetMatchCase(true))

        expect(result.current.matchCase).toBe(true)
        expect(mockStorage.setItem).toHaveBeenCalledWith(STORAGE_KEYS.SEARCH_MATCH_CASE, 'true')
    })
})
