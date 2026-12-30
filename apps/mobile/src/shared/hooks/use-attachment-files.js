import { useCallback } from 'react'

import { useFileStorage } from './use-file-storage'
import { useFolders } from './use-folders'
import { getAttachmentListing } from '@/shared/utils/media-index'

export const useAttachmentFiles = () => {
    const { activeRepository } = useFolders()
    const { scanAttachments } = useFileStorage()

    return useCallback(async () => {
        const { files } = await getAttachmentListing(activeRepository.id, scanAttachments)

        return files
    }, [activeRepository, scanAttachments])
}
