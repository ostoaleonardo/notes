import { useContext } from 'react'
import { act, renderHook, waitFor } from '@testing-library/react-native'

import { ThemeContext, ThemeProvider } from '../theme-context'
import { ACCENT_COLORS } from '@notes/shared/constants/themes'
import { FREE_ACCENT, THEME_MODES } from '@/shared/constants/theme-options'
import { SETTING_KEYS } from '@/shared/constants/setting-keys'

let mockSettings = {}
let mockPro = true
let mockColorScheme = 'light'

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
    __esModule: true,
    default: () => mockColorScheme
}))
jest.mock('expo-status-bar', () => ({
    StatusBar: () => null
}))
jest.mock('@expo/ui', () => ({
    Host: ({ children }) => children
}))
jest.mock('@/shared/hooks/use-setting', () => {
    const { useState } = require('react')
    const { SETTINGS } = require('@/shared/constants/settings-schema')

    return {
        useSetting: (key) => useState(mockSettings[key] ?? SETTINGS[key].defaultValue)
    }
})
jest.mock('@/shared/hooks/use-pro', () => ({
    usePro: () => ({ pro: mockPro })
}))

const setup = (settings = {}) => {
    mockSettings = {
        [SETTING_KEYS.THEME]: THEME_MODES.DARK,
        [SETTING_KEYS.ACCENT]: FREE_ACCENT,
        ...settings
    }

    return renderHook(() => useContext(ThemeContext), { wrapper: ThemeProvider })
}

describe('theme context', () => {
    beforeEach(() => {
        jest.clearAllMocks()
        mockPro = true
        mockColorScheme = 'light'
    })

    test('applies the chosen mode, name and accent', async () => {
        const { result } = await setup()

        await waitFor(() => expect(result.current.mode).toBe(THEME_MODES.DARK))
        expect(result.current.name).toBe(THEME_MODES.DARK)
        expect(result.current.accent).toBe(FREE_ACCENT)
    })

    test('follows the system color scheme in system mode', async () => {
        mockColorScheme = 'dark'

        const { result } = await setup({ [SETTING_KEYS.THEME]: THEME_MODES.SYSTEM })

        await waitFor(() => expect(result.current.name).toBe(THEME_MODES.DARK))
    })

    test('switches the theme when the mode changes', async () => {
        const { result } = await setup()
        await waitFor(() => expect(result.current.mode).toBe(THEME_MODES.DARK))

        await act(async () => result.current.setMode(THEME_MODES.LIGHT))

        expect(result.current.name).toBe(THEME_MODES.LIGHT)
    })

    test('tints the tertiary colors with the selected accent', async () => {
        const { result } = await setup({ [SETTING_KEYS.ACCENT]: 'red' })

        await waitFor(() => {
            expect(result.current.theme.colors.tertiary).toBe(ACCENT_COLORS.red.background)
        })
        expect(result.current.theme.colors.onTertiary).toBe(ACCENT_COLORS.red.onBackground)
    })

    test('reverts a paid accent when pro is revoked', async () => {
        const { result, rerender } = await setup({ [SETTING_KEYS.ACCENT]: 'red' })
        await waitFor(() => expect(result.current.accent).toBe('red'))

        mockPro = false
        await rerender({})

        await waitFor(() => expect(result.current.accent).toBe(FREE_ACCENT))
    })

    test('keeps the accent when pro was never active', async () => {
        mockPro = false
        const { result } = await setup({ [SETTING_KEYS.ACCENT]: 'red' })

        await waitFor(() => expect(result.current.mode).toBe(THEME_MODES.DARK))
        expect(result.current.accent).toBe('red')
    })
})
