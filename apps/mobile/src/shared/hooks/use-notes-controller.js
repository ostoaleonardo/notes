import { useContext, useMemo, useState } from 'react'

import { useLatestRef } from '@notes/shared/hooks/use-latest-ref'
import { useFileStorage } from './use-file-storage'
import { useFolders } from './use-folders'
import { useSetting } from './use-setting'
import { useSettings } from './use-settings'
import { NoteContext } from '@/shared/context/note-context'
import { SETTING_KEYS } from '@/shared/constants/setting-keys'
import { historySettingsFrom } from '@/shared/utils/history-settings'
import { buildNoteActions } from '@/shared/utils/build-note-actions'
import { createNoteSaveQueue } from '@/shared/utils/note-save-queue'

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
        loading,
        findNote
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
        () => buildNoteActions({ latestRef, setNotes, fileStorage, saveQueue }),
        [fileStorage, latestRef, saveQueue, setNotes]
    )

    const api = useMemo(() => ({
        notes,
        folderPathByNote,
        loading,
        findNote,
        ...actions
    }), [
        notes,
        folderPathByNote,
        loading,
        findNote,
        actions
    ])

    return { api, actions, loading }
}
