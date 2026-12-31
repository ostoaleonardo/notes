import { useCallback } from 'react'

import { useFileStorage } from '@/shared/hooks/use-file-storage'
import { useFolders } from '@/shared/hooks/use-folders'
import { getAttachmentListing } from '@/shared/utils/media-index'
import { createMediaFinder } from '@/features/editor/native/utils/media-finder'

export const useMediaFinder = () => {
    const { activeRepository } = useFolders()
    const { scanAttachments } = useFileStorage()

    return useCallback(async (notePath) => (
        createMediaFinder(await getAttachmentListing(activeRepository.id, scanAttachments), notePath)
    ), [activeRepository, scanAttachments])
}
