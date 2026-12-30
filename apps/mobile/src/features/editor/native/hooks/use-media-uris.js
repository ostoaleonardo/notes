import { useCallback } from 'react'

import { useFileStorage } from '@/shared/hooks/use-file-storage'
import { useFolders } from '@/shared/hooks/use-folders'
import { getAttachmentListing } from '@/shared/utils/media-index'

export const useMediaUris = () => {
    const { activeRepository } = useFolders()
    const { scanAttachments } = useFileStorage()

    return useCallback(async () => {
        const { media } = await getAttachmentListing(activeRepository.id, scanAttachments)

        return media
    }, [activeRepository, scanAttachments])
}
