import { useCallback } from 'react'

import { useDailyNote } from '@/shared/hooks/use-daily-note'
import { useNoteActions } from '@/shared/hooks/use-note-actions'
import { getDailyNoteTitle } from '@/shared/utils/daily-note'
import { getEditorPath } from '@/shared/utils/editor-path'
import { logError } from '@notes/shared/utils/log-error'
import { pushOnce } from '@/shared/utils/navigation'
import { noteBodies } from '@/shared/utils/note-body'
import { appendSharedContent } from '@/shared/utils/shared-note'

import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'

const reportError = (error) => logError(LOG_MESSAGES.ERROR_SHARING_TEXT, error)

export function useShareDestinations(content) {
    const { saveNote, updateNote } = useNoteActions()
    const openDaily = useDailyNote()

    const open = useCallback((path) => {
        if (path) pushOnce(getEditorPath(path))
    }, [])

    const addToNew = useCallback(async () => {
        try {
            const { path } = await saveNote({
                title: getDailyNoteTitle(),
                note: content,
                tags: []
            })

            open(path)
        } catch (error) {
            reportError(error)
        }
    }, [content, open, saveNote])

    const addToDaily = useCallback(async () => {
        try {
            open(await openDaily({ append: content }))
        } catch (error) {
            reportError(error)
        }
    }, [content, open, openDaily])

    const addToNote = useCallback(async (note) => {
        try {
            const body = await noteBodies.get(note)

            await updateNote({ ...note, note: appendSharedContent(body, content) })
            open(note.path)
        } catch (error) {
            reportError(error)
        }
    }, [content, open, updateNote])

    return {
        addToNew,
        addToDaily,
        addToNote
    }
}
