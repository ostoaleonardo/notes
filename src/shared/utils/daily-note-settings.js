import { folderPathOf } from '@/shared/utils/folder-ids'

import { DEFAULT_DAILY_NOTE_SETTINGS } from '@/shared/constants/daily-note-settings'

const isPlainObject = (value) => (
    value !== null && typeof value === 'object' && !Array.isArray(value)
)

const stringOr = (value, fallback) => (typeof value === 'string' ? value : fallback)

export const parseDailyNoteSettings = (data) => {
    const { folder, format, template, ...rest } = isPlainObject(data) ? data : {}

    return {
        folderPath: stringOr(folder, DEFAULT_DAILY_NOTE_SETTINGS.folderPath),
        format: stringOr(format, DEFAULT_DAILY_NOTE_SETTINGS.format),
        template: stringOr(template, DEFAULT_DAILY_NOTE_SETTINGS.template),
        rest
    }
}

export const serializeDailyNoteSettings = ({ rest, folderPath, format, template }) => ({
    ...rest,
    folder: folderPath,
    format,
    template
})

export const isSameDailyNoteSettings = (first, second) => (
    first.folderPath === second.folderPath
    && first.format === second.format
    && first.template === second.template
)

export const dailyNoteFolderPath = (folderId, activeFolderId) => (
    folderId && folderId !== activeFolderId ? folderPathOf(folderId) : ''
)
