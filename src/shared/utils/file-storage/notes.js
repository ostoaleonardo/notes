import { repositoryEngine } from '@/shared/utils/repository-engine'
import { joinPath } from '@/shared/utils/note-path'

import { REPOSITORY_TRASH_FOLDER_NAME } from '@/shared/constants/file-storage'
import { SAVE_CONFLICT_ERROR, SAVE_STATUS } from '@/shared/constants/note-errors'

export const writeNoteFile = (rootUri, folderPath, filename, content) => (
    repositoryEngine.writeNoteFile(rootUri, folderPath, filename, content)
)

const toSavedFile = (result, filename) => {
    if (result.status === SAVE_STATUS.SAVED) {
        return { updatedAt: result.modified }
    }

    const error = new Error(`saving ${filename} failed: ${result.status}`)
    error.code = SAVE_CONFLICT_ERROR
    throw error
}

export const saveNoteFile = async ({
    repositoryId,
    rootUri,
    folderPath,
    filename,
    content,
    expectedModified
}) => {
    return toSavedFile(
        await repositoryEngine.saveNote(repositoryId, rootUri, folderPath, filename, content, expectedModified),
        filename
    )
}

export const saveNoteFiles = async ({ repositoryId, rootUri, folderPath, files }) => {
    const results = await repositoryEngine.saveNotes(
        repositoryId,
        rootUri,
        folderPath,
        files.map((file) => file.filename),
        files.map((file) => file.content),
        files.map((file) => file.expectedModified ?? null)
    )

    return results.map((result) => (
        result.status === SAVE_STATUS.SAVED ? { updatedAt: result.modified } : null
    ))
}

export const saveRenamedNoteFile = async ({ repositoryId, rootUri, folderPath, from, to, content }) => {
    return toSavedFile(
        await repositoryEngine.renameNote(repositoryId, rootUri, folderPath, from, to, content),
        to
    )
}

export const renameNoteFile = async (rootUri, folderPath, oldFilename, newFilename) => {
    const [content] = await repositoryEngine.readNotes(rootUri, [joinPath(folderPath, oldFilename)])
    if (content == null) return

    writeNoteFile(rootUri, folderPath, newFilename, content)
    deleteNoteFile(rootUri, folderPath, oldFilename)
}

export const deleteNoteFile = (rootUri, folderPath, filename) => (
    repositoryEngine.deleteNoteFile(rootUri, folderPath, filename)
)

export const trashNote = ({ repositoryId, rootUri, folderPath, filename }) => (
    repositoryEngine.trashNote(
        repositoryId,
        rootUri,
        folderPath,
        filename,
        REPOSITORY_TRASH_FOLDER_NAME
    )
)

export const moveNote = async ({ repositoryId, rootUri, filename, fromPath, toPath }) => {
    const moved = await repositoryEngine.moveNote(repositoryId, rootUri, filename, fromPath, toPath)

    return { status: moved.status, updatedAt: moved.modified }
}
