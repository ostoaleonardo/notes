import { repositoryEngine } from '@/shared/utils/repository-engine'

import { NOTE_FILE_EXTENSION } from '@/shared/constants/file-storage'
import { NOTE_FILE_EXTENSION_REGEX } from '@/shared/constants/note-filename'

export const stripNoteExtension = (filename) => filename.replace(NOTE_FILE_EXTENSION_REGEX, '')

export const sanitizeFilename = (title, extension = NOTE_FILE_EXTENSION) => (
    repositoryEngine.sanitizeFilename(title || '', extension)
)

export const hasLinkBreakingChars = (title) => repositoryEngine.hasLinkBreakingChars(title || '')

export const getUniqueTitle = (existingTitles, base) => (
    repositoryEngine.uniqueFilename(existingTitles, base, '', null)
)

export const getUniqueFilename = (
    existingNames,
    title,
    currentFilename,
    extension = NOTE_FILE_EXTENSION
) => repositoryEngine.uniqueFilename(
    existingNames,
    sanitizeFilename(title, extension),
    extension,
    currentFilename
)

export const isTitleTaken = (existingNames, title, currentFilename) => (
    repositoryEngine.titleTaken(existingNames, title || '', currentFilename ?? null)
)
