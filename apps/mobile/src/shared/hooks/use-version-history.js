import { useCallback, useEffect, useEffectEvent } from 'react'

import { useLatestRef } from '@notes/shared/hooks/use-latest-ref'
import { useNoteVersions } from './use-note-versions'
import { useSettings } from './use-settings'
import { historySettingsFrom } from '@/shared/utils/history-settings'
import { openVersionHistory } from '@/shared/utils/version-history-session'
import { attempt } from '@/shared/utils/attempt'
import { VERSION_UNMOUNT_COMMIT_DELAY } from '@/shared/constants/default-values'
import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'

export function useVersionHistory({ location, latestContent, onRestore }) {
    const { commitVersion } = useNoteVersions()
    const { values } = useSettings()
    const { intervalMs } = historySettingsFrom(values)

    const repositoryId = location?.repositoryId
    const folderPath = location?.folderPath

    const commitSnapshot = useEffectEvent(({ filename, title, content }) => {
        if (!filename) return

        attempt(
            () => commitVersion(location, filename, title, content),
            { log: LOG_MESSAGES.ERROR_COMMITTING_VERSION }
        )
    })

    const commitLatest = useEffectEvent(() => commitSnapshot(latestContent.current))

    const commitOnLeave = useEffectEvent(() => {
        const snapshot = latestContent.current

        setTimeout(() => commitSnapshot(snapshot), VERSION_UNMOUNT_COMMIT_DELAY)
    })

    useEffect(() => {
        if (!repositoryId) return

        return () => commitOnLeave()
    }, [repositoryId, folderPath])

    useEffect(() => {
        if (!repositoryId) return

        const interval = setInterval(() => commitLatest(), intervalMs)

        return () => clearInterval(interval)
    }, [repositoryId, folderPath, intervalMs])

    const onRestoreRef = useLatestRef(onRestore)

    const onOpen = useCallback(() => {
        openVersionHistory({
            location,
            filename: latestContent.current.filename,
            contentRef: latestContent,
            onRestore: (version) => onRestoreRef.current?.(version)
        })
    }, [location, latestContent, onRestoreRef])

    return { onOpen }
}
