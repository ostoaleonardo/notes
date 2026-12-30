import { useMemo } from 'react'

import { useLatestRef } from '@notes/shared/hooks/use-latest-ref'

import { useFileStorage } from './use-file-storage'
import { useSettings } from './use-settings'
import { historySettingsFrom } from '@/shared/utils/history-settings'
import { commitNoteVersion, loadNoteVersions } from '@/shared/utils/note-versions'

export function useNoteVersions() {
    const fileStorage = useFileStorage()
    const { values } = useSettings()
    const valuesRef = useLatestRef(values)

    return useMemo(() => ({
        getVersions: (location, filename, limit) => (
            loadNoteVersions(fileStorage, location, filename, limit)
        ),
        commitVersion: (location, filename, title, content) => (
            commitNoteVersion(
                fileStorage,
                location,
                filename,
                title,
                content,
                historySettingsFrom(valuesRef.current)
            )
        )
    }), [fileStorage, valuesRef])
}
