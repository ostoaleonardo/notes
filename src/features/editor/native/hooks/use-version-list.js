import { useEffect, useEffectEvent, useMemo, useState } from 'react'

import { useNoteVersions } from '@/shared/hooks/use-note-versions'
import { usePro } from '@/shared/hooks/use-pro'
import { logError } from '@/shared/utils/log-error'

import { FREE_VERSION_HISTORY_LIMIT } from '@/shared/constants/default-values'
import { LOG_MESSAGES } from '@/shared/constants/log-messages'

const NO_VERSIONS = []

export function useVersionList({ location, noteId }) {
    const { pro } = usePro()
    const { getVersions } = useNoteVersions()

    const key = location && noteId ? [location.folderUri, location.folderPath, noteId, pro].join('|') : null
    const [loaded, setLoaded] = useState({ key: null, versions: [] })

    const loadVersions = useEffectEvent((requestKey) => {
        getVersions(location, noteId, pro ? Infinity : FREE_VERSION_HISTORY_LIMIT)
            .catch((error) => {
                logError(LOG_MESSAGES.ERROR_LOADING_VERSIONS, error)
                return []
            })
            .then((result) => setLoaded({ key: requestKey, versions: result }))
    })

    useEffect(() => {
        if (key) loadVersions(key)
    }, [key])

    const loading = !!key && loaded.key !== key
    const versions = key && loaded.key === key ? loaded.versions : NO_VERSIONS

    const ordered = useMemo(() => [...versions].reverse(), [versions])

    return { versions: ordered, loading }
}
