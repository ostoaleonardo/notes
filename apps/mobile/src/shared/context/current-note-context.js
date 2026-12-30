import { createContext, useContext, useEffect, useMemo } from 'react'

import { RecentNotesContext } from '@/shared/context/recent-notes-context'
import { setCurrentNoteId } from '@/shared/utils/current-note-store'

export const CurrentNoteContext = createContext()

export const CurrentNoteProvider = ({ children }) => {
    const { activeId } = useContext(RecentNotesContext)

    useEffect(() => {
        setCurrentNoteId(activeId)
    }, [activeId])

    const value = useMemo(() => ({ currentId: activeId }), [activeId])

    return (
        <CurrentNoteContext.Provider value={value}>
            {children}
        </CurrentNoteContext.Provider>
    )
}
