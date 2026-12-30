import { useCallback } from 'react'

import { getDefaultTemplates } from '@/shared/utils/default-templates'
import { repositoryEngine } from '@/shared/utils/repository-engine'
import { folderNameOf } from '@/shared/utils/folder-paths'
import { TEMPLATES_FOLDER_NAME } from '@/shared/constants/file-storage'

export function useFolderTreeOps({ fileStorage }) {
    const {
        fileExists,
        scanFolderTree,
        writeNoteFile,
        ensureFolder
    } = fileStorage

    const seedTemplates = useCallback((repositoryId) => {
        ensureFolder(repositoryId, TEMPLATES_FOLDER_NAME)

        getDefaultTemplates().forEach(({ filename, content }) => {
            if (!fileExists(repositoryId, TEMPLATES_FOLDER_NAME, filename)) {
                writeNoteFile(repositoryId, TEMPLATES_FOLDER_NAME, filename, content)
            }
        })
    }, [fileExists, writeNoteFile, ensureFolder])

    const buildRepository = useCallback((directory, seedTemplatesFolder = true) => {
        const { id, createdAt } = repositoryEngine.addRepository(directory.rootPath)

        if (seedTemplatesFolder) seedTemplates(id)

        return {
            id,
            rootPath: directory.rootPath,
            name: folderNameOf(directory.rootPath),
            createdAt
        }
    }, [seedTemplates])

    return { seedTemplates, buildRepository, scanFolderEntries: scanFolderTree }
}
