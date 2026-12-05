import { SETTINGS_CODECS } from '../settings-files'

import { SETTING_KEYS } from '@/shared/constants/setting-keys'
import { STATE_FILES } from '@/shared/constants/repository-state'

const appearance = SETTINGS_CODECS[STATE_FILES.APPEARANCE]
const app = SETTINGS_CODECS[STATE_FILES.APP]

describe('parse settings file', () => {
    test('uses the defaults when the file is empty', () => {
        const { values, rest } = appearance.parse({})

        expect(values).toEqual({
            [SETTING_KEYS.THEME]: 'system',
            [SETTING_KEYS.ACCENT]: 'white',
            [SETTING_KEYS.HEADING_FONT]: 'ntype82'
        })
        expect(rest).toEqual({})
    })

    test('reads the stored values by their file field', () => {
        const { values } = appearance.parse({ theme: 'dark', accent: 'red', headingFont: 'geist' })

        expect(values).toEqual({
            [SETTING_KEYS.THEME]: 'dark',
            [SETTING_KEYS.ACCENT]: 'red',
            [SETTING_KEYS.HEADING_FONT]: 'geist'
        })
    })

    test('falls back to the default for a value that is not allowed', () => {
        const { values } = appearance.parse({ theme: 'neon', accent: 7 })

        expect(values[SETTING_KEYS.THEME]).toBe('system')
        expect(values[SETTING_KEYS.ACCENT]).toBe('white')
    })

    test('keeps the fields it does not know', () => {
        const { rest } = appearance.parse({ theme: 'dark', custom: { a: 1 } })

        expect(rest).toEqual({ custom: { a: 1 } })
    })

    test('treats a file that is not an object as empty', () => {
        expect(appearance.parse([1, 2]).values[SETTING_KEYS.THEME]).toBe('system')
        expect(appearance.parse(null).values[SETTING_KEYS.THEME]).toBe('system')
    })

    test('reads the startup behavior from the app file', () => {
        const { values } = app.parse({ startupBehavior: 'daily' })

        expect(values[SETTING_KEYS.STARTUP_BEHAVIOR]).toBe('daily')
    })
})

describe('parse boolean settings', () => {
    test('reads a native boolean', () => {
        const { values } = app.parse({ spellcheck: false, lineNumbers: true })

        expect(values[SETTING_KEYS.EDITOR_SPELLCHECK]).toBe(false)
        expect(values[SETTING_KEYS.EDITOR_LINE_NUMBERS]).toBe(true)
    })

    test('falls back to the default for a value that is not a boolean', () => {
        const { values } = app.parse({ spellcheck: 'off' })

        expect(values[SETTING_KEYS.EDITOR_SPELLCHECK]).toBe(true)
    })
})

describe('serialize settings file', () => {
    test('writes every setting under its file field next to the unknown fields', () => {
        const parsed = appearance.parse({ theme: 'dark', custom: true })

        expect(appearance.serialize(parsed)).toEqual({
            theme: 'dark',
            accent: 'white',
            headingFont: 'ntype82',
            custom: true
        })
    })
})

describe('compare settings file', () => {
    test('treats the same values as equal', () => {
        expect(appearance.isSame(appearance.parse({}), appearance.parse({}))).toBe(true)
    })

    test('treats a changed value as different', () => {
        const changed = appearance.parse({ theme: 'dark' })

        expect(appearance.isSame(appearance.parse({}), changed)).toBe(false)
    })

    test('ignores differences in unknown fields', () => {
        const first = appearance.parse({ custom: 1 })
        const second = appearance.parse({ custom: 2 })

        expect(appearance.isSame(first, second)).toBe(true)
    })
})
