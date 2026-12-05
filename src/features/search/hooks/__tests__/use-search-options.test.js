import { act, renderHook } from '@testing-library/react-native'

import { useSearchOptions } from '../use-search-options'

import { NOTE_SORTS } from '@/shared/constants/note-sort'
import { SETTING_KEYS } from '@/shared/constants/setting-keys'

let mockValues = {}
const mockSetSetting = jest.fn()

jest.mock('@/shared/hooks/use-settings', () => ({
    useSettings: () => ({ values: mockValues, setSetting: mockSetSetting })
}))

beforeEach(() => {
    jest.clearAllMocks()
    mockValues = {
        [SETTING_KEYS.SEARCH_SORT]: NOTE_SORTS.NAME_ASC,
        [SETTING_KEYS.SEARCH_MATCH_CASE]: false,
        [SETTING_KEYS.SEARCH_MORE_CONTEXT]: false
    }
})

describe('search options', () => {
    test('reads the chosen sort and toggles', async () => {
        mockValues = {
            [SETTING_KEYS.SEARCH_SORT]: NOTE_SORTS.MODIFIED_DESC,
            [SETTING_KEYS.SEARCH_MATCH_CASE]: true,
            [SETTING_KEYS.SEARCH_MORE_CONTEXT]: false
        }

        const { result } = await renderHook(() => useSearchOptions())

        expect(result.current.sort).toBe(NOTE_SORTS.MODIFIED_DESC)
        expect(result.current.matchCase).toBe(true)
        expect(result.current.moreContext).toBe(false)
    })

    test('stores a new sort', async () => {
        const { result } = await renderHook(() => useSearchOptions())

        await act(async () => result.current.onChangeSort(NOTE_SORTS.NAME_DESC))

        expect(mockSetSetting).toHaveBeenCalledWith(SETTING_KEYS.SEARCH_SORT, NOTE_SORTS.NAME_DESC)
    })

    test('toggles match case and more context', async () => {
        const { result } = await renderHook(() => useSearchOptions())

        await act(async () => result.current.onToggleMatchCase())
        await act(async () => result.current.onToggleMoreContext())

        expect(mockSetSetting).toHaveBeenCalledWith(SETTING_KEYS.SEARCH_MATCH_CASE, true)
        expect(mockSetSetting).toHaveBeenCalledWith(SETTING_KEYS.SEARCH_MORE_CONTEXT, true)
    })

    test('turns match case off when it is on', async () => {
        mockValues = { ...mockValues, [SETTING_KEYS.SEARCH_MATCH_CASE]: true }
        const { result } = await renderHook(() => useSearchOptions())

        await act(async () => result.current.onToggleMatchCase())

        expect(mockSetSetting).toHaveBeenCalledWith(SETTING_KEYS.SEARCH_MATCH_CASE, false)
    })

    test('sets match case to a given value', async () => {
        const { result } = await renderHook(() => useSearchOptions())

        await act(async () => result.current.onSetMatchCase(true))

        expect(mockSetSetting).toHaveBeenCalledWith(SETTING_KEYS.SEARCH_MATCH_CASE, true)
    })
})
