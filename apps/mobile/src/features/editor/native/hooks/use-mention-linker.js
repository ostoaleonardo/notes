import { useCallback } from 'react'

import { useLatestRef } from '@notes/shared/hooks/use-latest-ref'
import { useNoteActions } from '@/shared/hooks/use-note-actions'
import { linkIndex } from '@/shared/utils/link-index'
import { noteBodies } from '@/shared/utils/note-body'

export function useMentionLinker(targetPath) {
    const { getNote, updateNote } = useNoteActions()

    const link = async (path) => {
        const target = getNote(targetPath)
        const source = getNote(path)
        if (!target.path || !source.path) return

        const body = await noteBodies.get(source)
        const text = await linkIndex.linkMentions(body, target)
        if (text !== body) await updateNote({ ...source, note: text })
    }

    const latest = useLatestRef(link)

    return useCallback((path) => latest.current(path), [latest])
}
