import { useCallback } from 'react'
import { randomUUID } from 'expo-crypto'

import { getDefaultTemplates } from '@/shared/utils/default-templates'
import { repositoryEngine } from '@/shared/utils/repository-engine'
import { joinPath } from '@/shared/utils/note-path'
import { ROOT_FOLDER_PATH } from '@/shared/utils/folder-paths'
import { TEMPLATES_FOLDER_NAME } from '@/shared/constants/file-storage'

const scanFolderTree = async (repositoryId, parentPath, scanSubdirectories) => {
    const subdirectories = await scanSubdirectories(repositoryId, parentPath)

    const scanned = await Promise.all(subdirectories.map(async (subdirectory) => {
        const path = joinPath(parentPath, subdirectory.name)

        return [
            { path },
            ...await scanFolderTree(repositoryId, path, scanSubdirectories)
        ]
    }))

    return scanned.flat()
}

export function useFolderTreeOps({ fileStorage }) {
    const {
        fileExists,
        scanSubdirectories,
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
        const id = randomUUID()
        repositoryEngine.openRepository(id, directory.rootPath)

        if (seedTemplatesFolder) seedTemplates(id)

        return {
            id,
            rootPath: directory.rootPath,
            name: directory.name,
            createdAt: Date.now()
        }
    }, [seedTemplates])

    const scanFolderEntries = useCallback(
        (repositoryId) => scanFolderTree(repositoryId, ROOT_FOLDER_PATH, scanSubdirectories),
        [scanSubdirectories]
    )

    return { seedTemplates, buildRepository, scanFolderEntries }
}
