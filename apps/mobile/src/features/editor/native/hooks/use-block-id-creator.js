import { useCallback } from 'react'

import { useLatestRef } from '@notes/shared/hooks/use-latest-ref'
import { useNoteActions } from '@/shared/hooks/use-note-actions'
import { addBlockId } from '@notes/editor/shared/utils/block-refs'
import { noteBodies } from '@/shared/utils/note-body'

export function useBlockIdCreator() {
    const { getNote, updateNote } = useNoteActions()

    const create = async ({ path, index, preview, id }) => {
        const note = getNote(path)
        const text = addBlockId(await noteBodies.get(note), { index, preview }, id)
        if (text !== null) await updateNote({ ...note, note: text })
    }

    const latest = useLatestRef(create)

    return useCallback((target) => latest.current(target), [latest])
}
