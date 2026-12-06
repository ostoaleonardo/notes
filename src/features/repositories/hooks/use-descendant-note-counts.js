import { useEffect, useRef, useState } from 'react'

import { getFolderNoteCount } from '@/shared/utils/folder-note-counts'
import { logError } from '@/shared/utils/log-error'

import { REPOSITORY_COUNT_BATCH } from '@/features/repositories/constants/repository-counts'
import { LOG_MESSAGES } from '@/shared/constants/log-messages'

export function useDescendantNoteCounts(repositoryId, descendants, scanMarkdownFiles, enabled) {
    const cache = useRef({})
    const [counts, setCounts] = useState({})
    const [pending, setPending] = useState(false)

    useEffect(() => {
        if (!enabled) return undefined

        setCounts({ ...cache.current })
        setPending(descendants.length > 0)

        let cancelled = false

        const countAll = async () => {
            for (let index = 0; index < descendants.length; index += REPOSITORY_COUNT_BATCH) {
                const batch = descendants.slice(index, index + REPOSITORY_COUNT_BATCH)

                const batchCounts = await Promise.all(batch.map(({ path }) => (
                    getFolderNoteCount(repositoryId, path, scanMarkdownFiles)
                )))
                if (cancelled) return

                batch.forEach(({ path }, position) => {
                    cache.current[path] = batchCounts[position]
                })
                setCounts({ ...cache.current })
            }

            setPending(false)
        }

        countAll().catch((error) => {
            logError(LOG_MESSAGES.ERROR_COUNTING_FOLDER_NOTES, error)
            if (!cancelled) setPending(false)
        })

        return () => { cancelled = true }
    }, [enabled, repositoryId, descendants, scanMarkdownFiles])

    return { counts, loading: pending && Object.keys(counts).length === 0 }
}
