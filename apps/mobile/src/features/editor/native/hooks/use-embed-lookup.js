import { useRef } from 'react'

import { useMediaFinder } from './use-media-finder'
import { useFolders } from '@/shared/hooks/use-folders'
import { useNotes } from '@/shared/hooks/use-notes'
import { usePdfEmbed } from './use-pdf-embed'
import { useStableCallback } from './use-stable-callback'
import { resolveEmbedMedia } from '@/features/editor/native/utils/embed-media-resolver'
import { loadEmbedNotes } from '@/features/editor/native/utils/note-embeds'
import { resolveLocalUrls } from '@/features/editor/native/utils/local-url-resolver'
import { resolveUrl } from '@/features/editor/native/utils/resolve-url'

export function useEmbedLookup(selfId) {
    const pdf = usePdfEmbed()
    const loadMediaFinder = useMediaFinder()
    const { notes } = useNotes()
    const { activeRepository } = useFolders()

    const mediaCacheRef = useRef(new Map())
    const localCacheRef = useRef(new Map())

    const onResolveMedia = useStableCallback((names, notePath) => resolveEmbedMedia({
        names,
        pdf,
        loadMediaFinder: () => loadMediaFinder(notePath || selfId),
        resolveUrl,
        cache: mediaCacheRef.current
    }))

    const onResolveLocalUrls = useStableCallback((urls) => resolveLocalUrls({
        urls,
        resolveUrl,
        cache: localCacheRef.current
    }))

    const onLoadEmbeds = useStableCallback(async (targets) => (
        loadEmbedNotes(targets, {
            notes,
            repositoryId: activeRepository.id,
            selfPath: selfId
        })
    ))

    return { onResolveMedia, onResolveLocalUrls, onLoadEmbeds }
}
