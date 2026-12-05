import { findFile } from './entries'
import { writeNoteFile } from './notes'
import { logError } from '@/shared/utils/log-error'

import { CORRUPT_FILE_SUFFIX } from '@/shared/constants/file-storage'
import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { MIME_TYPES } from '@/shared/constants/mime-types'

export const readJson = async (directoryUri, filename, fallback) => {
    const file = findFile(directoryUri, filename)
    if (!file) return fallback

    const text = await file.text()

    try {
        return JSON.parse(text)
    } catch (error) {
        logError(LOG_MESSAGES.PARSING_JSON_FILE(filename), error)
        writeNoteFile(directoryUri, filename + CORRUPT_FILE_SUFFIX, text, MIME_TYPES.JSON)
        return fallback
    }
}

export const writeJson = (directoryUri, filename, data) => {
    writeNoteFile(directoryUri, filename, JSON.stringify(data), MIME_TYPES.JSON)
}
