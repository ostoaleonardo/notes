import { createContext } from 'react'

import { useNotesController } from '@/shared/hooks/use-notes-controller'

export const NotesApiContext = createContext()
export const NoteActionsContext = createContext()
export const NotesLoadingContext = createContext()

export const NotesApiProvider = ({ children }) => {
    const { api, actions, loading } = useNotesController()

    return (
        <NotesApiContext.Provider value={api}>
            <NoteActionsContext.Provider value={actions}>
                <NotesLoadingContext.Provider value={loading}>
                    {children}
                </NotesLoadingContext.Provider>
            </NoteActionsContext.Provider>
        </NotesApiContext.Provider>
    )
}
