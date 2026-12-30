import { act, renderHook } from '@testing-library/react-native'

import { HeadingFontProvider } from '../heading-font-provider'
import { useHeadingFont } from '@/shared/hooks/use-heading-font'
import { useHeadingFamily } from '@/ui/hooks/use-heading-family'
import { HEADING_FONT_KEYS } from '@/shared/constants/heading-fonts'
import { SETTING_KEYS } from '@/shared/constants/setting-keys'
import { FONTS } from '@notes/shared/constants/theme'

let mockSettings = {}

jest.mock('@/shared/hooks/use-setting', () => {
    const { useState } = require('react')
    const { SETTINGS } = require('@/shared/constants/settings-schema')

    return {
        useSetting: (key) => useState(mockSettings[key] ?? SETTINGS[key].defaultValue)
    }
})

const wrapper = ({ children }) => <HeadingFontProvider>{children}</HeadingFontProvider>

describe('heading font provider', () => {
    beforeEach(() => {
        mockSettings = {}
    })

    test('uses the default font when none is chosen', async () => {
        const { result } = await renderHook(() => useHeadingFont(), { wrapper })

        expect(result.current.fontFamily).toBe(FONTS.nType82Headline)
    })

    test('uses the chosen font', async () => {
        mockSettings = { [SETTING_KEYS.HEADING_FONT]: HEADING_FONT_KEYS.GEIST }

        const { result } = await renderHook(() => useHeadingFont(), { wrapper })

        expect(result.current.fontFamily).toBe(FONTS.geistRegular)
    })

    test('updates the font family when another font is selected', async () => {
        const { result } = await renderHook(() => useHeadingFont(), { wrapper })

        await act(async () => result.current.setFontKey(HEADING_FONT_KEYS.GEIST))

        expect(result.current.fontFamily).toBe(FONTS.geistRegular)
    })

    test('gives the ui components the family of the chosen font', async () => {
        mockSettings = { [SETTING_KEYS.HEADING_FONT]: HEADING_FONT_KEYS.GEIST }

        const { result } = await renderHook(() => useHeadingFamily(), { wrapper })

        expect(result.current).toBe(FONTS.geistRegular)
    })

    test('keeps the ui family in sync when another font is selected', async () => {
        const { result } = await renderHook(
            () => ({ font: useHeadingFont(), family: useHeadingFamily() }),
            { wrapper }
        )

        await act(async () => result.current.font.setFontKey(HEADING_FONT_KEYS.GEIST))

        expect(result.current.family).toBe(FONTS.geistRegular)
    })
})
