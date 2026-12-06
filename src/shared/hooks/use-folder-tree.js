import { useCallback, useMemo } from 'react'

import { ROOT_FOLDER_PATH, buildRepositoryFolders, getDescendantFolders } from '@/shared/utils/folder-paths'

export function useFolderTree({ repositories, activeRepository, folderEntries }) {
    const folders = useMemo(() => (
        activeRepository
            ? buildRepositoryFolders(activeRepository, folderEntries[activeRepository.id] ?? [])
            : []
    ), [activeRepository, folderEntries])

    const getRepositoryFolders = useCallback((repositoryId) => {
        const repository = repositories.find((item) => item.id === repositoryId)
        if (!repository) return []

        return getDescendantFolders(
            buildRepositoryFolders(repository, folderEntries[repositoryId] ?? []),
            ROOT_FOLDER_PATH
        )
    }, [repositories, folderEntries])

    return { folders, getRepositoryFolders }
}
