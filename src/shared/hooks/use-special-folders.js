import { useCallback } from 'react'

import { resolveAttachmentTarget } from '@/shared/utils/attachments'
import { withBusy } from '@/shared/utils/with-busy'
import { IMAGES_FOLDER_NAME, TEMPLATES_FOLDER_NAME } from '@/shared/constants/file-storage'

export function useSpecialFolders({ busyRef, fileStorage, seedTemplates }) {
    const { folderExists, ensureFolder } = fileStorage

    const ensureTemplatesFolder = useCallback(async (repository) => {
        if (folderExists(repository.uri, TEMPLATES_FOLDER_NAME)) return

        return withBusy(busyRef, async () => seedTemplates(repository.uri))
    }, [folderExists, seedTemplates, busyRef])

    const ensureImagesFolder = useCallback((repository) => (
        ensureFolder(repository.uri, IMAGES_FOLDER_NAME).uri
    ), [ensureFolder])

    const ensureAttachmentsFolder = useCallback((repository, folder, settings) => {
        const path = resolveAttachmentTarget(settings, folder.path)

        return ensureFolder(repository.uri, path).uri
    }, [ensureFolder])

    return { ensureTemplatesFolder, ensureImagesFolder, ensureAttachmentsFolder }
}
