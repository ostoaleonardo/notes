import { createContext, useCallback, useEffect, useMemo, useState } from 'react'

import { useStorage } from '@/shared/hooks/use-storage'
import { logError } from '@/shared/utils/log-error'

import { STORAGE_KEYS } from '@/shared/constants/storage-keys'
import { LOG_MESSAGES } from '@/shared/constants/log-messages'

export const RecentNotesContext = createContext()

export const RecentNotesProvider = ({ children }) => {
    const { getItem, setItem } = useStorage()
    const [recent, setRecent] = useState([])

    const refresh = useCallback(() => (
        getItem(STORAGE_KEYS.RECENT_NOTES)
            .then((value) => {
                setRecent(value ? JSON.parse(value) : [])
            })
            .catch((error) => {
                logError(LOG_MESSAGES.ERROR_READING_SETTING, error)
                setRecent([])
            })
    ), [getItem])

    useEffect(() => {
        refresh()
    }, [refresh])

    const removeRecent = useCallback((id) => {
        setRecent((prev) => {
            const next = prev.filter((entry) => entry !== id)
            setItem(STORAGE_KEYS.RECENT_NOTES, JSON.stringify(next))
            return next
        })
    }, [setItem])

    const clearRecent = useCallback(() => {
        setRecent([])
        setItem(STORAGE_KEYS.RECENT_NOTES, JSON.stringify([]))
    }, [setItem])

    const value = useMemo(
        () => ({ recent, refresh, removeRecent, clearRecent }),
        [recent, refresh, removeRecent, clearRecent]
    )

    return (
        <RecentNotesContext.Provider value={value}>
            {children}
        </RecentNotesContext.Provider>
    )
}
