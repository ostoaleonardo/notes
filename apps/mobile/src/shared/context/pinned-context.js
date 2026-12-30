import { createContext, useCallback, useMemo } from 'react'

import { useRepositoryStateFile } from '@/shared/hooks/use-repository-state-file'
import { pinnedPathsFromItems } from '@/shared/utils/pinned-items'

import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'
import { STATE_ACTIONS } from '@/shared/constants/state-actions'
import { STATE_FILES } from '@notes/shared/constants/repository-state'

export const PinnedContext = createContext()

export const PinnedProvider = ({ children }) => {
    const { model: items, update } = useRepositoryStateFile({
        file: STATE_FILES.PINNED,
        readError: LOG_MESSAGES.ERROR_READING_PINNED,
        saveError: LOG_MESSAGES.ERROR_SAVING_PINNED
    })

    const pinned = useMemo(() => pinnedPathsFromItems(items), [items])

    const updatePinned = useCallback((next) => {
        update({
            type: STATE_ACTIONS.SET_PATHS,
            paths: [...next],
            now: Date.now()
        })
    }, [update])

    const value = useMemo(() => ({ pinned, updatePinned }), [pinned, updatePinned])

    return (
        <PinnedContext.Provider value={value}>
            {children}
        </PinnedContext.Provider>
    )
}
