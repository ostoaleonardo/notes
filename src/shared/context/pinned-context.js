import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { useFileStorage } from '@/shared/hooks/use-file-storage'
import { useFolders } from '@/shared/hooks/use-folders'
import { useLatestRef } from '@/ui/hooks/use-latest-ref'
import { logError } from '@/shared/utils/log-error'
import { pinnedIdsFromItems, pinnedItemsWithIds } from '@/shared/utils/pinned-items'

import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { STATE_FILES } from '@/shared/constants/repository-state'

export const PinnedContext = createContext()

const EMPTY_STATE = { rootUri: null, items: [] }

export const PinnedProvider = ({ children }) => {
    const { activeFolderTree } = useFolders()
    const { readState, writeState } = useFileStorage()

    const [stored, setStored] = useState(EMPTY_STATE)
    const storedRef = useRef(EMPTY_STATE)
    const writeQueueRef = useRef(Promise.resolve())

    const rootUri = activeFolderTree[0]?.uri ?? null
    const items = stored.rootUri === rootUri ? stored.items : EMPTY_STATE.items

    const commit = useCallback((next) => {
        storedRef.current = next
        setStored(next)
    }, [])

    useEffect(() => {
        if (!rootUri) return

        let cancelled = false

        readState(rootUri, STATE_FILES.PINNED, [])
            .then((loaded) => {
                if (cancelled) return
                commit({ rootUri, items: Array.isArray(loaded) ? loaded : [] })
            })
            .catch((error) => logError(LOG_MESSAGES.ERROR_READING_PINNED, error))

        return () => {
            cancelled = true
        }
    }, [rootUri, readState, commit])

    const pinned = useMemo(
        () => pinnedIdsFromItems(items, activeFolderTree),
        [items, activeFolderTree]
    )

    const treeRef = useLatestRef(activeFolderTree)
    const rootUriRef = useLatestRef(rootUri)

    const updatePinned = useCallback((next) => {
        const current = storedRef.current
        if (!current.rootUri || current.rootUri !== rootUriRef.current) return

        const nextItems = pinnedItemsWithIds({
            items: current.items,
            previousIds: pinnedIdsFromItems(current.items, treeRef.current),
            nextIds: next,
            folders: treeRef.current,
            now: Date.now()
        })

        commit({ rootUri: current.rootUri, items: nextItems })

        writeQueueRef.current = writeQueueRef.current
            .then(() => writeState(current.rootUri, STATE_FILES.PINNED, nextItems))
            .catch((error) => logError(LOG_MESSAGES.ERROR_SAVING_PINNED, error))
    }, [commit, treeRef, rootUriRef, writeState])

    const value = useMemo(
        () => ({ pinned, updatePinned }),
        [pinned, updatePinned]
    )

    return (
        <PinnedContext.Provider value={value}>
            {children}
        </PinnedContext.Provider>
    )
}
