import { createContext, useEffect, useMemo, useState } from 'react'

import { useStorage } from '@/shared/hooks/use-storage'
import { setCurrentNoteId } from '@/shared/utils/current-note-store'
import { logError } from '@/shared/utils/log-error'

import { STORAGE_KEYS } from '@/shared/constants/storage-keys'
import { LOG_MESSAGES } from '@/shared/constants/log-messages'

export const CurrentNoteContext = createContext()

export const CurrentNoteProvider = ({ children }) => {
    const [currentId, setCurrentId] = useState('')

    const { getItem } = useStorage()

    useEffect(() => {
        getItem(STORAGE_KEYS.CURRENT_NOTE)
            .then((value) => {
                if (value) setCurrentId(value)
            })
            .catch((error) => logError(LOG_MESSAGES.ERROR_READING_SETTING, error))
    }, [getItem])

    useEffect(() => {
        setCurrentNoteId(currentId)
    }, [currentId])

    const value = useMemo(() => ({ currentId, setCurrentId }), [currentId])

    return (
        <CurrentNoteContext.Provider value={value}>
            {children}
        </CurrentNoteContext.Provider>
    )
}
