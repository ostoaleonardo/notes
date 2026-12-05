import { createContext, useCallback, useMemo } from 'react'

import { useFolders } from '@/shared/hooks/use-folders'
import { useRepositoryStateFile } from '@/shared/hooks/use-repository-state-file'
import { useLatestRef } from '@/ui/hooks/use-latest-ref'
import { pinnedIdsFromItems, pinnedItemsWithIds } from '@/shared/utils/pinned-items'
import { rewritePinnedItems } from '@/shared/utils/rewrite-paths'

import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { STATE_FILES } from '@/shared/constants/repository-state'

export const PinnedContext = createContext()

const FALLBACK = []
const parseItems = (data) => (Array.isArray(data) ? data : FALLBACK)
const serializeItems = (items) => items

export const PinnedProvider = ({ children }) => {
    const { activeFolderTree } = useFolders()
    const treeRef = useLatestRef(activeFolderTree)

    const { model: items, update } = useRepositoryStateFile({
        file: STATE_FILES.PINNED,
        fallback: FALLBACK,
        parse: parseItems,
        serialize: serializeItems,
        readError: LOG_MESSAGES.ERROR_READING_PINNED,
        saveError: LOG_MESSAGES.ERROR_SAVING_PINNED
    })

    const pinned = useMemo(
        () => pinnedIdsFromItems(items, activeFolderTree),
        [items, activeFolderTree]
    )

    const updatePinned = useCallback((next) => {
        update((current) => pinnedItemsWithIds({
            items: current,
            previousIds: pinnedIdsFromItems(current, treeRef.current),
            nextIds: next,
            folders: treeRef.current,
            now: Date.now()
        }))
    }, [update, treeRef])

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
