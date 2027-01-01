import { ROOT_FOLDER_PATH } from '@/shared/utils/folder-paths'
import { deleteNoteFiles } from '@/shared/utils/delete-note-files'
import { joinPath } from '@/shared/utils/note-path'
import { toRewritten } from '@/shared/utils/apply-rewritten-notes'
import { getVersionLocation } from '@/shared/utils/note-version-location'
import {
    createNote,
    persistNoteMove,
    persistNoteUpdate,
    planNoteUpdate,
    withOptimisticUpdate
} from '@/shared/utils/note-operations'

export const createNoteActions = ({ latest, setNotes, fileStorage, saveQueue, links, retargeter }) => {
    const saveNote = async (note, folderPath = ROOT_FOLDER_PATH) => {
        const location = getVersionLocation(latest().folders, folderPath)
        const { record, result } = await createNote({ note, folderPath, location }, fileStorage)

        setNotes((prev) => [record, ...prev])

        return result
    }

    const runUpdateNote = async (note) => {
        const { folders, historyLimits } = latest()
        const previous = saveQueue.withLatestStamp(latest().notesByPath.get(note.path))
        if (!previous) return saveNote(note, note.folderPath)

        const location = getVersionLocation(folders, note.folderPath)
        const unchanged = {
            path: previous.path,
            filename: previous.filename,
            createdAt: previous.createdAt,
            updatedAt: previous.updatedAt
        }

        if (!location) {
            setNotes((prev) => prev.map((n) => (
                n.path === previous.path ? { ...note, filename: previous.filename, path: previous.path } : n
            )))
            return unchanged
        }

        const plan = await planNoteUpdate({ note, previous, location }, fileStorage)
        const { filename, path, modified } = plan

        const optimistic = {
            ...note,
            filename,
            path,
            rawFrontmatter: note.rawFrontmatter ?? previous.rawFrontmatter,
            createdAt: previous.createdAt,
            updatedAt: previous.updatedAt
        }

        return withOptimisticUpdate(
            setNotes,
            {
                apply: (prev) => prev.map((n) => (n.path === previous.path ? optimistic : n)),
                rollback: (prev) => prev.map((n) => (n.path === path ? previous : n))
            },
            async () => {
                if (modified === null) return { ...unchanged, path, filename }

                const { merged, ...times } = await persistNoteUpdate(
                    { note, previous, plan, folders, limits: historyLimits },
                    fileStorage
                )
                saveQueue.rememberStamp(previous.path, path, times)
                setNotes((prev) => prev.map((n) => (n.path === path ? { ...n, ...merged, ...times } : n)))

                return { path, filename, ...times }
            }
        )
    }

    const updateNote = (note) => saveQueue.enqueue(note.path, () => runUpdateNote(note))

    const deleteNote = async (path) => {
        const { notesByPath, folders } = latest()
        const note = notesByPath.get(path)
        if (!note) return

        await withOptimisticUpdate(
            setNotes,
            {
                apply: (prev) => prev.filter((n) => n.path !== path),
                rollback: (prev) => [note, ...prev]
            },
            async () => {
                const location = getVersionLocation(folders, note.folderPath)
                if (!location) return

                const { repositoryId } = location
                if (!fileStorage.fileExists(repositoryId, note.folderPath, note.filename)) return

                const behavior = latest().deleteBehavior

                await deleteNoteFiles(behavior, {
                    repositoryId,
                    folderPath: note.folderPath,
                    filename: note.filename
                }, fileStorage)
            }
        )
    }

    const moveNote = async (path, destinationPath) => {
        const { notesByPath, folders } = latest()
        const note = notesByPath.get(path)
        if (!note || note.folderPath === destinationPath) return null

        const location = getVersionLocation(folders, destinationPath)
        const changes = location
            ? await retargeter.plan(location.repositoryId, path, joinPath(destinationPath, note.filename))
            : []
        const moved = await persistNoteMove({ note, destinationPath, folders }, fileStorage)

        await links.propagateNoteMove(note, destinationPath)

        const saved = location ? await retargeter.apply(location.repositoryId, changes) : new Map()
        const rewritten = saved.get(moved.path)
        const next = rewritten ? toRewritten(moved, rewritten) : moved

        setNotes((prev) => prev.map((n) => (n.path === path ? { ...n, ...next } : n)))

        return next
    }

    const getNote = (path) => latest().notesByPath.get(path) || {}

    const deleteAll = async () => {
        setNotes([])

        const { folders } = latest()
        const location = getVersionLocation(folders, ROOT_FOLDER_PATH)
        if (!location) return

        await fileStorage.clearRepository(location)
    }

    return { getNote, saveNote, deleteNote, moveNote, deleteAll, updateNote }
}
