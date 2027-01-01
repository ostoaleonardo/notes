import { useCallback } from 'react'

import { useFileStorage } from '@/shared/hooks/use-file-storage'
import { useFolders } from '@/shared/hooks/use-folders'
import { getAttachmentIndex } from '@/shared/utils/media-index'

export const useFileFinder = () => {
    const { activeRepository } = useFolders()
    const { refreshAttachments, resolveFiles } = useFileStorage()

    return useCallback(async (notePath, names) => {
        await getAttachmentIndex(activeRepository.id, refreshAttachments)

        return resolveFiles(activeRepository.id, notePath, names)
    }, [activeRepository, refreshAttachments, resolveFiles])
}
