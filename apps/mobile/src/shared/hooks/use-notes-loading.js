import { useContext } from 'react'

import { NotesLoadingContext } from '@/shared/context/notes-api-context'

export function useNotesLoading() {
    return useContext(NotesLoadingContext)
}
