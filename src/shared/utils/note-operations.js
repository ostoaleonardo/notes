import { logError } from '@/shared/utils/log-error'
import { joinPath } from '@/shared/utils/note-path'
import { composeNoteFile } from '@/shared/utils/note-file-content'
import { toNoteParts, fromNoteParts } from '@/shared/utils/note-parts'
import { DEFAULT_HISTORY_SETTINGS } from '@/shared/utils/history-settings'
import { renameLinksInBodies } from '@/shared/utils/link-rewrite'
import { noteBodies } from '@/shared/utils/note-body'
import { bodyOf } from '@/shared/utils/note-body-of'
import { getVersionLocation } from '@/shared/utils/note-version-location'

import { DUPLICATE_TITLE_ERROR, MOVE_STATUS, PLAN_STATUS } from '@/shared/constants/note-errors'
import { LOG_MESSAGES } from '@/shared/constants/log-messages'


export const buildFileContent = (note, body = note.note) => composeNoteFile(note, body)

export const withOptimisticUpdate = async (setNotes, { apply, rollback }, persist) => {
    setNotes(apply)

    try {
        return await persist()
    } catch (error) {
        setNotes(rollback)
        throw error
    }
}

export const createNote = async ({ note, folderPath, location }, fileStorage) => {
    if (!location) {
        return {
            record: { ...note, folderPath, filename: '', path: '' },
            result: { path: '', filename: '' }
        }
    }

    const { filename, updatedAt } = await fileStorage.createNoteFile({
        repositoryId: location.repositoryId,
        folderPath,
        title: note.title,
        parts: toNoteParts(note)
    })
    const path = joinPath(folderPath, filename)
    const times = { createdAt: updatedAt, updatedAt }

    return {
        record: { ...note, folderPath, filename, path, ...times },
        result: { path, filename, ...times }
    }
}

export const planNoteUpdate = async ({ note, previous, location }, fileStorage) => {
    const plan = await fileStorage.planNoteUpdateFile({
        repositoryId: location.repositoryId,
        folderPath: note.folderPath,
        previousFilename: previous.filename,
        previousTitle: previous.title,
        title: note.title
    })

    if (plan.status === PLAN_STATUS.DUPLICATE_TITLE) {
        const error = new Error('A note with this title already exists')
        error.code = DUPLICATE_TITLE_ERROR
        throw error
    }

    return {
        filename: plan.filename,
        path: joinPath(note.folderPath, plan.filename),
        renamed: plan.renamed,
        modified: plan.modified
    }
}

export const persistNoteUpdate = async ({ note, previous, plan, folders }, fileStorage) => {
    const location = getVersionLocation(folders, note.folderPath)
    const base = noteBodies.peek(previous)
    const { maxVersions, maxAgeMs } = DEFAULT_HISTORY_SETTINGS

    const { updatedAt, merged, keptVersionFailed } = await fileStorage.updateNoteFile({
        repositoryId: location.repositoryId,
        request: {
            folderPath: note.folderPath,
            previousFilename: previous.filename,
            previousTitle: previous.title,
            knownModified: previous.updatedAt ?? null,
            plan: {
                filename: plan.filename,
                renamed: plan.renamed,
                modified: plan.modified
            },
            draft: toNoteParts(note),
            original: toNoteParts(previous, base ?? ''),
            hasBase: base !== undefined,
            maxVersions,
            maxAgeMs
        }
    })

    if (keptVersionFailed) logError(LOG_MESSAGES.KEEPING_EXTERNAL_TEXT_OF(previous.filename))

    return {
        updatedAt,
        createdAt: previous.createdAt,
        merged: merged ? fromNoteParts(merged) : null
    }
}

export const planWikiLinkRename = async ({
    targetPath,
    newTitle,
    notes,
    folderPathByNote,
    currentNotes = notes,
    rewriteBodies = (texts) => renameLinksInBodies({ notes, folderPathByNote, targetPath, newTitle, bodies: texts }),
    bodies
}) => {
    const candidates = currentNotes.filter((note) => (
        note.path !== targetPath && (!bodies || bodies.has(note.path))
    ))
    const originals = candidates.map((note) => bodyOf(note, bodies))
    const rewritten = candidates.length ? await rewriteBodies(originals) : []
    const renamed = new Map()

    candidates.forEach((note, index) => {
        if (rewritten[index] !== originals[index]) renamed.set(note.path, rewritten[index])
    })

    const renameNote = (note) => (
        renamed.has(note.path) ? { ...note, note: renamed.get(note.path) } : note
    )

    return {
        renameNote,
        changedNotes: candidates.filter((note) => renamed.has(note.path)).map(renameNote)
    }
}

const groupByFolder = (notes) => {
    const groups = new Map()

    notes.forEach((note) => {
        if (groups.has(note.folderPath)) groups.get(note.folderPath).push(note)
        else groups.set(note.folderPath, [note])
    })

    return groups
}

const saveFolderGroup = async ({ location, notes }, fileStorage) => {
    try {
        const stamps = await fileStorage.saveNoteFiles({
            repositoryId: location.repositoryId,
            folderPath: location.folderPath,
            files: notes.map((note) => ({
                filename: note.filename,
                content: buildFileContent(note),
                expectedModified: note.updatedAt
            }))
        })

        return stamps
    } catch (error) {
        logError(LOG_MESSAGES.WRITING_RENAMED_LINKS_IN(location.folderPath), error)
        return notes.map(() => null)
    }
}

export const writeChangedNotes = async (changedNotes, folders, fileStorage) => {
    const failed = []
    const saved = new Map()

    for (const [folderPath, notes] of groupByFolder(changedNotes)) {
        const location = getVersionLocation(folders, folderPath)
        if (!location) continue

        const stamps = await saveFolderGroup({ location, notes }, fileStorage)

        notes.forEach((note, index) => {
            if (stamps[index]) saved.set(note.path, stamps[index])
            else failed.push(note.path)
        })
    }

    return { failed, saved }
}

export const persistNoteMove = async ({ note, destinationPath, folders }, fileStorage) => {
    const from = getVersionLocation(folders, note.folderPath)
    const to = getVersionLocation(folders, destinationPath)

    if (!from || !to) {
        throw new Error('The note cannot be moved to that folder')
    }

    const moved = await fileStorage.moveNote({
        repositoryId: to.repositoryId,
        filename: note.filename,
        fromPath: from.folderPath,
        toPath: to.folderPath
    })

    if (moved.status === MOVE_STATUS.TARGET_EXISTS) {
        const error = new Error('A note with this title already exists in that folder')
        error.code = DUPLICATE_TITLE_ERROR
        throw error
    }

    if (moved.status !== MOVE_STATUS.MOVED) throw new Error('The note no longer exists')

    return {
        folderPath: destinationPath,
        filename: note.filename,
        path: joinPath(destinationPath, note.filename),
        updatedAt: moved.updatedAt
    }
}

export const planMovedNoteLinks = ({
    note,
    destinationPath,
    notes,
    folderPathByNote,
    currentNotes,
    bodies
}) => {
    const qualifyPaths = new Map(folderPathByNote).set(note.path, destinationPath)

    return planWikiLinkRename({
        targetPath: note.path,
        notes,
        folderPathByNote,
        currentNotes,
        bodies,
        rewriteBodies: (texts) => renameLinksInBodies({
            notes,
            folderPathByNote: qualifyPaths,
            resolvePaths: folderPathByNote,
            targetPath: note.path,
            newTitle: note.title,
            bodies: texts
        })
    })
}
