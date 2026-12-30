import { useMemo } from 'react'

import { useFolders } from './use-folders'
import { useRepositorySettings } from './use-repository-settings'
import { resolveDefaultNoteFolder } from '@/shared/utils/default-note-folder'

export function useDefaultNoteFolder() {
    const { folders } = useFolders()
    const { settings } = useRepositorySettings()

    return useMemo(() => {
        return resolveDefaultNoteFolder({ settings, folders })
    }, [settings, folders])
}
