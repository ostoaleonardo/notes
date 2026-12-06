import { ROOT_FOLDER_PATH } from '@/shared/utils/folder-paths'
import { joinPath } from '@/shared/utils/note-path'

import {
    ATTACHMENT_LOCATIONS,
    DEFAULT_ATTACHMENT_FOLDER,
    INVALID_FOLDER_NAME_PATTERN
} from '@/shared/constants/attachments'
import { ATTACHMENT_PATHS } from '@/shared/constants/repository-settings'
import { EMBED_MEDIA_PATTERN } from '@/shared/constants/embeds'
import { FILE_KIND_BY_EXTENSION, FILE_MIME_TYPES } from '@/shared/constants/file-types'

export const sanitizeFolderName = (name) => {
    const clean = (name || '').replace(INVALID_FOLDER_NAME_PATTERN, '').trim()
    return clean && clean !== '.' && clean !== '..' ? clean : DEFAULT_ATTACHMENT_FOLDER
}

export const decodeAttachmentPath = (path) => {
    if (path === ATTACHMENT_PATHS.ROOT) {
        return { location: ATTACHMENT_LOCATIONS.REPOSITORY, folderName: DEFAULT_ATTACHMENT_FOLDER }
    }

    if (path === ATTACHMENT_PATHS.SAME_FOLDER) {
        return { location: ATTACHMENT_LOCATIONS.SAME_FOLDER, folderName: DEFAULT_ATTACHMENT_FOLDER }
    }

    if (path.startsWith(ATTACHMENT_PATHS.SAME_FOLDER)) {
        return {
            location: ATTACHMENT_LOCATIONS.SUBFOLDER,
            folderName: sanitizeFolderName(path.slice(ATTACHMENT_PATHS.SAME_FOLDER.length))
        }
    }

    return { location: ATTACHMENT_LOCATIONS.FOLDER, folderName: sanitizeFolderName(path) }
}

export const encodeAttachmentPath = ({ location, folderName }) => {
    const name = sanitizeFolderName(folderName)

    switch (location) {
        case ATTACHMENT_LOCATIONS.REPOSITORY:
            return ATTACHMENT_PATHS.ROOT
        case ATTACHMENT_LOCATIONS.SAME_FOLDER:
            return ATTACHMENT_PATHS.SAME_FOLDER
        case ATTACHMENT_LOCATIONS.SUBFOLDER:
            return ATTACHMENT_PATHS.SAME_FOLDER + name
        default:
            return name
    }
}

export const resolveAttachmentTarget = ({ location, folderName }, noteFolderPath) => {
    switch (location) {
        case ATTACHMENT_LOCATIONS.REPOSITORY:
            return ROOT_FOLDER_PATH
        case ATTACHMENT_LOCATIONS.SAME_FOLDER:
            return noteFolderPath
        case ATTACHMENT_LOCATIONS.SUBFOLDER:
            return joinPath(noteFolderPath, folderName)
        default:
            return joinPath(ROOT_FOLDER_PATH, folderName)
    }
}

export const buildMediaUris = (entries) => {
    const found = new Map()

    entries.forEach(({ filename, uri }) => {
        if (EMBED_MEDIA_PATTERN.test(filename) && !found.has(filename)) found.set(filename, uri)
    })

    return found
}

const getFileExtension = (filename) => (
    filename.slice(filename.lastIndexOf('.') + 1).toLowerCase()
)

export const getFileMimeType = (filename) => FILE_MIME_TYPES[getFileExtension(filename)]

export const getFileKind = (filename) => (
    filename.includes('.') ? FILE_KIND_BY_EXTENSION[getFileExtension(filename)] ?? null : null
)

export const filterFileEntries = (entries) => entries.filter(({ filename }) => getFileKind(filename))

export const buildFileRows = (files) => (
    files
        .map(({ filename, uri, folder }) => ({
            id: 'file:' + uri,
            uri,
            folder,
            filename,
            name: filename.slice(0, filename.lastIndexOf('.')),
            extension: getFileExtension(filename).toUpperCase(),
            kind: getFileKind(filename),
            mimeType: getFileMimeType(filename)
        }))
        .sort((a, b) => a.name.localeCompare(b.name) || a.folder.localeCompare(b.folder))
)

export const findFileByTarget = (rows, target) => {
    const wanted = '/' + target.trim().toLowerCase()

    return rows.find(({ folder, filename }) => (
        ('/' + (folder ? folder + '/' : '') + filename).toLowerCase().endsWith(wanted)
    ))
}
