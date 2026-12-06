import { createContext, useCallback, useMemo } from 'react'

import { useRepositoryStateFile } from '@/shared/hooks/use-repository-state-file'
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
    const { model: state, update } = useRepositoryStateFile({
        file: STATE_FILES.RECENTS,
        fallback: FALLBACK,
        parse: parseRecents,
        serialize: serializeRecents,
        isSame: isSameRecents,
        readError: LOG_MESSAGES.ERROR_READING_RECENTS,
        saveError: LOG_MESSAGES.ERROR_SAVING_RECENTS
    })

    const recent = state.recents
    const activeId = state.active ?? ''

    const registerCurrent = useCallback((id) => {
        if (!id) return update(clearActivePath)

        update((current) => registerRecentPath(current, id, RECENT_NOTES_LIMIT))
    }, [update])

    const removeRecent = useCallback((id) => {
        update((current) => removeRecentPath(current, id))
    }, [update])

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
