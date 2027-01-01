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

export const entryInfo = (repositoryId, path) => repositoryEngine.entryInfo(repositoryId, path)

export const folderExists = (repositoryId, path) => !!entryInfo(repositoryId, path)?.isDirectory

export const fileExists = (repositoryId, folderPath, filename) => {
    const entry = entryInfo(repositoryId, joinPath(folderPath, filename))

    return !!entry && !entry.isDirectory
}

export const createFolder = (repositoryId, path) => {
    repositoryEngine.createFolder(repositoryId, path)

    return entryInfo(repositoryId, path)
}

export const ensureFolder = (repositoryId, path) => entryInfo(repositoryId, path) ?? createFolder(repositoryId, path)

export const deleteFolder = (repositoryId, path) => {
    repositoryEngine.deleteFolder(repositoryId, path)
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

const scanEntries = (repositoryId, folderPath) => {
    const key = `${repositoryId}${PENDING_SCAN_KEY_SEPARATOR}${folderPath}`

    if (!pendingScans.has(key)) {
        const scan = repositoryEngine.listFolder(repositoryId, folderPath)
            .then(toEntries)
            .finally(() => pendingScans.delete(key))
        pendingScans.set(key, scan)
    }

    return pendingScans.get(key)
}

export const scanMarkdownFiles = async (repositoryId, folderPath) => (
    (await scanEntries(repositoryId, folderPath)).filter(isMarkdownFile)
)

export const scanSubdirectories = async (repositoryId, folderPath) => (
    (await scanEntries(repositoryId, folderPath)).filter(isNoteFolder)
)

export const scanFolderTree = async (repositoryId) => (
    await repositoryEngine.folderTree(repositoryId, RESERVED_FOLDER_NAMES)
).map((path) => ({ path }))

export const readNotes = (repositoryId, paths) => repositoryEngine.readNotes(repositoryId, paths)

export const scanNoteBlocks = (repositoryId, path, targetBytes, maxBytes) =>
    repositoryEngine.scanNoteBlocks(repositoryId, path, targetBytes, maxBytes)

export const openReadDocument = async (text, targetBytes, maxBytes) => {
    const document = await repositoryEngine.openReadDocument(text, targetBytes, maxBytes)

    return { document, columns: await document.columns() }
}

export const listHeadings = (text) => repositoryEngine.listHeadings(text)

export const readNoteRange = (repositoryId, path, start, end, expectedSize) =>
    repositoryEngine.readNoteRange(repositoryId, path, start, end, expectedSize)

export const noteReadProblem = (repositoryId, path) => repositoryEngine.noteReadProblem(repositoryId, path)

export const noteModified = (repositoryId, folderPath, filename) => (
    repositoryEngine.noteModified(repositoryId, folderPath, filename)
)

export const scanAttachments = async (repositoryId) => (
    (await repositoryEngine.listAttachments(repositoryId)).files
)

export const refreshAttachments = (repositoryId) => repositoryEngine.refreshAttachments(repositoryId)

export const resolveFiles = (repositoryId, notePath, references) => (
    repositoryEngine.resolveFiles(repositoryId, notePath, references)
)

export const localizeImages = (repositoryId, notePath, body) => (
    repositoryEngine.localizeImages(repositoryId, notePath, body)
)

export const planFileRetargets = (repositoryId, from, to) => (
    repositoryEngine.planFileRetargets(repositoryId, from, to)
)

export const importImageFile = async ({ repositoryId, folderPath, sourceUri, mimeType }) => {
    const file = await repositoryEngine.importAttachment(sourceUri, repositoryId, folderPath, mimeType ?? null)
    invalidateMediaIndex()

    return file
}

export const copyImageFile = async (repositoryId, folderPath, filename, sourceUri) => {
    const file = await repositoryEngine.copyFileIntoFolder(sourceUri, repositoryId, folderPath, filename)
    invalidateMediaIndex()

    return file
}
