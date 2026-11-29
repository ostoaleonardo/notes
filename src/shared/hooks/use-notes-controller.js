import { useContext, useMemo, useState } from 'react'

import { useLatestRef } from '@/ui/hooks/use-latest-ref'
import { useFileStorage } from './use-file-storage'
import { useFolders } from './use-folders'
import { useStorage } from './use-storage'
import { NoteContext } from '@/shared/context/note-context'
import { createNoteActions } from '@/shared/utils/note-actions'
import { createLinkPropagation } from '@/shared/utils/note-link-propagation'
import { createNoteSaveQueue } from '@/shared/utils/note-save-queue'

const buildActions = ({ latestRef, setNotes, fileStorage, getItem, saveQueue }) => {
    const latest = () => latestRef.current
    const links = createLinkPropagation({ latest, setNotes, fileStorage })
    const noteActions = createNoteActions({
        latest,
        setNotes,
        fileStorage,
        getItem,
        saveQueue,
        links
    })

    return {
        ...noteActions,
        propagateWikiLinkRename: links.propagateWikiLinkRename,
        propagateHeadingRename: links.propagateHeadingRename
    }
}

export function useNotesController() {
    const fileStorage = useFileStorage()
    const { getItem } = useStorage()
    const { activeFolder, folders } = useFolders()

    const {
        notes,
        notesByPath,
        folderPathByNote,
        setNotes,
        loading
    } = useContext(NoteContext)

    const [saveQueue] = useState(createNoteSaveQueue)

    const latestRef = useLatestRef({ notes, notesByPath, folderPathByNote, folders, activeFolder })

    const actions = useMemo(
        () => buildActions({ latestRef, setNotes, fileStorage, getItem, saveQueue }),
        [fileStorage, getItem, latestRef, saveQueue, setNotes]
    )

    const api = useMemo(() => ({
        notes,
        folderPathByNote,
        loading,
        ...actions
    }), [
        notes,
        folderPathByNote,
        loading,
        actions
    ])

    return { api, actions, loading }
}
