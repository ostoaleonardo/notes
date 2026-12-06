import { getUniqueFilename, isTitleTaken } from '@/shared/utils/note-filename'
import { logError } from '@/shared/utils/log-error'
import { findFolder } from '@/shared/utils/folder-paths'
import { joinPath } from '@/shared/utils/note-path'
import { composeNoteFile, decomposeNoteFile } from '@/shared/utils/note-file-content'
import { commitNoteVersion } from '@/shared/utils/note-versions'
import { planExternalSync, toSyncShape } from '@/shared/utils/external-note-sync'
import { renameLinksInBodies } from '@/shared/utils/link-rewrite'
import { noteBodies } from '@/shared/utils/note-body'
import { bodyOf } from '@/shared/utils/note-body-of'
import { getVersionLocation } from '@/shared/utils/note-version-location'

import { DUPLICATE_TITLE_ERROR, MOVE_STATUS } from '@/shared/constants/note-errors'
import { LOG_MESSAGES } from '@/shared/constants/log-messages'

export const getFolderUri = (folders, folderPath) => findFolder(folders, folderPath)?.uri

export const buildFileContent = (note, body = note.note) => composeNoteFile(note, body)

const noteNamesIn = async (fileStorage, rootUri, folderPath) => (
    (await fileStorage.scanMarkdownFiles(rootUri, folderPath)).map((entry) => entry.name)
)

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

    const filename = getUniqueFilename(await noteNamesIn(fileStorage, location.rootUri, folderPath), note.title, null)
    const path = joinPath(folderPath, filename)
    const saved = await fileStorage.saveNoteFile({
        repositoryId: location.repositoryId,
        rootUri: location.rootUri,
        folderPath,
        filename,
        content: buildFileContent(note)
    })
    const times = { createdAt: saved.updatedAt, updatedAt: saved.updatedAt }

    return {
        record: { ...note, folderPath, filename, path, ...times },
        result: { path, filename, ...times }
    }
}

const modifiedOf = async (fileStorage, location, previous) => (
    await fileStorage.noteModified(location.rootUri, previous.folderPath, previous.filename) ?? null
)

const planInPlaceUpdate = async (previous, location, fileStorage) => {
    const modified = await modifiedOf(fileStorage, location, previous)
    if (modified === null) return null

    return {
        filename: previous.filename,
        path: previous.path,
        renamed: false,
        modified
    }
}

export const planNoteUpdate = async ({ note, previous, location }, fileStorage) => {
    if (note.title === previous.title) {
        const inPlace = await planInPlaceUpdate(previous, location, fileStorage)
        if (inPlace) return inPlace
    }

    const names = await noteNamesIn(fileStorage, location.rootUri, note.folderPath)

    if (note.title !== previous.title && isTitleTaken(names, note.title, previous.filename)) {
        const error = new Error('A note with this title already exists')
        error.code = DUPLICATE_TITLE_ERROR
        throw error
    }

    const filename = getUniqueFilename(names, note.title, previous.filename)

    return {
        filename,
        path: joinPath(note.folderPath, filename),
        renamed: filename !== previous.filename,
        modified: await modifiedOf(fileStorage, location, previous)
    }
}

const readDiskNote = async ({ previous, location }, fileStorage) => {
    const [text] = await fileStorage.readNotes(location.rootUri, [previous.path])
    const { body, ...fields } = decomposeNoteFile(text ?? '')
    return toSyncShape({ note: body, ...fields })
}

const keepExternalText = async ({ previous, text, folders, folderPath }, fileStorage) => {
    try {
        const location = getVersionLocation(folders, folderPath)
        await commitNoteVersion(fileStorage, location, previous.filename, previous.title, text)
    } catch (error) {
        logError(LOG_MESSAGES.KEEPING_EXTERNAL_TEXT_OF(previous.filename), error)
    }
}

const mergeExternalEdits = async ({ note, previous, modified, location, folders }, fileStorage) => {
    if (modified === null || modified === previous.updatedAt) return null

    const incoming = await readDiskNote({ previous, location }, fileStorage)
    const base = noteBodies.peek(previous)

    if (base === undefined) {
        await keepExternalText(
            { previous, text: incoming.note, folders, folderPath: note.folderPath },
            fileStorage
        )

        return null
    }

    const original = toSyncShape(previous, base)
    const plan = planExternalSync({ draft: toSyncShape(note), original, incoming })
    if (!plan) return null

    if (plan.lostExternalText) {
        await keepExternalText(
            { previous, text: incoming.note, folders, folderPath: note.folderPath },
            fileStorage
        )
    }

    return plan.draft
}

export const persistNoteUpdate = async ({ note, previous, plan, folders }, fileStorage) => {
    const { filename, renamed, modified } = plan
    const location = getVersionLocation(folders, note.folderPath)

    const merged = await mergeExternalEdits({ note, previous, modified, location, folders }, fileStorage)

    const content = buildFileContent({
        ...note,
        ...merged,
        rawFrontmatter: merged ? merged.rawFrontmatter : note.rawFrontmatter ?? previous.rawFrontmatter
    })

    const saved = renamed
        ? await fileStorage.saveRenamedNoteFile({
            repositoryId: location.repositoryId,
            rootUri: location.rootUri,
            folderPath: note.folderPath,
            from: previous.filename,
            to: filename,
            content
        })
        : await fileStorage.saveNoteFile({
            repositoryId: location.repositoryId,
            rootUri: location.rootUri,
            folderPath: note.folderPath,
            filename,
            content,
            expectedModified: modified
        })

    return { ...saved, createdAt: previous.createdAt, merged }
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
            rootUri: location.rootUri,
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
        rootUri: to.rootUri,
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
