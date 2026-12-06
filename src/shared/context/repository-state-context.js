import { createContext, useEffect, useMemo, useRef, useState } from 'react'

import { useStorage } from '@/shared/hooks/use-storage'

import { STORAGE_KEYS } from '@/shared/constants/storage-keys'
import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { attempt } from '@/shared/utils/attempt'
import { parseFolderEntries, parseRepositories } from '@/shared/utils/repository-storage'

export const RepositoryStateContext = createContext()

const parseStored = (value) => (value ? JSON.parse(value) : null)

export const RepositoryStateProvider = ({ children }) => {
    const [loading, setLoading] = useState(true)
    const [repositories, setRepositories] = useState([])
    const [folderEntries, setFolderEntries] = useState({})
    const [activeRepositoryId, setActiveRepositoryId] = useState('')
    const [pendingWelcomeNoteId, setPendingWelcomeNoteId] = useState(null)

    const busyRef = useRef(false)
    const { getItem } = useStorage()

    useEffect(() => {
        const loadRepositories = async () => {
            await attempt(async () => {
                const storedRepositories = await getItem(STORAGE_KEYS.REPOSITORIES)
                const storedEntries = await getItem(STORAGE_KEYS.FOLDER_PATHS)
                const storedActiveId = await getItem(STORAGE_KEYS.ACTIVE_REPOSITORY)

                setRepositories(parseRepositories(parseStored(storedRepositories)))
                setFolderEntries(parseFolderEntries(parseStored(storedEntries)))
                if (storedActiveId) setActiveRepositoryId(storedActiveId)
            }, { log: LOG_MESSAGES.ERROR_LOADING_REPOSITORIES })

            setLoading(false)
        }

        loadRepositories()
    }, [getItem])

    const value = useMemo(() => ({
        repositories,
        setRepositories,
        folderEntries,
        setFolderEntries,
        activeRepositoryId,
        setActiveRepositoryId,
        loading,
        pendingWelcomeNoteId,
        setPendingWelcomeNoteId,
        busyRef
    }), [
        loading,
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
