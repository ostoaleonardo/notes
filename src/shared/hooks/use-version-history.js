import { useCallback, useEffect, useEffectEvent } from 'react'

import { useLatestRef } from '@/ui/hooks/use-latest-ref'
import { useNoteVersions } from './use-note-versions'
import { useStorage } from './use-storage'
import { DEFAULT_HISTORY_SETTINGS, readHistorySettings } from '@/shared/utils/history-settings'
import { openVersionHistory } from '@/shared/utils/version-history-session'
import { logError } from '@/shared/utils/log-error'

import { VERSION_UNMOUNT_COMMIT_DELAY } from '@/shared/constants/default-values'
import { LOG_MESSAGES } from '@/shared/constants/log-messages'

export function useVersionHistory({ location, latestContent, onRestore }) {
    const { commitVersion } = useNoteVersions()
    const { getItem } = useStorage()

    const folderUri = location?.folderUri

    const commitSnapshot = useEffectEvent(({ noteId, title, content }) => {
        if (!noteId) return

        commitVersion(location, noteId, title, content)
    })

    const commitLatest = useEffectEvent(() => commitSnapshot(latestContent.current))

    const commitOnLeave = useEffectEvent(() => {
        const snapshot = latestContent.current

        setTimeout(() => commitSnapshot(snapshot), VERSION_UNMOUNT_COMMIT_DELAY)
    })

    useEffect(() => {
        if (!folderUri) return

        return () => commitOnLeave()
    }, [folderUri])

    useEffect(() => {
        if (!folderUri) return

        let interval = null
        let cancelled = false

        readHistorySettings(getItem)
            .catch((error) => {
                logError(LOG_MESSAGES.ERROR_READING_SETTING, error)
                return DEFAULT_HISTORY_SETTINGS
            })
            .then(({ intervalMs }) => {
                if (!cancelled) interval = setInterval(() => commitLatest(), intervalMs)
            })

        return () => {
            cancelled = true
            clearInterval(interval)
        }
    }, [folderUri, getItem])

    const onRestoreRef = useLatestRef(onRestore)

    const onOpen = useCallback(() => {
        openVersionHistory({
            location,
            noteId: latestContent.current.noteId,
            contentRef: latestContent,
            onRestore: (version) => onRestoreRef.current?.(version)
        })
    }, [location, latestContent, onRestoreRef])

    return { onOpen }
}
