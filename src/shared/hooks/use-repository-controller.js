import { useCallback, useContext, useMemo } from 'react'

import { useStorage } from './use-storage'
import { useFileStorage } from './use-file-storage'
import { usePro } from './use-pro'
import { useWelcomeNote } from './use-welcome-note'
import { useFolderTree } from './use-folder-tree'
import { useFolderTreeOps } from './use-folder-tree-ops'
import { useRepositoryList } from './use-repository-list'
import { useSubfolders } from './use-subfolders'
import { useSpecialFolders } from './use-special-folders'
import { useRepositorySync } from './use-repository-sync'
import { RepositoryStateContext } from '@/shared/context/repository-state-context'

import { serializeRepositories } from '@/shared/utils/repository-storage'

import { STORAGE_KEYS } from '@/shared/constants/storage-keys'

export function useRepositoryController() {
    const { setItem } = useStorage()
    const { pro } = usePro()
    const { seedWelcomeNote } = useWelcomeNote()
    const fileStorage = useFileStorage()

    const {
        repositories,
        setRepositories,
        folderEntries,
        setFolderEntries,
        activeRepositoryId,
        setActiveRepositoryId,
        loading,
        scanningFolders,
        setScanningFolders,
        pendingWelcomeNoteId,
        setPendingWelcomeNoteId,
        busyRef
    } = useContext(RepositoryStateContext)

    const activeRepository = useMemo(
        () => repositories.find((repository) => repository.id === activeRepositoryId) || null,
        [repositories, activeRepositoryId]
    )

    const persistRepositories = useCallback(async (list) => {
        setRepositories(list)
        await setItem(STORAGE_KEYS.REPOSITORIES, serializeRepositories(list))
    }, [setRepositories, setItem])

    const persistFolderEntries = useCallback(async (entries) => {
        setFolderEntries(entries)
        await setItem(STORAGE_KEYS.FOLDER_PATHS, JSON.stringify(entries))
    }, [setFolderEntries, setItem])

    const persistActiveRepository = useCallback(async (id) => {
        setActiveRepositoryId(id)
        await setItem(STORAGE_KEYS.ACTIVE_REPOSITORY, id)
    }, [setActiveRepositoryId, setItem])

    const tree = useFolderTree({ repositories, activeRepository, folderEntries })
    const treeOps = useFolderTreeOps({ fileStorage })

    const list = useRepositoryList({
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
        buildRepository: treeOps.buildRepository,
        scanFolderEntries: treeOps.scanFolderEntries
    })

    const subfolders = useSubfolders({
        folders: tree.folders,
        activeRepository,
        folderEntries,
        pro,
        busyRef,
        fileStorage,
        persistFolderEntries,
        scanFolderEntries: treeOps.scanFolderEntries
    })

    const special = useSpecialFolders({
        busyRef,
        fileStorage,
        seedTemplates: treeOps.seedTemplates
    })

    const { reconcileFolders } = useRepositorySync({
        repositories,
        folderEntries,
        activeRepositoryId,
        busyRef,
        folderExists: fileStorage.folderExists,
        scanFolderEntries: treeOps.scanFolderEntries,
        deleteFolderIndex: fileStorage.deleteFolderIndex,
        persistRepositories,
        persistFolderEntries,
        persistActiveRepository,
        setScanningFolders
    })

    return useMemo(() => ({
        repositories,
        folders: tree.folders,
        activeRepository,
        activeRepositoryId,
        loading,
        scanningFolders,
        pendingWelcomeNoteId,
        clearPendingWelcomeNote: list.clearPendingWelcomeNote,
        addRepository: list.addRepository,
        addSubfolder: subfolders.addSubfolder,
        ensureSubfolders: subfolders.ensureSubfolders,
        renameFolder: subfolders.renameFolder,
        renameRepository: list.renameRepository,
        forgetRepository: list.forgetRepository,
        deleteRepository: list.deleteRepository,
        deleteFolder: list.deleteFolder,
        setActiveRepository: list.setActiveRepository,
        ensureTemplatesFolder: special.ensureTemplatesFolder,
        ensureAttachmentsFolder: special.ensureAttachmentsFolder,
        getRepositoryFolders: tree.getRepositoryFolders,
        buildRepository: treeOps.buildRepository,
        reconcileFolders
    }), [
        repositories,
        tree.folders,
        activeRepository,
        activeRepositoryId,
        loading,
        scanningFolders,
        pendingWelcomeNoteId,
        list.clearPendingWelcomeNote,
        list.addRepository,
        subfolders.addSubfolder,
        subfolders.ensureSubfolders,
        subfolders.renameFolder,
        list.renameRepository,
        list.forgetRepository,
        list.deleteRepository,
        list.deleteFolder,
        list.setActiveRepository,
        special.ensureTemplatesFolder,
        special.ensureAttachmentsFolder,
        tree.getRepositoryFolders,
        treeOps.buildRepository,
        reconcileFolders
    ])
}
