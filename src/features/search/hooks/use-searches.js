import { useCallback } from 'react'

import { useRepositoryStateFile } from '@/shared/hooks/use-repository-state-file'
import {
    isSameSearches,
    parseSearches,
    registerRecentSearch,
    removeRecentSearch,
    removeSavedSearch,
    serializeSearches,
    toggleSavedSearch
} from '@/features/search/utils/searches-state'

import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { RECENT_SEARCHES_LIMIT } from '@/shared/constants/default-values'
import { STATE_FILES } from '@/shared/constants/repository-state'

const FALLBACK = {}

export function useSearches() {
    const { model, update } = useRepositoryStateFile({
        file: STATE_FILES.SEARCHES,
        fallback: FALLBACK,
        parse: parseSearches,
        serialize: serializeSearches,
        isSame: isSameSearches,
        readError: LOG_MESSAGES.ERROR_READING_SEARCHES,
        saveError: LOG_MESSAGES.ERROR_SAVING_SEARCHES
    })

    const toggleSaved = useCallback((query, matchCase) => {
        update((current) => toggleSavedSearch(current, query, matchCase))
    }, [update])

    const removeSaved = useCallback((query) => {
        update((current) => removeSavedSearch(current, query))
    }, [update])

    const registerRecent = useCallback((query) => {
        update((current) => registerRecentSearch(current, query, RECENT_SEARCHES_LIMIT))
    }, [update])

    const removeRecent = useCallback((query) => {
        update((current) => removeRecentSearch(current, query))
    }, [update])

    const setSort = useCallback((sort) => {
        update((current) => ({ ...current, sort }))
    }, [update])

    const setMatchCase = useCallback((matchCase) => {
        update((current) => ({ ...current, matchCase }))
    }, [update])

    const setMoreContext = useCallback((moreContext) => {
        update((current) => ({ ...current, moreContext }))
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
