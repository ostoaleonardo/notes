import { useCallback } from 'react'
import { ROOT_FOLDER_PATH } from '@/shared/utils/folder-paths'

import { useLatestRef } from '@/ui/hooks/use-latest-ref'

const scanRepository = async (repository, { folderExists, scanFolderEntries }) => {
    if (!folderExists(repository.id, ROOT_FOLDER_PATH)) return null

    try {
        return await scanFolderEntries(repository.id)
    } catch {
        return []
    }
}

export function useRepositorySync({
    repositories,
    folderEntries,
    activeRepositoryId,
    busyRef,
    folderExists,
    scanFolderEntries,
    deleteFolderIndex,
    persistRepositories,
    persistFolderEntries,
    persistActiveRepository,
    setScanningFolders
}) {
    const stateRef = useLatestRef({ repositories, folderEntries })

    const applyDiskFolders = useCallback(async () => {
        if (busyRef.current) return

        const scans = await Promise.all(repositories.map(async (repository) => ({
            repository,
            entries: await scanRepository(repository, { folderExists, scanFolderEntries })
        })))

        const current = stateRef.current
        if (busyRef.current || current.repositories !== repositories || current.folderEntries !== folderEntries) {
            return
        }

        const surviving = scans.filter(({ entries }) => entries !== null)
        const nextRepositories = surviving.map(({ repository }) => repository)
        const nextEntries = Object.fromEntries(surviving.map(({ repository, entries }) => [repository.id, entries]))

        scans.forEach(({ repository, entries }) => {
            if (entries === null) deleteFolderIndex(repository.id, '')
        })

        if (JSON.stringify(nextEntries) !== JSON.stringify(folderEntries)) {
            scans.forEach(({ repository, entries }) => {
                if (entries === null) return

                const keptPaths = new Set(entries.map((entry) => entry.path))

                const previous = folderEntries[repository.id] ?? []

                previous
                    .filter((entry) => !keptPaths.has(entry.path))
                    .forEach((entry) => deleteFolderIndex(repository.id, entry.path))
            })

            await persistFolderEntries(nextEntries)
        }

        if (nextRepositories.length !== repositories.length) await persistRepositories(nextRepositories)

        if (activeRepositoryId && !nextRepositories.some((repository) => repository.id === activeRepositoryId)) {
            await persistActiveRepository('')
        }
    }, [
        busyRef,
        repositories,
        folderEntries,
        stateRef,
        activeRepositoryId,
        folderExists,
        scanFolderEntries,
        deleteFolderIndex,
        persistRepositories,
        persistFolderEntries,
        persistActiveRepository
    ])

    const reconcileFolders = useCallback(async () => {
        setScanningFolders(true)

        try {
            await applyDiskFolders()
        } finally {
            setScanningFolders(false)
        }
    }, [applyDiskFolders, setScanningFolders])

    return { reconcileFolders }
}
