import { useCallback } from 'react'
import { randomUUID } from 'expo-crypto'

import { getDefaultTemplates } from '@/shared/utils/default-templates'
import { joinPath } from '@/shared/utils/note-path'
import { ROOT_FOLDER_PATH } from '@/shared/utils/folder-paths'
import { TEMPLATES_FOLDER_NAME } from '@/shared/constants/file-storage'

const scanFolderTree = async (rootPath, parentPath, scanSubdirectories) => {
    const subdirectories = await scanSubdirectories(rootPath, parentPath)

    const scanned = await Promise.all(subdirectories.map(async (subdirectory) => {
        const path = joinPath(parentPath, subdirectory.name)

        return [
            { path },
            ...await scanFolderTree(rootPath, path, scanSubdirectories)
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

    const seedTemplates = useCallback((rootPath) => {
        ensureFolder(rootPath, TEMPLATES_FOLDER_NAME)

        getDefaultTemplates().forEach(({ filename, content }) => {
            if (!fileExists(rootPath, TEMPLATES_FOLDER_NAME, filename)) {
                writeNoteFile(rootPath, TEMPLATES_FOLDER_NAME, filename, content)
            }
        })
    }, [fileExists, writeNoteFile, ensureFolder])

    const buildRepository = useCallback((directory, seedTemplatesFolder = true) => {
        if (seedTemplatesFolder) seedTemplates(directory.rootPath)

        return {
            id: randomUUID(),
            rootPath: directory.rootPath,
            name: directory.name,
            createdAt: Date.now()
        }
    }, [seedTemplates])

    const scanFolderEntries = useCallback(
        (rootPath) => scanFolderTree(rootPath, ROOT_FOLDER_PATH, scanSubdirectories),
        [scanSubdirectories]
    )

    return { seedTemplates, buildRepository, scanFolderEntries }
}
