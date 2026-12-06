import { useCallback } from 'react'
import { randomUUID } from 'expo-crypto'

import { getDefaultTemplates } from '@/shared/utils/default-templates'
import { joinPath } from '@/shared/utils/note-path'
import { ROOT_FOLDER_PATH } from '@/shared/utils/folder-paths'

const scanFolderTree = async (rootUri, parentPath, scanSubdirectories) => {
    const subdirectories = await scanSubdirectories(rootUri, parentPath)

    const scanned = await Promise.all(subdirectories.map(async (subdirectory) => {
        const path = joinPath(parentPath, subdirectory.name)

        return [
            { path, uri: subdirectory.uri },
            ...await scanFolderTree(rootUri, path, scanSubdirectories)
        ]
    }))

    return scanned.flat()
}

export function useFolderTreeOps({ fileStorage }) {
    const {
        fileExists,
        scanSubdirectories,
        writeNoteFile,
        getOrCreateTemplatesFolder
    } = fileStorage

    const seedTemplates = useCallback((templatesUri) => {
        getDefaultTemplates().forEach(({ filename, content }) => {
            if (!fileExists(templatesUri, filename)) writeNoteFile(templatesUri, filename, content)
        })
    }, [fileExists, writeNoteFile])

    const buildRepository = useCallback((directory, seedTemplatesFolder = true) => {
        if (seedTemplatesFolder) seedTemplates(getOrCreateTemplatesFolder(directory.uri).uri)

        return {
            id: randomUUID(),
            uri: directory.uri,
            name: directory.name,
            createdAt: Date.now()
        }
    }, [getOrCreateTemplatesFolder, seedTemplates])

    const scanFolderEntries = useCallback(
        (rootUri) => scanFolderTree(rootUri, ROOT_FOLDER_PATH, scanSubdirectories),
        [scanSubdirectories]
    )

    return { seedTemplates, buildRepository, scanFolderEntries }
}
