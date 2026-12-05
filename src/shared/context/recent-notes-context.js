import { createContext, useCallback, useMemo } from 'react'

import { useFolders } from '@/shared/hooks/use-folders'
import { useRepositoryStateFile } from '@/shared/hooks/use-repository-state-file'
import { useLatestRef } from '@/ui/hooks/use-latest-ref'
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
import { rewriteRecents } from '@/shared/utils/rewrite-paths'

import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { RECENT_NOTES_LIMIT } from '@/shared/constants/default-values'
import { STATE_FILES } from '@/shared/constants/repository-state'

export const RecentNotesContext = createContext()

const FALLBACK = {}

export const RecentNotesProvider = ({ children }) => {
    const { activeFolderTree } = useFolders()
    const treeRef = useLatestRef(activeFolderTree)

    const { model: state, update } = useRepositoryStateFile({
        file: STATE_FILES.RECENTS,
        fallback: FALLBACK,
        parse: parseRecents,
        serialize: serializeRecents,
        isSame: isSameRecents,
        readError: LOG_MESSAGES.ERROR_READING_RECENTS,
        saveError: LOG_MESSAGES.ERROR_SAVING_RECENTS
    })

    const folderIdByPath = useMemo(() => buildFolderIdByPath(activeFolderTree), [activeFolderTree])

    const recent = useMemo(
        () => state.recents.map((path) => notePathToId(path, folderIdByPath)).filter(Boolean),
        [state.recents, folderIdByPath]
    )

    const activeId = useMemo(
        () => (state.active && notePathToId(state.active, folderIdByPath)) || '',
        [state.active, folderIdByPath]
    )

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

    const renamePaths = useCallback((from, to) => {
        update((current) => rewriteRecents(current, from, to))
    }, [update])

    const value = useMemo(
        () => ({ recent, activeId, registerCurrent, removeRecent, clearRecent, renamePaths }),
        [recent, activeId, registerCurrent, removeRecent, clearRecent, renamePaths]
    )

    return (
        <RecentNotesContext.Provider value={value}>
            {children}
        </RecentNotesContext.Provider>
    )
}
