import { createContext, useCallback, useMemo } from 'react'

import { useRepositoryStateFile } from '@/shared/hooks/use-repository-state-file'

import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'
import { STATE_ACTIONS } from '@/shared/constants/state-actions'
import { STATE_FILES } from '@notes/shared/constants/repository-state'

export const RecentNotesContext = createContext()

export const RecentNotesProvider = ({ children }) => {
    const { model: state, update, loaded } = useRepositoryStateFile({
        file: STATE_FILES.RECENTS,
        readError: LOG_MESSAGES.ERROR_READING_RECENTS,
        saveError: LOG_MESSAGES.ERROR_SAVING_RECENTS
    })

    const recent = state.recents
    const activeId = state.active

    const registerCurrent = useCallback((id) => {
        update(id
            ? { type: STATE_ACTIONS.REGISTER, path: id }
            : { type: STATE_ACTIONS.CLEAR_ACTIVE })
    }, [update])

    const removeRecent = useCallback((id) => {
        update({ type: STATE_ACTIONS.REMOVE, path: id })
    }, [update])

    const clearRecent = useCallback(() => {
        update({ type: STATE_ACTIONS.CLEAR })
    }, [update])

    const value = useMemo(
        () => ({ recent, activeId, loaded, registerCurrent, removeRecent, clearRecent }),
        [recent, activeId, loaded, registerCurrent, removeRecent, clearRecent]
    )

    return (
        <RecentNotesContext.Provider value={value}>
            {children}
        </RecentNotesContext.Provider>
    )
}
