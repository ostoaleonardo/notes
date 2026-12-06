import { repositoryEngine } from '@/shared/utils/repository-engine'
import { invalidateMediaIndex } from '@/shared/utils/media-index'
import { joinPath } from '@/shared/utils/note-path'

import {
    NOTE_FILE_EXTENSION,
    PENDING_SCAN_KEY_SEPARATOR,
    RESERVED_FOLDER_NAMES
} from '@/shared/constants/file-storage'

const isMarkdownFile = (entry) => (
    !entry.isDirectory &&
    entry.name.toLowerCase().endsWith(NOTE_FILE_EXTENSION)
)

const isNoteFolder = (entry) => (
    entry.isDirectory &&
    !entry.name.startsWith('.') &&
    !RESERVED_FOLDER_NAMES.includes(entry.name)
)

export const entryInfo = (rootPath, path) => repositoryEngine.entryInfo(rootPath, path)

export const folderExists = (rootPath, path) => !!entryInfo(rootPath, path)?.isDirectory

export const fileExists = (rootPath, folderPath, filename) => {
    const entry = entryInfo(rootPath, joinPath(folderPath, filename))

    return !!entry && !entry.isDirectory
}

export const createFolder = (rootPath, path) => {
    repositoryEngine.createFolder(rootPath, path)

    return entryInfo(rootPath, path)
}

export const ensureFolder = (rootPath, path) => entryInfo(rootPath, path) ?? createFolder(rootPath, path)

export const deleteFolder = (rootPath, path) => {
    repositoryEngine.deleteFolder(rootPath, path)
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

const scanEntries = (rootPath, folderPath) => {
    const key = `${rootPath}${PENDING_SCAN_KEY_SEPARATOR}${folderPath}`

    if (!pendingScans.has(key)) {
        const scan = repositoryEngine.listFolder(rootPath, folderPath)
            .then(toEntries)
            .finally(() => pendingScans.delete(key))
        pendingScans.set(key, scan)
    }

    return pendingScans.get(key)
}

export const scanMarkdownFiles = async (rootPath, folderPath) => (
    (await scanEntries(rootPath, folderPath)).filter(isMarkdownFile)
)

export const scanSubdirectories = async (rootPath, folderPath) => (
    (await scanEntries(rootPath, folderPath)).filter(isNoteFolder)
)

export const readNotes = (rootPath, paths) => repositoryEngine.readNotes(rootPath, paths)

export const noteModified = (rootPath, folderPath, filename) => (
    repositoryEngine.noteModified(rootPath, folderPath, filename)
)

export const scanAttachments = async (rootPath) => {
    const { uris, names, folders } = await repositoryEngine.listAttachments(rootPath)

    return names.map((filename, index) => ({ filename, uri: uris[index], folder: folders[index] }))
}

export const copyImageFile = async (rootPath, folderPath, filename, sourceUri) => {
    const file = await repositoryEngine.copyFileIntoFolder(sourceUri, rootPath, folderPath, filename)
    invalidateMediaIndex()

    return file
}
