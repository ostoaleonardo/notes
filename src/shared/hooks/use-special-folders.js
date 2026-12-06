import { useCallback } from 'react'

import { resolveAttachmentTarget } from '@/shared/utils/attachments'
import { withBusy } from '@/shared/utils/with-busy'
import { TEMPLATES_FOLDER_NAME } from '@/shared/constants/file-storage'

export function useSpecialFolders({ busyRef, fileStorage, seedTemplates }) {
    const {
        createSubdirectory,
        findDirectory,
        getOrCreateTemplatesFolder,
        getOrCreateImagesFolder
    } = fileStorage

    const ensureTemplatesFolder = useCallback(async (repository) => {
        const existing = findDirectory(repository.uri, TEMPLATES_FOLDER_NAME)
        if (existing) return existing.uri

        return withBusy(busyRef, async () => {
            const templatesDirectory = getOrCreateTemplatesFolder(repository.uri)
            seedTemplates(templatesDirectory.uri)

            return templatesDirectory.uri
        })
    }, [findDirectory, getOrCreateTemplatesFolder, seedTemplates, busyRef])

    const ensureImagesFolder = useCallback((repository) => (
        getOrCreateImagesFolder(repository.uri).uri
    ), [getOrCreateImagesFolder])

    const ensureAttachmentsFolder = useCallback((repository, folder, settings) => {
        const { parentUri, folderName } = resolveAttachmentTarget(settings, {
            rootUri: repository.uri,
            noteFolderUri: folder.uri
        })

        if (!folderName) return parentUri

        return (findDirectory(parentUri, folderName) || createSubdirectory(parentUri, folderName)).uri
    }, [findDirectory, createSubdirectory])

    return { ensureTemplatesFolder, ensureImagesFolder, ensureAttachmentsFolder }
}
