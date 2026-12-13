import { createContext, useCallback, useMemo } from 'react'

import { useRepositoryStateFile } from '@/shared/hooks/use-repository-state-file'
import { pinnedPathsFromItems } from '@/shared/utils/pinned-items'
import { applyStateAction, stateCodec } from '@/shared/utils/state-document'

import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { STATE_ACTIONS } from '@/shared/constants/state-actions'
import { STATE_FILES } from '@/shared/constants/repository-state'

export const PinnedContext = createContext()

const FALLBACK = []
const CODEC = stateCodec(STATE_FILES.PINNED)

export const PinnedProvider = ({ children }) => {
    const { model: items, update } = useRepositoryStateFile({
        file: STATE_FILES.PINNED,
        fallback: FALLBACK,
        ...CODEC,
        readError: LOG_MESSAGES.ERROR_READING_PINNED,
        saveError: LOG_MESSAGES.ERROR_SAVING_PINNED
    })

    const pinned = useMemo(() => pinnedPathsFromItems(items), [items])

    const updatePinned = useCallback((next) => {
        update((current) => applyStateAction(STATE_FILES.PINNED, current, {
            type: STATE_ACTIONS.SET_PATHS,
            paths: [...next],
            now: Date.now()
        }))
    }, [update])

    const value = useMemo(() => ({ pinned, updatePinned }), [pinned, updatePinned])

    return (
        <PinnedContext.Provider value={value}>
            {children}
        </PinnedContext.Provider>
    )
}
