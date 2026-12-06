import { useCallback } from 'react'

import { resolveAttachmentTarget } from '@/shared/utils/attachments'
import { withBusy } from '@/shared/utils/with-busy'
import { TEMPLATES_FOLDER_NAME } from '@/shared/constants/file-storage'

export function useSpecialFolders({ busyRef, fileStorage, seedTemplates }) {
    const { folderExists, ensureFolder } = fileStorage

    const ensureTemplatesFolder = useCallback(async (repository) => {
        if (folderExists(repository.rootPath, TEMPLATES_FOLDER_NAME)) return

        return withBusy(busyRef, async () => seedTemplates(repository.rootPath))
    }, [folderExists, seedTemplates, busyRef])

    const ensureAttachmentsFolder = useCallback((repository, folderPath, settings) => {
        const path = resolveAttachmentTarget(settings, folderPath)

        ensureFolder(repository.rootPath, path)

        return path
    }, [ensureFolder])

    return { ensureTemplatesFolder, ensureAttachmentsFolder }
}
