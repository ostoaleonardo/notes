import { useContext } from 'react'

import { NoteActionsContext } from '@/shared/context/notes-api-context'

export function useNoteActions() {
    return useContext(NoteActionsContext)
}
