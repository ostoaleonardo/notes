import { useMemo, useState, useSyncExternalStore } from 'react'

import { useBlockLoader } from './use-block-loader'
import { useFolders } from '@/shared/hooks/use-folders'
import { useNotes } from '@/shared/hooks/use-notes'
import { useNoteEntries } from './use-note-entries'
import { useStableCallback } from './use-stable-callback'
import { getLatestUpdate } from '@/features/editor/native/utils/latest-update'
import { getMediaRevision, subscribeMediaRevision } from '@/shared/utils/media-index'
import { searchNoteEntries } from '@notes/editor/shared/utils/note-entries'
import { resolveLinkDetails, resolveLinkTargets } from '@/features/editor/native/utils/note-link-lookup'

export function useNoteLookup(selfId) {
    const { notes } = useNotes()
    const { activeRepository } = useFolders()
    const entries = useNoteEntries()
    const mediaRevision = useSyncExternalStore(subscribeMediaRevision, getMediaRevision)

    const othersModified = useMemo(() => getLatestUpdate(notes, selfId), [notes, selfId])

    const [tracked, setTracked] = useState({ entries, mediaRevision, othersModified, version: 0 })

    if (
        tracked.entries !== entries
        || tracked.mediaRevision !== mediaRevision
        || tracked.othersModified !== othersModified
    ) {
        setTracked({ entries, mediaRevision, othersModified, version: tracked.version + 1 })
    }

    const onResolveLinks = useStableCallback(async (targets) => (
        resolveLinkTargets(targets, { notes, repositoryId: activeRepository.id })
    ))
    const onResolveLinkDetails = useStableCallback(async (targets) => (
        resolveLinkDetails(targets, { notes, repositoryId: activeRepository.id, selfPath: selfId })
    ))
    const onSearchNotes = useStableCallback(async (query) => searchNoteEntries(entries, query))
    const onLoadBlocks = useBlockLoader(selfId)

    return {
        linkVersion: tracked.version,
        onResolveLinks,
        onResolveLinkDetails,
        onSearchNotes,
        onLoadBlocks
    }
}
