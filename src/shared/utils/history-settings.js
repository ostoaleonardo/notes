import {
    DEFAULT_HISTORY_INTERVAL,
    DEFAULT_HISTORY_MAX_VERSIONS,
    DEFAULT_HISTORY_RETENTION,
    HISTORY_INTERVAL_MINUTES,
    HISTORY_MAX_VERSIONS,
    HISTORY_RETENTION_DAYS,
    MS_PER_DAY,
    MS_PER_MINUTE
} from '@/shared/constants/history-settings'
import { SETTING_KEYS } from '@/shared/constants/setting-keys'

const pick = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback)

const buildHistorySettings = ({ interval, retention, maxVersions }) => ({
    intervalMs: Number(pick(interval, HISTORY_INTERVAL_MINUTES, DEFAULT_HISTORY_INTERVAL)) * MS_PER_MINUTE,
    maxAgeMs: Number(pick(retention, HISTORY_RETENTION_DAYS, DEFAULT_HISTORY_RETENTION)) * MS_PER_DAY,
    maxVersions: Number(pick(maxVersions, HISTORY_MAX_VERSIONS, DEFAULT_HISTORY_MAX_VERSIONS))
})

export const DEFAULT_HISTORY_SETTINGS = buildHistorySettings({})

export const historySettingsFrom = (values) => buildHistorySettings({
    interval: values[SETTING_KEYS.HISTORY_INTERVAL],
    retention: values[SETTING_KEYS.HISTORY_RETENTION],
    maxVersions: values[SETTING_KEYS.HISTORY_MAX_VERSIONS]
})
