import { createContext, useCallback, useMemo } from 'react'

import { useRepositoryStateFile } from '@/shared/hooks/use-repository-state-file'
import { applyStateAction, stateCodec } from '@/shared/utils/state-document'

import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { STATE_ACTIONS } from '@/shared/constants/state-actions'
import { STATE_FILES } from '@/shared/constants/repository-state'

export const RecentNotesContext = createContext()

const FALLBACK = {}
const CODEC = stateCodec(STATE_FILES.RECENTS)

export const RecentNotesProvider = ({ children }) => {
    const { model: state, update } = useRepositoryStateFile({
        file: STATE_FILES.RECENTS,
        fallback: FALLBACK,
        ...CODEC,
        readError: LOG_MESSAGES.ERROR_READING_RECENTS,
        saveError: LOG_MESSAGES.ERROR_SAVING_RECENTS
    })

    const recent = state.recents
    const activeId = state.active

    const dispatch = useCallback((action) => {
        update((current) => applyStateAction(STATE_FILES.RECENTS, current, action))
    }, [update])

    const registerCurrent = useCallback((id) => {
        dispatch(id
            ? { type: STATE_ACTIONS.REGISTER, path: id }
            : { type: STATE_ACTIONS.CLEAR_ACTIVE })
    }, [dispatch])

    const removeRecent = useCallback((id) => {
        dispatch({ type: STATE_ACTIONS.REMOVE, path: id })
    }, [dispatch])

    const clearRecent = useCallback(() => {
        dispatch({ type: STATE_ACTIONS.CLEAR })
    }, [dispatch])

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
