import { ROOT_FOLDER_PATH, findFolder } from '@/shared/utils/folder-paths'

import { getDateNames } from '@/shared/utils/date-names'
import { repositoryEngine } from '@/shared/utils/repository-engine'
import { checkTitleFormat, formatDate } from '@/shared/utils/format-date'

import { DEFAULT_DAILY_NOTE_SETTINGS } from '@/shared/constants/daily-note-settings'
import { DEFAULT_LANGUAGE } from '@/shared/constants/languages'
import { joinPath } from '@/shared/utils/note-path'

import { DAILY_DIRECTIONS } from '@/shared/constants/daily-note'

export const getDailyNoteTitle = ({
    date = new Date(),
    format = DEFAULT_DAILY_NOTE_SETTINGS.format,
    language = DEFAULT_LANGUAGE
} = {}) => formatDate(
    checkTitleFormat(format) ? '' : format,
    { language, fallback: DEFAULT_DAILY_NOTE_SETTINGS.format, now: date }
)

export const splitDailyNotePath = (formatted) => {
    const parts = repositoryEngine.splitTitlePath(formatted)

    return { subfolders: parts.slice(0, -1), title: parts.at(-1) }
}

export const findDailyNote = (notes, folderPath, title) => (
    notes.find((note) => note.folderPath === folderPath && note.title === title)
)

const resolveDailyNoteFolder = ({ folderPath, folders }, folderExists) => {
    const root = findFolder(folders, ROOT_FOLDER_PATH)
    if (!root) return null

    const selected = findFolder(folders, folderPath)

    if (selected && folderExists(root.repositoryId, selected.path)) return selected

    return folderExists(root.repositoryId, ROOT_FOLDER_PATH) ? root : null
}

export const planDailyNote = (
    { title, subfolders = [], notes, folderPath, folders },
    folderExists
) => {
    const folder = resolveDailyNoteFolder({ folderPath, folders }, folderExists)
    if (!folder) return null

    const targetPath = subfolders.reduce(joinPath, folder.path)
    const existing = findDailyNote(notes, targetPath, title)

    return { folder, existing, targetPath }
}

export const findAdjacentDailyNote = (
    notes,
    current,
    direction,
    format = DEFAULT_DAILY_NOTE_SETTINGS.format,
    language = DEFAULT_LANGUAGE
) => {
    if (!current?.title) return null

    const siblings = notes.filter((note) => (
        note.folderPath === current.folderPath && typeof note.title === 'string'
    ))
    const title = repositoryEngine.adjacentDailyTitle(
        siblings.map((note) => note.title),
        current.title,
        format || '',
        direction === DAILY_DIRECTIONS.PREVIOUS,
        getDateNames(language)
    )

    return title ? siblings.find((note) => note.title === title) : null
}

export const pickRandomNote = (notes, excludedId, random = Math.random) => {
    const candidates = notes.filter((note) => note.path !== excludedId)
    if (candidates.length === 0) return null

    return candidates[Math.floor(random() * candidates.length)]
}
