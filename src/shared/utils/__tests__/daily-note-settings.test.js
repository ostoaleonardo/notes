import {
    dailyNoteFolderPath,
    isSameDailyNoteSettings,
    parseDailyNoteSettings,
    serializeDailyNoteSettings
} from '../daily-note-settings'

import { DEFAULT_DAILY_NOTE_SETTINGS } from '@/shared/constants/daily-note-settings'

describe('parse daily note settings', () => {
    test('uses the defaults for invalid data', () => {
        expect(parseDailyNoteSettings(null)).toEqual({ ...DEFAULT_DAILY_NOTE_SETTINGS, rest: {} })
        expect(parseDailyNoteSettings([])).toEqual({ ...DEFAULT_DAILY_NOTE_SETTINGS, rest: {} })
    })

    test('reads valid values and ignores the ones with a wrong type', () => {
        expect(parseDailyNoteSettings({ folder: 'Journal', format: 4, template: 3 })).toMatchObject({
            folderPath: 'Journal',
            format: DEFAULT_DAILY_NOTE_SETTINGS.format,
            template: DEFAULT_DAILY_NOTE_SETTINGS.template
        })
    })

    test('preserves unknown fields when serializing', () => {
        const settings = parseDailyNoteSettings({
            folder: 'Journal',
            format: 'DD-MM-YYYY',
            template: 'daily.md',
            mood: 'calm'
        })

        expect(serializeDailyNoteSettings(settings)).toEqual({
            folder: 'Journal',
            format: 'DD-MM-YYYY',
            template: 'daily.md',
            mood: 'calm'
        })
    })
})

describe('compare daily note settings', () => {
    test('is true only when folder and template match', () => {
        const base = { folderPath: 'Journal', format: 'YYYY-MM-DD', template: 'daily.md' }

        expect(isSameDailyNoteSettings(base, { ...base })).toBe(true)
        expect(isSameDailyNoteSettings(base, { ...base, template: '' })).toBe(false)
        expect(isSameDailyNoteSettings(base, { ...base, format: 'DD-MM-YYYY' })).toBe(false)
    })
})

describe('daily note folder path', () => {
    const pathById = new Map([['root', ''], ['journal', 'Journal']])

    test('maps a folder id to its path', () => {
        expect(dailyNoteFolderPath('journal', 'root', pathById)).toBe('Journal')
    })

    test('is empty for the repository root or no selection', () => {
        expect(dailyNoteFolderPath('root', 'root', pathById)).toBe('')
        expect(dailyNoteFolderPath('', 'root', pathById)).toBe('')
    })
})
