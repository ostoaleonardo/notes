import { renderHook } from '@testing-library/react-native'

import { useEditorDisplay } from '../use-editor-display'
import { SETTING_KEYS } from '@/shared/constants/setting-keys'
import {
    EDITOR_FONT_SIZES,
    EDITOR_LINE_WIDTHS,
    EDITOR_TAB_SIZES,
    DEFAULT_EDITOR_FONT_SIZE,
    DEFAULT_EDITOR_LINE_WIDTH,
    DEFAULT_EDITOR_TAB_SIZE
} from '@/shared/constants/editor-display'

let mockValues = {}

jest.mock('@/shared/hooks/use-settings', () => ({
    useSettings: () => ({ values: mockValues })
}))

const DEFAULTS = {
    [SETTING_KEYS.EDITOR_FONT_SIZE]: DEFAULT_EDITOR_FONT_SIZE,
    [SETTING_KEYS.EDITOR_LINE_WIDTH]: DEFAULT_EDITOR_LINE_WIDTH,
    [SETTING_KEYS.EDITOR_TAB_SIZE]: DEFAULT_EDITOR_TAB_SIZE,
    [SETTING_KEYS.EDITOR_LINE_NUMBERS]: false,
    [SETTING_KEYS.EDITOR_SPELLCHECK]: true,
    [SETTING_KEYS.EDITOR_AUTOCORRECT]: true,
    [SETTING_KEYS.EDITOR_INLINE_TITLE]: true
}

beforeEach(() => {
    mockValues = DEFAULTS
})

describe('editor display options', () => {
    test('resolves the default values', async () => {
        const { result } = await renderHook(() => useEditorDisplay())

        expect(result.current.fontSize).toBe(EDITOR_FONT_SIZES[DEFAULT_EDITOR_FONT_SIZE])
        expect(result.current.maxWidth).toBe(EDITOR_LINE_WIDTHS[DEFAULT_EDITOR_LINE_WIDTH])
        expect(result.current.tabSize).toBe(EDITOR_TAB_SIZES[DEFAULT_EDITOR_TAB_SIZE])
        expect(result.current.lineNumbers).toBe(false)
        expect(result.current.spellcheck).toBe(true)
        expect(result.current.inlineTitle).toBe(true)
    })

    test('applies the chosen values', async () => {
        mockValues = {
            ...DEFAULTS,
            [SETTING_KEYS.EDITOR_FONT_SIZE]: 'large',
            [SETTING_KEYS.EDITOR_TAB_SIZE]: '8',
            [SETTING_KEYS.EDITOR_LINE_NUMBERS]: true,
            [SETTING_KEYS.EDITOR_SPELLCHECK]: false
        }

        const { result } = await renderHook(() => useEditorDisplay())

        expect(result.current.fontSize).toBe(EDITOR_FONT_SIZES.large)
        expect(result.current.tabSize).toBe(EDITOR_TAB_SIZES[8])
        expect(result.current.lineNumbers).toBe(true)
        expect(result.current.spellcheck).toBe(false)
    })

    test('keeps the same object while the settings do not change', async () => {
        const { result, rerender } = await renderHook(() => useEditorDisplay())
        const display = result.current

        await rerender({})

        expect(result.current).toBe(display)
    })
})
