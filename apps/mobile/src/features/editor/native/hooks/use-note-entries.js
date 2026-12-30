import { useDeferredValue, useMemo } from 'react'

import { useNotes } from '@/shared/hooks/use-notes'
import { useStableBy } from '@/shared/hooks/use-stable-by'
import { areNoteEntriesEqual, buildNoteEntries } from '@/features/editor/shared/utils/note-entries'

export function useNoteEntries() {
    const { notes, folderPathByNote } = useNotes()
    const deferredNotes = useDeferredValue(notes)
    const deferredPaths = useDeferredValue(folderPathByNote)
    const entries = useMemo(
        () => buildNoteEntries(deferredNotes, deferredPaths),
        [deferredNotes, deferredPaths]
    )

    return useStableBy(entries, areNoteEntriesEqual)
}
