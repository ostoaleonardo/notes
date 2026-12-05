import { useMemo } from 'react'

import { useFolders } from './use-folders'
import { useRepositorySettings } from './use-repository-settings'
import { buildFolderIdByPath } from '@/shared/utils/note-ids'
import { resolveDefaultNoteFolder } from '@/shared/utils/default-note-folder'

export function useDefaultNoteFolder() {
    const { activeFolder, activeFolderTree } = useFolders()
    const { settings } = useRepositorySettings()

    const folderIdByPath = useMemo(() => buildFolderIdByPath(activeFolderTree), [activeFolderTree])

    return useMemo(() => {
        if (!activeFolder) return ''

        return resolveDefaultNoteFolder({ settings, activeFolder, folderIdByPath })
    }, [settings, activeFolder, folderIdByPath])
}
