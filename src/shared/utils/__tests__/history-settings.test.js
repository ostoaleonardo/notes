import { historySettingsFrom } from '../history-settings'

import { MS_PER_DAY, MS_PER_MINUTE } from '@/shared/constants/history-settings'
import { SETTING_KEYS } from '@/shared/constants/setting-keys'

describe('history settings from values', () => {
    test('falls back to the defaults when nothing is chosen', () => {
        expect(historySettingsFrom({})).toEqual({
            intervalMs: 5 * MS_PER_MINUTE,
            maxAgeMs: 0,
            maxVersions: 200
        })
    })

    test('converts the chosen values to milliseconds and counts', () => {
        const settings = historySettingsFrom({
            [SETTING_KEYS.HISTORY_INTERVAL]: '15',
            [SETTING_KEYS.HISTORY_RETENTION]: '30',
            [SETTING_KEYS.HISTORY_MAX_VERSIONS]: '50'
        })

        expect(settings).toEqual({
            intervalMs: 15 * MS_PER_MINUTE,
            maxAgeMs: 30 * MS_PER_DAY,
            maxVersions: 50
        })
    })

    test('ignores values outside the allowed choices', () => {
        const settings = historySettingsFrom({
            [SETTING_KEYS.HISTORY_INTERVAL]: '0',
            [SETTING_KEYS.HISTORY_RETENTION]: '-1',
            [SETTING_KEYS.HISTORY_MAX_VERSIONS]: 'many'
        })

        expect(settings).toEqual({
            intervalMs: 5 * MS_PER_MINUTE,
            maxAgeMs: 0,
            maxVersions: 200
        })
    })
})
