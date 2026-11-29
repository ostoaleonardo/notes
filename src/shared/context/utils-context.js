import { createContext, useEffect, useMemo, useState } from 'react'

import { useStorage } from '@/shared/hooks/use-storage'

import { STORAGE_KEYS } from '@/shared/constants/storage-keys'

export const UtilsContext = createContext()

export const UtilsProvider = ({ children }) => {
    const [pinned, setPinned] = useState(new Set())
    const [collapsedFolders, setCollapsedFolders] = useState(new Set())
    const [drawerFolderId, setDrawerFolderId] = useState(null)

    const { getItem } = useStorage()

    useEffect(() => {
        const getUtils = async () => {
            const storedPinned = await getItem(STORAGE_KEYS.PINNED)
            const storedCollapsed = await getItem(STORAGE_KEYS.COLLAPSED_FOLDERS)

            if (storedPinned) setPinned(new Set(JSON.parse(storedPinned)))
            if (storedCollapsed) setCollapsedFolders(new Set(JSON.parse(storedCollapsed)))
        }

        getUtils()
    }, [getItem])

    const value = useMemo(() => ({
        pinned,
        setPinned,
        collapsedFolders,
        setCollapsedFolders,
        drawerFolderId,
        setDrawerFolderId
    }), [pinned, collapsedFolders, drawerFolderId])

    return (
        <UtilsContext.Provider value={value}>
            {children}
        </UtilsContext.Provider>
    )
}
