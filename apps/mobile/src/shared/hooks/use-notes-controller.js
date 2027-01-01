import { useContext, useMemo, useState } from 'react'

import { useLatestRef } from '@notes/shared/hooks/use-latest-ref'
import { useFileStorage } from './use-file-storage'
import { useFolders } from './use-folders'
import { useSetting } from './use-setting'
import { useSettings } from './use-settings'
import { NoteContext } from '@/shared/context/note-context'
import { SETTING_KEYS } from '@/shared/constants/setting-keys'
import { historySettingsFrom } from '@/shared/utils/history-settings'
import { createNoteActions } from '@/shared/utils/note-actions'
import { createLinkRetargeter } from '@/shared/utils/link-retargeter'
import { linkUpdateChannel } from '@/shared/utils/link-update-channel'
import { createLinkPropagation } from '@/shared/utils/note-link-propagation'
import { createNoteSaveQueue } from '@/shared/utils/note-save-queue'

const buildActions = ({ latestRef, setNotes, fileStorage, saveQueue }) => {
    const latest = () => latestRef.current
    const links = createLinkPropagation({ latest, setNotes, fileStorage })
    const noteActions = createNoteActions({
        latest,
        setNotes,
        fileStorage,
        saveQueue,
        links,
        retargeter: createLinkRetargeter({
            fileStorage,
            ...linkUpdateChannel
        })
    })

    return {
        ...noteActions,
        propagateWikiLinkRename: links.propagateWikiLinkRename,
        propagateHeadingRename: links.propagateHeadingRename
    }
}

export function useNotesController() {
    const fileStorage = useFileStorage()
    const [deleteBehavior] = useSetting(SETTING_KEYS.DELETE_BEHAVIOR)
    const { folders } = useFolders()
    const { values } = useSettings()

    const {
        notes,
        notesByPath,
        folderPathByNote,
        setNotes,
        loading
    } = useContext(NoteContext)

    const [saveQueue] = useState(createNoteSaveQueue)

    const latestRef = useLatestRef({
        notes,
        notesByPath,
        folderPathByNote,
        folders,
        deleteBehavior,
        historyLimits: historySettingsFrom(values)
    })

    const actions = useMemo(
        () => buildActions({ latestRef, setNotes, fileStorage, saveQueue }),
        [fileStorage, latestRef, saveQueue, setNotes]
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
