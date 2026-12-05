import { createContext, useEffect, useMemo, useState } from 'react'

import { useStorage } from '@/shared/hooks/use-storage'

import { STORAGE_KEYS } from '@/shared/constants/storage-keys'

export const UtilsContext = createContext()

export const UtilsProvider = ({ children }) => {
    const [collapsedFolders, setCollapsedFolders] = useState(new Set())
    const [drawerFolderId, setDrawerFolderId] = useState(null)

    const { getItem } = useStorage()

    useEffect(() => {
        const getUtils = async () => {
            const storedCollapsed = await getItem(STORAGE_KEYS.COLLAPSED_FOLDERS)

            if (storedCollapsed) setCollapsedFolders(new Set(JSON.parse(storedCollapsed)))
        }

        getUtils()
    }, [getItem])

    const value = useMemo(() => ({
        collapsedFolders,
        setCollapsedFolders,
        drawerFolderId,
        setDrawerFolderId
    }), [collapsedFolders, drawerFolderId])

    return (
        <UtilsContext.Provider value={value}>
            {children}
        </UtilsContext.Provider>
    )
}
