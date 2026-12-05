import { useMemo } from 'react'

import { useFolders } from './use-folders'
import { useRepositorySettings } from './use-repository-settings'
import { resolveDefaultNoteFolder } from '@/shared/utils/default-note-folder'

export function useDefaultNoteFolder() {
    const { activeFolder, activeFolderTree } = useFolders()
    const { settings } = useRepositorySettings()

    return useMemo(() => {
        if (!activeFolder) return ''

        return resolveDefaultNoteFolder({ settings, activeFolder, tree: activeFolderTree })
    }, [settings, activeFolder, activeFolderTree])
}
