import { Directory, File } from 'expo-file-system'

import { repositoryEngine } from '@/shared/utils/repository-engine'
import { invalidateMediaIndex } from '@/shared/utils/media-index'
import { joinPath } from '@/shared/utils/note-path'

import {
    NOTE_FILE_EXTENSION,
    PENDING_SCAN_KEY_SEPARATOR,
    RESERVED_FOLDER_NAMES
} from '@/shared/constants/file-storage'
import { MIME_TYPES } from '@/shared/constants/mime-types'

const isMarkdownFile = (entry) => (
    !entry.isDirectory &&
    entry.name.toLowerCase().endsWith(NOTE_FILE_EXTENSION)
)

const isNoteFolder = (entry) => (
    entry.isDirectory &&
    !entry.name.startsWith('.') &&
    !RESERVED_FOLDER_NAMES.includes(entry.name)
)

export const entryInfo = (rootUri, path) => repositoryEngine.entryInfo(rootUri, path)

export const folderExists = (rootUri, path) => !!entryInfo(rootUri, path)?.isDirectory

export const fileExists = (rootUri, folderPath, filename) => {
    const entry = entryInfo(rootUri, joinPath(folderPath, filename))

    return !!entry && !entry.isDirectory
}

export const createFolder = (rootUri, path) => {
    repositoryEngine.createFolder(rootUri, path)

    return entryInfo(rootUri, path)
}

export const ensureFolder = (rootUri, path) => entryInfo(rootUri, path) ?? createFolder(rootUri, path)

export const deleteFolder = (rootUri, path) => {
    repositoryEngine.deleteFolder(rootUri, path)
    invalidateMediaIndex()
}

const pendingScans = new Map()

const toEntries = ({ uris, names, directories, lastModified, sizes }) => names.map((name, index) => ({
    uri: uris[index],
    name,
    isDirectory: directories[index],
    lastModified: lastModified[index],
    size: sizes[index]
}))

const scanEntries = (rootUri, folderPath) => {
    const key = `${rootUri}${PENDING_SCAN_KEY_SEPARATOR}${folderPath}`

    if (!pendingScans.has(key)) {
        const scan = repositoryEngine.listFolder(rootUri, folderPath)
            .then(toEntries)
            .finally(() => pendingScans.delete(key))
        pendingScans.set(key, scan)
    }

    return pendingScans.get(key)
}

export const scanMarkdownFiles = async (rootUri, folderPath) => (
    (await scanEntries(rootUri, folderPath)).filter(isMarkdownFile)
)

export const scanSubdirectories = async (rootUri, folderPath) => (
    (await scanEntries(rootUri, folderPath)).filter(isNoteFolder)
)

export const readNotes = (rootUri, paths) => repositoryEngine.readNotes(rootUri, paths)

export const noteModified = (rootUri, folderPath, filename) => (
    repositoryEngine.noteModified(rootUri, folderPath, filename)
)

export const scanAttachments = async (rootUri) => {
    const { uris, names, folders } = await repositoryEngine.listAttachments(rootUri)

    return names.map((filename, index) => ({ filename, uri: uris[index], folder: folders[index] }))
}

export const copyImageFile = async (sourceUri, directoryUri, filename) => {
    const source = new File(sourceUri)
    const bytes = await source.bytes()
    const file = new Directory(directoryUri).createFile(filename, source.type || MIME_TYPES.JPEG)
    file.write(bytes)
    invalidateMediaIndex()
    return file
}
