import { useState } from 'react'

import { useNotes } from './use-notes'
import { useFolders } from './use-folders'
import { useRepositorySettings } from './use-repository-settings'
import { linkIndex } from '@/shared/utils/link-index'
import { renameLinksInBodies } from '@/shared/utils/link-rewrite'
import { useSingleFlight } from '@/shared/hooks/use-single-flight'

export function useWikiLinkRenameConfirm() {
    const {
        notes,
        folderPathByNote,
        updateNote,
        propagateWikiLinkRename
    } = useNotes()

    const { activeRepository } = useFolders()
    const { settings, updateSettings } = useRepositorySettings()
    const alwaysUpdate = settings.alwaysUpdateLinks

    const [pending, setPending] = useState(null)

    const saveWithLinkCheck = async (note, previousTitle) => {
        const titleChanged = previousTitle && previousTitle !== note.title

        const [renamedBody] = titleChanged && note.note
            ? await renameLinksInBodies({
                notes,
                folderPathByNote,
                targetPath: note.path,
                newTitle: note.title,
                bodies: [note.note]
            })
            : [note.note]
        const savedNote = renamedBody === note.note ? note : { ...note, note: renamedBody }

        const { path, filename, createdAt, updatedAt } = await updateNote(savedNote)

        if (!titleChanged) return { savedNote, path, filename, createdAt, updatedAt }

        const previous = notes.find((entry) => entry.path === note.path)
        const backlinks = previous ? await linkIndex.findBacklinks(previous, notes, folderPathByNote, activeRepository.id) : []
        if (!backlinks.length) return { savedNote, path, filename, createdAt, updatedAt }

        if (alwaysUpdate) {
            propagateWikiLinkRename(note.path, note.title, notes, folderPathByNote)
            return { savedNote, path, filename, createdAt, updatedAt }
        }

        setPending({
            targetPath: note.path,
            newTitle: note.title,
            notesSnapshot: notes,
            folderPathByNote,
            count: backlinks.length
        })
        return { savedNote, path, filename, createdAt, updatedAt }
    }

    const propagatePending = ({ targetPath, newTitle, notesSnapshot, folderPathByNote: pathsSnapshot }) => (
        propagateWikiLinkRename(targetPath, newTitle, notesSnapshot, pathsSnapshot)
    )

    const onDismiss = () => setPending(null)

    const [onConfirmOnce, confirmingOnce] = useSingleFlight(async () => {
        if (pending) await propagatePending(pending)
        setPending(null)
    })

    const [onConfirmAlways, confirmingAlways] = useSingleFlight(async () => {
        if (pending) await propagatePending(pending)
        updateSettings({ alwaysUpdateLinks: true })
        setPending(null)
    })

    return {
        visible: !!pending,
        busy: confirmingOnce || confirmingAlways,
        linksCount: pending?.count || 0,
        saveWithLinkCheck,
        onDismiss,
        onConfirmOnce,
        onConfirmAlways
    }
}
