import { useCallback } from 'react'

import { pickRepositoryDirectory } from '@/shared/utils/repository-picker'
import { withBusy } from '@/shared/utils/with-busy'
import { yieldToUi } from '@/shared/utils/yield-to-ui'
import { attempt } from '@/shared/utils/attempt'
import { sanitizeFilename } from '@/shared/utils/note-filename'
import { ROOT_FOLDER_PATH, isFolderWithin } from '@/shared/utils/folder-paths'
import { REPOSITORY_RESULTS } from '@/shared/constants/repository-results'
import { PICKER_ERROR_CODES } from '@/shared/constants/picker-errors'
import { LOG_MESSAGES } from '@/shared/constants/log-messages'

const isPickerCancelled = (error) => error.code === PICKER_ERROR_CODES.CANCELLED
const isUnsupportedLocation = (error) => error.code === PICKER_ERROR_CODES.UNSUPPORTED_LOCATION

export function useRepositoryList({
    repositories,
    folderEntries,
    activeRepositoryId,
    busyRef,
    fileStorage,
    seedWelcomeNote,
    setPendingWelcomeNoteId,
    persistRepositories,
    persistFolderEntries,
    persistActiveRepository,
    buildRepository,
    scanFolderEntries
}) {
    const {
        deleteFolder: deleteFolderFiles,
        removeFolder: removeFolderFiles,
        deleteFolderIndex,
        renameRepositoryDirectory,
        isStorageRoot
    } = fileStorage

    const addRepository = useCallback((onPicked) => withBusy(busyRef, async () => {
        const { value, error } = await attempt(async () => {
            const directory = await pickRepositoryDirectory()
            onPicked?.()
            await yieldToUi()

            if (repositories.some((repository) => repository.rootPath === directory.rootPath)) {
                return REPOSITORY_RESULTS.DUPLICATE
            }

            const repository = buildRepository(directory)
            const entries = await scanFolderEntries(repository.id)
            const welcomeNotePath = await seedWelcomeNote(repository.id)
            if (welcomeNotePath) setPendingWelcomeNoteId(welcomeNotePath)

            await persistRepositories([...repositories, repository])
            await persistFolderEntries({ ...folderEntries, [repository.id]: entries })
            if (!activeRepositoryId) await persistActiveRepository(repository.id)

            return { ...repository, welcomeNotePath }
        }, {
            log: LOG_MESSAGES.ERROR_PICKING_REPOSITORY,
            expected: (failure) => isPickerCancelled(failure) || isUnsupportedLocation(failure)
        })

        if (error) {
            if (isPickerCancelled(error)) return null
            if (isUnsupportedLocation(error)) return REPOSITORY_RESULTS.UNSUPPORTED

            return REPOSITORY_RESULTS.ERROR
        }

        return value
    }), [
        repositories,
        folderEntries,
        activeRepositoryId,
        buildRepository,
        scanFolderEntries,
        seedWelcomeNote,
        setPendingWelcomeNoteId,
        persistRepositories,
        persistFolderEntries,
        persistActiveRepository,
        busyRef
    ])

    const clearPendingWelcomeNote = useCallback(() => {
        setPendingWelcomeNoteId(null)
    }, [setPendingWelcomeNoteId])

    const renameRepository = useCallback((id, name) => withBusy(busyRef, async () => {
        const repository = repositories.find((item) => item.id === id)
        if (!repository) return null

        const folderName = sanitizeFilename(name, '')
        if (!folderName) return REPOSITORY_RESULTS.ERROR

        const persistRenamed = (renamed) => persistRepositories(
            repositories.map((item) => (item.id === id ? renamed : item))
        )

        if (isStorageRoot(repository.rootPath)) {
            const renamed = { ...repository, name: folderName }
            await persistRenamed(renamed)

            return renamed
        }

        if (folderName === repository.name) return repository

        const { value: rootPath, error } = await attempt(
            () => renameRepositoryDirectory(id, folderName),
            { log: LOG_MESSAGES.ERROR_RENAMING_REPOSITORY }
        )

        if (error) return REPOSITORY_RESULTS.ERROR

        const renamed = { ...repository, rootPath, name: folderName }
        const { error: persistError } = await attempt(
            () => persistRenamed(renamed),
            { log: LOG_MESSAGES.ERROR_RENAMING_REPOSITORY }
        )

        if (persistError) {
            await attempt(() => renameRepositoryDirectory(id, repository.name))

            return REPOSITORY_RESULTS.ERROR
        }

        return renamed
    }), [repositories, persistRepositories, renameRepositoryDirectory, isStorageRoot, busyRef])

    const forgetRepositoryById = useCallback(async (id) => {
        const remaining = repositories.filter((repository) => repository.id !== id)
        const remainingEntries = Object.fromEntries(
            Object.entries(folderEntries).filter(([repositoryId]) => repositoryId !== id)
        )

        await persistRepositories(remaining)
        await persistFolderEntries(remainingEntries)
        deleteFolderIndex(id, '')

        if (id === activeRepositoryId) await persistActiveRepository(remaining[0]?.id || '')
    }, [
        repositories,
        folderEntries,
        activeRepositoryId,
        persistRepositories,
        persistFolderEntries,
        persistActiveRepository,
        deleteFolderIndex
    ])

    const forgetRepository = useCallback(async (id) => {
        if (!repositories.some((repository) => repository.id === id)) return

        return withBusy(busyRef, () => forgetRepositoryById(id))
    }, [repositories, forgetRepositoryById, busyRef])

    const deleteRepository = useCallback(async (id) => {
        const repository = repositories.find((item) => item.id === id)
        if (!repository) return null

        if (id === activeRepositoryId) return REPOSITORY_RESULTS.ACTIVE

        return withBusy(busyRef, async () => {
            const { error } = await attempt(
                () => deleteFolderFiles(repository.id, ROOT_FOLDER_PATH),
                { log: LOG_MESSAGES.ERROR_DELETING_FOLDER }
            )

            if (error) return REPOSITORY_RESULTS.ERROR

            await forgetRepositoryById(id)

            return repository
        })
    }, [repositories, activeRepositoryId, deleteFolderFiles, forgetRepositoryById, busyRef])

    const deleteFolder = useCallback(async (path) => {
        const repository = repositories.find((item) => item.id === activeRepositoryId)
        const entries = folderEntries[activeRepositoryId] ?? []
        const folder = entries.find((entry) => entry.path === path)
        if (!repository || !folder) return null

        return withBusy(busyRef, async () => {
            const { error } = await attempt(() => removeFolderFiles({
                repositoryId: repository.id,
                folderPath: path,
                dropVersions: true
            }), { log: LOG_MESSAGES.ERROR_DELETING_FOLDER })

            if (error) return REPOSITORY_RESULTS.ERROR

            const removed = entries.filter((entry) => isFolderWithin(entry.path, path))
            const kept = entries.filter((entry) => !isFolderWithin(entry.path, path))

            await persistFolderEntries({ ...folderEntries, [repository.id]: kept })
            removed.forEach((entry) => deleteFolderIndex(repository.id, entry.path))

            return folder
        })
    }, [
        repositories,
        folderEntries,
        activeRepositoryId,
        removeFolderFiles,
        persistFolderEntries,
        deleteFolderIndex,
        busyRef
    ])

    const setActiveRepository = useCallback((id) => {
        persistActiveRepository(id)
    }, [persistActiveRepository])

    return {
        addRepository,
        clearPendingWelcomeNote,
        renameRepository,
        forgetRepository,
        deleteRepository,
        deleteFolder,
        setActiveRepository
    }
}
