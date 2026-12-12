import { repositoryEngine } from '@/shared/utils/repository-engine'
import { joinPath } from '@/shared/utils/note-path'
import { runStateRewrite } from '@/shared/utils/repository-state-sync'

import { REPOSITORY_TRASH_FOLDER_NAME } from '@/shared/constants/file-storage'
import { SAVE_CONFLICT_ERROR, SAVE_STATUS } from '@/shared/constants/note-errors'

export const writeNoteFile = (repositoryId, folderPath, filename, content) => (
    repositoryEngine.writeNoteFile(repositoryId, folderPath, filename, content)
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
    folderPath,
    filename,
    content,
    expectedModified
}) => {
    return toSavedFile(
        await repositoryEngine.saveNote(repositoryId, folderPath, filename, content, expectedModified),
        filename
    )
}

export const planNoteUpdateFile = ({ repositoryId, folderPath, previousFilename, previousTitle, title }) => (
    repositoryEngine.planNoteUpdate(repositoryId, folderPath, previousFilename, previousTitle, title)
)

export const createNoteFile = async ({ repositoryId, folderPath, title, parts }) => {
    const { filename, path, saved } = await repositoryEngine.createNote(repositoryId, folderPath, title, parts)

    return { filename, path, ...toSavedFile(saved, filename) }
}

export const updateNoteFile = async ({ repositoryId, request }) => {
    const update = () => repositoryEngine.updateNote(repositoryId, JSON.stringify(request))
    const { saved, merged, keptVersionFailed } = request.plan.renamed
        ? await runStateRewrite(update)
        : await update()

    return {
        ...toSavedFile(saved, request.plan.filename),
        merged,
        keptVersionFailed
    }
}

export const saveNoteFiles = async ({ repositoryId, folderPath, files }) => {
    const results = await repositoryEngine.saveNotes(
        repositoryId,
        folderPath,
        files.map((file) => file.filename),
        files.map((file) => file.content),
        files.map((file) => file.expectedModified ?? null)
    )

    return results.map((result) => (
        result.status === SAVE_STATUS.SAVED ? { updatedAt: result.modified } : null
    ))
}

export const saveRenamedNoteFile = async ({ repositoryId, folderPath, from, to, content }) => {
    return toSavedFile(
        await repositoryEngine.renameNote(repositoryId, folderPath, from, to, content),
        to
    )
}

export const renameNoteFile = async (repositoryId, folderPath, oldFilename, newFilename) => {
    const [content] = await repositoryEngine.readNotes(repositoryId, [joinPath(folderPath, oldFilename)])
    if (content == null) return

    writeNoteFile(repositoryId, folderPath, newFilename, content)
    deleteNoteFile(repositoryId, folderPath, oldFilename)
}

export const deleteNoteFile = (repositoryId, folderPath, filename) => (
    repositoryEngine.deleteNoteFile(repositoryId, folderPath, filename)
)

export const trashNote = ({ repositoryId, folderPath, filename }) => (
    repositoryEngine.trashNote(
        repositoryId,
        folderPath,
        filename,
        REPOSITORY_TRASH_FOLDER_NAME
    )
)

export const moveNote = async ({ repositoryId, filename, fromPath, toPath }) => {
    const moved = await runStateRewrite(
        () => repositoryEngine.moveNote(repositoryId, filename, fromPath, toPath)
    )

    return { status: moved.status, updatedAt: moved.modified }
}
