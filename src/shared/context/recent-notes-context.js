import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { useFileStorage } from '@/shared/hooks/use-file-storage'
import { useFolders } from '@/shared/hooks/use-folders'
import { useLatestRef } from '@/ui/hooks/use-latest-ref'
import { logError } from '@/shared/utils/log-error'
import { buildFolderPathById } from '@/shared/utils/note-path'
import { buildFolderIdByPath, noteIdToPath, notePathToId } from '@/shared/utils/note-ids'
import {
    clearActivePath,
    clearRecentPaths,
    isSameRecents,
    parseRecents,
    registerRecentPath,
    removeRecentPath,
    serializeRecents
} from '@/shared/utils/recents-state'

import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { RECENT_NOTES_LIMIT } from '@/shared/constants/default-values'
import { STATE_FILES } from '@/shared/constants/repository-state'

export const RecentNotesContext = createContext()

const EMPTY_RECENTS = parseRecents(null)
const EMPTY_STATE = { rootUri: null, recents: EMPTY_RECENTS }

export const RecentNotesProvider = ({ children }) => {
    const { activeFolderTree } = useFolders()
    const { readState, writeState } = useFileStorage()

    const [stored, setStored] = useState(EMPTY_STATE)
    const storedRef = useRef(EMPTY_STATE)
    const writeQueueRef = useRef(Promise.resolve())

    const rootUri = activeFolderTree[0]?.uri ?? null
    const rootUriRef = useLatestRef(rootUri)
    const treeRef = useLatestRef(activeFolderTree)

    const state = stored.rootUri === rootUri ? stored.recents : EMPTY_RECENTS

    const commit = useCallback((next) => {
        storedRef.current = next
        setStored(next)
    }, [])

    useEffect(() => {
        if (!rootUri) return

        let cancelled = false

        readState(rootUri, STATE_FILES.RECENTS, {})
            .then((loaded) => {
                if (!cancelled) commit({ rootUri, recents: parseRecents(loaded) })
            })
            .catch((error) => logError(LOG_MESSAGES.ERROR_READING_RECENTS, error))

        return () => {
            cancelled = true
        }
    }, [rootUri, readState, commit])

    const folderIdByPath = useMemo(() => buildFolderIdByPath(activeFolderTree), [activeFolderTree])

    const recent = useMemo(
        () => state.recents.map((path) => notePathToId(path, folderIdByPath)).filter(Boolean),
        [state.recents, folderIdByPath]
    )

    const activeId = useMemo(
        () => (state.active && notePathToId(state.active, folderIdByPath)) || '',
        [state.active, folderIdByPath]
    )

    const update = useCallback((change) => {
        const current = storedRef.current
        if (!current.rootUri || current.rootUri !== rootUriRef.current) return

        const next = change(current.recents)
        if (isSameRecents(current.recents, next)) return

        commit({ rootUri: current.rootUri, recents: next })

        writeQueueRef.current = writeQueueRef.current
            .then(() => writeState(current.rootUri, STATE_FILES.RECENTS, serializeRecents(next)))
            .catch((error) => logError(LOG_MESSAGES.ERROR_SAVING_RECENTS, error))
    }, [commit, rootUriRef, writeState])

    const toPath = useCallback(
        (id) => noteIdToPath(id, buildFolderPathById(treeRef.current)),
        [treeRef]
    )

    const registerCurrent = useCallback((id) => {
        if (!id) return update(clearActivePath)

        const path = toPath(id)
        if (path) update((current) => registerRecentPath(current, path, RECENT_NOTES_LIMIT))
    }, [update, toPath])

    const removeRecent = useCallback((id) => {
        const path = toPath(id)
        if (path) update((current) => removeRecentPath(current, path))
    }, [update, toPath])

    const clearRecent = useCallback(() => update(clearRecentPaths), [update])

    const value = useMemo(
        () => ({ recent, activeId, registerCurrent, removeRecent, clearRecent }),
        [recent, activeId, registerCurrent, removeRecent, clearRecent]
    )

    return (
        <RecentNotesContext.Provider value={value}>
            {children}
        </RecentNotesContext.Provider>
    )
}
