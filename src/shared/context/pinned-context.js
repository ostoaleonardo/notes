import { createContext, useCallback, useMemo } from 'react'

import { useRepositoryStateFile } from '@/shared/hooks/use-repository-state-file'
import { pinnedPathsFromItems, pinnedItemsFromPaths } from '@/shared/utils/pinned-items'
import { rewritePinnedItems } from '@/shared/utils/rewrite-paths'

import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { STATE_FILES } from '@/shared/constants/repository-state'

export const PinnedContext = createContext()

const FALLBACK = []
const parseItems = (data) => (Array.isArray(data) ? data : FALLBACK)
const serializeItems = (items) => items

export const PinnedProvider = ({ children }) => {
    const { model: items, update } = useRepositoryStateFile({
        file: STATE_FILES.PINNED,
        fallback: FALLBACK,
        parse: parseItems,
        serialize: serializeItems,
        readError: LOG_MESSAGES.ERROR_READING_PINNED,
        saveError: LOG_MESSAGES.ERROR_SAVING_PINNED
    })

    const pinned = useMemo(() => pinnedPathsFromItems(items), [items])

    const updatePinned = useCallback((next) => {
        update((current) => pinnedItemsFromPaths({
            items: current,
            previousPaths: pinnedPathsFromItems(current),
            nextPaths: next,
            now: Date.now()
        }))
    }, [update])

    const renamePaths = useCallback((from, to) => {
        update((current) => rewritePinnedItems(current, from, to))
    }, [update])

    const value = useMemo(
        () => ({ pinned, updatePinned, renamePaths }),
        [pinned, updatePinned, renamePaths]
    )

    return (
        <PinnedContext.Provider value={value}>
            {children}
        </PinnedContext.Provider>
    )
}
