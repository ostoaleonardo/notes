import { useCallback, useEffect, useEffectEvent } from 'react'

import { useLatestRef } from '@/ui/hooks/use-latest-ref'
import { useNoteVersions } from './use-note-versions'
import { useSettings } from './use-settings'
import { historySettingsFrom } from '@/shared/utils/history-settings'
import { openVersionHistory } from '@/shared/utils/version-history-session'
import { VERSION_UNMOUNT_COMMIT_DELAY } from '@/shared/constants/default-values'

export function useVersionHistory({ location, latestContent, onRestore }) {
    const { commitVersion } = useNoteVersions()
    const { values } = useSettings()
    const { intervalMs } = historySettingsFrom(values)

    const rootPath = location?.rootPath
    const folderPath = location?.folderPath

    const commitSnapshot = useEffectEvent(({ filename, title, content }) => {
        if (!filename) return

        commitVersion(location, filename, title, content)
    })

    const commitLatest = useEffectEvent(() => commitSnapshot(latestContent.current))

    const commitOnLeave = useEffectEvent(() => {
        const snapshot = latestContent.current

        setTimeout(() => commitSnapshot(snapshot), VERSION_UNMOUNT_COMMIT_DELAY)
    })

    useEffect(() => {
        if (!rootPath) return

        return () => commitOnLeave()
    }, [rootPath, folderPath])

    useEffect(() => {
        if (!rootPath) return

        const interval = setInterval(() => commitLatest(), intervalMs)

        return () => clearInterval(interval)
    }, [rootPath, folderPath, intervalMs])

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
