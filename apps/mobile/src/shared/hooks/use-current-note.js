import { useCallback, useContext } from 'react'
import { useFocusEffect } from 'expo-router'

import { useRecentNotes } from './use-recent-notes'
import { CurrentNoteContext } from '@/shared/context/current-note-context'

export function useCurrentNote() {
    const { currentId } = useContext(CurrentNoteContext)
    const { registerCurrent } = useRecentNotes()

    return { currentId, registerCurrent }
}

export function useRegisterCurrent(id) {
    const { registerCurrent } = useCurrentNote()

    useFocusEffect(
        useCallback(() => {
            if (id) registerCurrent(id)
        }, [id, registerCurrent])
    )
}
