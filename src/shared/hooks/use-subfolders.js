import { useCallback } from 'react'

import { ROOT_FOLDER_PATH, parentFolderPath } from '@/shared/utils/folder-paths'
import { joinPath } from '@/shared/utils/note-path'
import { sanitizeFilename } from '@/shared/utils/note-filename'
import { withBusy } from '@/shared/utils/with-busy'
import { logError } from '@/shared/utils/log-error'
import { FREE_SUBFOLDERS_PER_REPOSITORY } from '@/shared/constants/default-values'
import { REPOSITORY_RESULTS } from '@/shared/constants/repository-results'
import { LOG_MESSAGES } from '@/shared/constants/log-messages'

export function useSubfolders({
    folders,
    activeRepository,
    folderEntries,
    pro,
    busyRef,
    fileStorage,
    persistFolderEntries,
    scanFolderEntries
}) {
    const { createFolder, renameFolder: renameFolderFiles } = fileStorage

    const canAddSubfolder = useCallback((parentPath) => {
        if (pro) return true
        if (parentPath !== ROOT_FOLDER_PATH) return false

        const siblingCount = folders.filter((folder) => folder.parentPath === parentPath).length
        return siblingCount < FREE_SUBFOLDERS_PER_REPOSITORY
    }, [pro, folders])

    const addSubfolder = useCallback(async (parentPath, name) => {
        if (!canAddSubfolder(parentPath)) return REPOSITORY_RESULTS.PRO_REQUIRED

        const parent = folders.find((folder) => folder.path === parentPath)
        if (!parent) return null

        return withBusy(busyRef, async () => {
            const folderName = sanitizeFilename(name, '')
            const path = joinPath(parentPath, folderName)
            const entry = { path }

            createFolder(activeRepository.id, path)

            await persistFolderEntries({
                ...folderEntries,
                [activeRepository.id]: [...(folderEntries[activeRepository.id] ?? []), entry]
            })

            return { ...entry, name: folderName }
        })
    }, [
        folders,
        activeRepository,
        folderEntries,
        canAddSubfolder,
        createFolder,
        persistFolderEntries,
        busyRef
    ])

    const ensureSubfolders = useCallback(async (basePath, names) => {
        const base = folders.find((folder) => folder.path === basePath)
        if (!base || names.length === 0) return basePath

        return withBusy(busyRef, async () => {
            const added = []
            let current = basePath

            try {
                for (const name of names) {
                    const path = joinPath(current, sanitizeFilename(name, ''))
                    const known = folders.some((folder) => folder.path === path)
                        || added.some((entry) => entry.path === path)

                    if (!known) {
                        if (!canAddSubfolder(current)) break

                        createFolder(activeRepository.id, path)
                        added.push({ path })
                    }

                    current = path
                }
            } finally {
                if (added.length > 0) {
                    await persistFolderEntries({
                        ...folderEntries,
                        [activeRepository.id]: [
                            ...(folderEntries[activeRepository.id] ?? []),
                            ...added
                        ]
                    })
                }
            }

            return current
        })
    }, [
        folders,
        activeRepository,
        folderEntries,
        canAddSubfolder,
        createFolder,
        persistFolderEntries,
        busyRef
    ])

    const renameFolder = useCallback(async (path, name) => {
        const folder = folders.find((item) => item.path === path)
        if (!folder) return null

        return withBusy(busyRef, async () => {
            try {
                const sanitized = sanitizeFilename(name, '')
                const renamed = await renameFolderFiles({
                    repositoryId: activeRepository.id,
                    folderPath: path,
                    newName: sanitized
                })

                await persistFolderEntries({
                    ...folderEntries,
                    [activeRepository.id]: await scanFolderEntries(activeRepository.id)
                })

                return {
                    path: renamed.path,
                    name: sanitized,
                    parentPath: parentFolderPath(renamed.path)
                }
            } catch (error) {
                logError(LOG_MESSAGES.ERROR_RENAMING_REPOSITORY_FOLDER, error)
                return REPOSITORY_RESULTS.ERROR
            }
        })
    }, [
        folders,
        activeRepository,
        folderEntries,
        persistFolderEntries,
        renameFolderFiles,
        scanFolderEntries,
        busyRef
    ])

    return { addSubfolder, ensureSubfolders, renameFolder }
}
