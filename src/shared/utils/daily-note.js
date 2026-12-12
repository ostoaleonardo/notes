import { ROOT_FOLDER_PATH, findFolder } from '@/shared/utils/folder-paths'

import { checkTitleFormat, formatDate } from '@/shared/utils/format-date'

import { DEFAULT_DAILY_NOTE_SETTINGS } from '@/shared/constants/daily-note-settings'
import { DEFAULT_LANGUAGE } from '@/shared/constants/languages'
import { DAILY_NOTE_TITLE_PATTERN, DAILY_DIRECTIONS } from '@/shared/constants/daily-note'

export const getDailyNoteTitle = ({
    date = new Date(),
    format = DEFAULT_DAILY_NOTE_SETTINGS.format,
    language = DEFAULT_LANGUAGE
} = {}) => formatDate(
    checkTitleFormat(format) ? '' : format,
    { language, fallback: DEFAULT_DAILY_NOTE_SETTINGS.format, now: date }
)

const resolveDailyNoteFolder = ({ folderPath, folders }, folderExists) => {
    const root = findFolder(folders, ROOT_FOLDER_PATH)
    if (!root) return null

    const selected = findFolder(folders, folderPath)

    if (selected && folderExists(root.repositoryId, selected.path)) return selected

    return folderExists(root.repositoryId, ROOT_FOLDER_PATH) ? root : null
}

export const planDailyNote = ({ title, notes, folderPath, folders }, folderExists) => {
    const folder = resolveDailyNoteFolder({ folderPath, folders }, folderExists)
    if (!folder) return null

    const existing = notes.find((note) => note.folderPath === folder.path && note.title === title)

    return { folder, existing }
}

export const isDailyNoteTitle = (title) => DAILY_NOTE_TITLE_PATTERN.test(title)

export const findAdjacentDailyNote = (notes, current, direction) => {
    if (!current || !isDailyNoteTitle(current.title)) return null

    const dailies = notes.filter((note) => (
        note.folderPath === current.folderPath && isDailyNoteTitle(note.title)
    ))

    const isPrevious = direction === DAILY_DIRECTIONS.PREVIOUS
    const candidates = dailies.filter((note) => (
        isPrevious ? note.title < current.title : note.title > current.title
    ))

    if (candidates.length === 0) return null

    return candidates.reduce((best, note) => {
        const isCloser = isPrevious ? note.title > best.title : note.title < best.title
        return isCloser ? note : best
    })
}

export const pickRandomNote = (notes, excludedId, random = Math.random) => {
    const candidates = notes.filter((note) => note.path !== excludedId)
    if (candidates.length === 0) return null

    return candidates[Math.floor(random() * candidates.length)]
}
