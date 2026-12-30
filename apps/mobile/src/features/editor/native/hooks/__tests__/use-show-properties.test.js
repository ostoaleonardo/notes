import { act, renderHook } from '@testing-library/react-native'

import { useShowProperties } from '../use-show-properties'
import { SETTING_KEYS } from '@/shared/constants/setting-keys'

let mockStored = true
const mockSetStored = jest.fn()

const mockUseSetting = jest.fn(() => [mockStored, mockSetStored])

jest.mock('@/shared/hooks/use-setting', () => ({
    useSetting: (key) => mockUseSetting(key)
}))

beforeEach(() => {
    jest.clearAllMocks()
    mockStored = true
})

describe('show note properties', () => {
    test('reads the show properties setting', async () => {
        await renderHook(() => useShowProperties())

        expect(mockUseSetting).toHaveBeenCalledWith(SETTING_KEYS.SHOW_NOTE_PROPERTIES)
    })

    test('shows the properties when the setting is on', async () => {
        const { result } = await renderHook(() => useShowProperties())

        expect(result.current.propertiesVisible).toBe(true)
    })

    test('hides the properties when the setting is off', async () => {
        mockStored = false

        const { result } = await renderHook(() => useShowProperties())

        expect(result.current.propertiesVisible).toBe(false)
    })

    test('stores false when toggled while visible', async () => {
        const { result } = await renderHook(() => useShowProperties())

        await act(async () => result.current.onToggleProperties())

        expect(mockSetStored).toHaveBeenCalledWith(false)
    })

    test('stores true when toggled while hidden', async () => {
        mockStored = false
        const { result } = await renderHook(() => useShowProperties())

        await act(async () => result.current.onToggleProperties())

        expect(mockSetStored).toHaveBeenCalledWith(true)
    })
})
