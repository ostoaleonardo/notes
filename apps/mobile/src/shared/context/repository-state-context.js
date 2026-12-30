import { createContext, useEffect, useMemo, useRef, useState } from 'react'

import { useStorage } from '@/shared/hooks/use-storage'

import { STORAGE_KEYS } from '@/shared/constants/storage-keys'
import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'
import { attempt } from '@/shared/utils/attempt'
import { repositoryEngine } from '@/shared/utils/repository-engine'
import {
    needsPathMigration,
    parseFolderEntries,
    parseRepositories,
    serializeRepositories
} from '@/shared/utils/repository-storage'

export const RepositoryStateContext = createContext()

const parseStored = (value) => (value ? JSON.parse(value) : null)

export const RepositoryStateProvider = ({ children }) => {
    const [loading, setLoading] = useState(true)
    const [repositories, setRepositories] = useState([])
    const [folderEntries, setFolderEntries] = useState({})
    const [scanningFolders, setScanningFolders] = useState(true)
    const [activeRepositoryId, setActiveRepositoryId] = useState('')
    const [pendingWelcomeNoteId, setPendingWelcomeNoteId] = useState(null)

    const busyRef = useRef(false)
    const { getItem, setItem } = useStorage()

    useEffect(() => {
        const loadRepositories = async () => {
            await attempt(async () => {
                const storedRepositories = await getItem(STORAGE_KEYS.REPOSITORIES)
                const storedEntries = await getItem(STORAGE_KEYS.FOLDER_PATHS)
                const storedActiveId = await getItem(STORAGE_KEYS.ACTIVE_REPOSITORY)

                const stored = parseStored(storedRepositories)
                const parsed = parseRepositories(stored, repositoryEngine.pathFromTreeUri)

                if (needsPathMigration(stored)) await setItem(STORAGE_KEYS.REPOSITORIES, serializeRepositories(parsed))

                parsed.forEach((repository) => repositoryEngine.openRepository(repository.id, repository.rootPath))
                setRepositories(parsed)
                setFolderEntries(parseFolderEntries(parseStored(storedEntries)))
                if (storedActiveId) setActiveRepositoryId(storedActiveId)
            }, { log: LOG_MESSAGES.ERROR_LOADING_REPOSITORIES })

            setLoading(false)
        }

        loadRepositories()
    }, [getItem, setItem])

    const value = useMemo(() => ({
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
    }), [
        loading,
        scanningFolders,
        repositories,
        folderEntries,
        activeRepositoryId,
        pendingWelcomeNoteId
    ])

    return (
        <RepositoryStateContext.Provider value={value}>
            {children}
        </RepositoryStateContext.Provider>
    )
}
