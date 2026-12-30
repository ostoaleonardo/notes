import { createContext, useMemo, useState } from 'react'

export const ProContext = createContext()

export const ProProvider = ({ isPro = false, children }) => {
    const [pro, setPro] = useState(isPro || __DEV__)
    const [syncedIsPro, setSyncedIsPro] = useState(isPro)

    if (isPro !== syncedIsPro) {
        setSyncedIsPro(isPro)
        setPro(isPro || __DEV__)
    }

    const value = useMemo(() => ({
        pro, setPro
    }), [pro])

    return (
        <ProContext.Provider value={value}>
            {children}
        </ProContext.Provider>
    )
}
