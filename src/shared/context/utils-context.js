import { createContext, useMemo, useState } from 'react'

export const UtilsContext = createContext()

export const UtilsProvider = ({ children }) => {
    const [drawerFolderId, setDrawerFolderId] = useState(null)

    const value = useMemo(
        () => ({ drawerFolderId, setDrawerFolderId }),
        [drawerFolderId]
    )

    return (
        <UtilsContext.Provider value={value}>
            {children}
        </UtilsContext.Provider>
    )
}
