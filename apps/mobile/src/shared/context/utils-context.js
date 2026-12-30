import { createContext, useMemo, useState } from 'react'

export const UtilsContext = createContext()

export const UtilsProvider = ({ children }) => {
    const [drawerFolderPath, setDrawerFolderPath] = useState(null)

    const value = useMemo(
        () => ({ drawerFolderPath, setDrawerFolderPath }),
        [drawerFolderPath]
    )

    return (
        <UtilsContext.Provider value={value}>
            {children}
        </UtilsContext.Provider>
    )
}
