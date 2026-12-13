import { useCallback } from 'react'

import { useRepositoryStateFile } from '@/shared/hooks/use-repository-state-file'
import { applyStateAction, stateCodec } from '@/shared/utils/state-document'

import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { STATE_ACTIONS } from '@/shared/constants/state-actions'
import { STATE_FILES } from '@/shared/constants/repository-state'

const FALLBACK = {}
const CODEC = stateCodec(STATE_FILES.SEARCHES)

export function useSearches() {
    const { model, update } = useRepositoryStateFile({
        file: STATE_FILES.SEARCHES,
        fallback: FALLBACK,
        ...CODEC,
        readError: LOG_MESSAGES.ERROR_READING_SEARCHES,
        saveError: LOG_MESSAGES.ERROR_SAVING_SEARCHES
    })

    const dispatch = useCallback((action) => {
        update((current) => applyStateAction(STATE_FILES.SEARCHES, current, action))
    }, [update])

    const toggleSaved = useCallback((query, matchCase) => {
        dispatch({ type: STATE_ACTIONS.TOGGLE_SAVED, query, matchCase })
    }, [dispatch])

    const removeSaved = useCallback((query) => {
        dispatch({ type: STATE_ACTIONS.REMOVE_SAVED, query })
    }, [dispatch])

    const registerRecent = useCallback((query) => {
        dispatch({ type: STATE_ACTIONS.REGISTER_RECENT, query })
    }, [dispatch])

    const removeRecent = useCallback((query) => {
        dispatch({ type: STATE_ACTIONS.REMOVE_RECENT, query })
    }, [dispatch])

    const setSort = useCallback((sort) => {
        dispatch({ type: STATE_ACTIONS.SET, sort })
    }, [dispatch])

    const setMatchCase = useCallback((matchCase) => {
        dispatch({ type: STATE_ACTIONS.SET, matchCase })
    }, [dispatch])

    const setMoreContext = useCallback((moreContext) => {
        dispatch({ type: STATE_ACTIONS.SET, moreContext })
    }, [dispatch])

    return {
        saved: model.saved,
        recent: model.recent,
        sort: model.sort,
        matchCase: model.matchCase,
        moreContext: model.moreContext,
        setSort,
        setMatchCase,
        setMoreContext,
        toggleSaved,
        removeSaved,
        registerRecent,
        removeRecent
    }
}
