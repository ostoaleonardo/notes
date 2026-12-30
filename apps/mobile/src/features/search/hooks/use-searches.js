import { useCallback } from 'react'

import { useRepositoryStateFile } from '@/shared/hooks/use-repository-state-file'

import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'
import { STATE_ACTIONS } from '@/shared/constants/state-actions'
import { STATE_FILES } from '@notes/shared/constants/repository-state'

export function useSearches() {
    const { model, update } = useRepositoryStateFile({
        file: STATE_FILES.SEARCHES,
        readError: LOG_MESSAGES.ERROR_READING_SEARCHES,
        saveError: LOG_MESSAGES.ERROR_SAVING_SEARCHES
    })

    const toggleSaved = useCallback((query, matchCase) => {
        update({ type: STATE_ACTIONS.TOGGLE_SAVED, query, matchCase })
    }, [update])

    const removeSaved = useCallback((query) => {
        update({ type: STATE_ACTIONS.REMOVE_SAVED, query })
    }, [update])

    const registerRecent = useCallback((query) => {
        update({ type: STATE_ACTIONS.REGISTER_RECENT, query })
    }, [update])

    const removeRecent = useCallback((query) => {
        update({ type: STATE_ACTIONS.REMOVE_RECENT, query })
    }, [update])

    const setSort = useCallback((sort) => {
        update({ type: STATE_ACTIONS.SET, sort })
    }, [update])

    const setMatchCase = useCallback((matchCase) => {
        update({ type: STATE_ACTIONS.SET, matchCase })
    }, [update])

    const setMoreContext = useCallback((moreContext) => {
        update({ type: STATE_ACTIONS.SET, moreContext })
    }, [update])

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
