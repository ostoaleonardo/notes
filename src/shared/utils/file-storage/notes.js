import { repositoryEngine } from '@/shared/utils/repository-engine'
import { joinPath } from '@/shared/utils/note-path'

import { REPOSITORY_TRASH_FOLDER_NAME } from '@/shared/constants/file-storage'
import { SAVE_CONFLICT_ERROR, SAVE_STATUS } from '@/shared/constants/note-errors'

export const writeNoteFile = (rootPath, folderPath, filename, content) => (
    repositoryEngine.writeNoteFile(rootPath, folderPath, filename, content)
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
    rootPath,
    folderPath,
    filename,
    content,
    expectedModified
}) => {
    return toSavedFile(
        await repositoryEngine.saveNote(repositoryId, rootPath, folderPath, filename, content, expectedModified),
        filename
    )
}

export const saveNoteFiles = async ({ repositoryId, rootPath, folderPath, files }) => {
    const results = await repositoryEngine.saveNotes(
        repositoryId,
        rootPath,
        folderPath,
        files.map((file) => file.filename),
        files.map((file) => file.content),
        files.map((file) => file.expectedModified ?? null)
    )

    return results.map((result) => (
        result.status === SAVE_STATUS.SAVED ? { updatedAt: result.modified } : null
    ))
}

export const saveRenamedNoteFile = async ({ repositoryId, rootPath, folderPath, from, to, content }) => {
    return toSavedFile(
        await repositoryEngine.renameNote(repositoryId, rootPath, folderPath, from, to, content),
        to
    )
}

export const renameNoteFile = async (rootPath, folderPath, oldFilename, newFilename) => {
    const [content] = await repositoryEngine.readNotes(rootPath, [joinPath(folderPath, oldFilename)])
    if (content == null) return

    writeNoteFile(rootPath, folderPath, newFilename, content)
    deleteNoteFile(rootPath, folderPath, oldFilename)
}

export const deleteNoteFile = (rootPath, folderPath, filename) => (
    repositoryEngine.deleteNoteFile(rootPath, folderPath, filename)
)

export const trashNote = ({ repositoryId, rootPath, folderPath, filename }) => (
    repositoryEngine.trashNote(
        repositoryId,
        rootPath,
        folderPath,
        filename,
        REPOSITORY_TRASH_FOLDER_NAME
    )
)

export const moveNote = async ({ repositoryId, rootPath, filename, fromPath, toPath }) => {
    const moved = await repositoryEngine.moveNote(repositoryId, rootPath, filename, fromPath, toPath)

    return { status: moved.status, updatedAt: moved.modified }
}
