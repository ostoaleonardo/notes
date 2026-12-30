import { useEffect, useRef } from 'react'
import { router } from 'expo-router'

import { useDailyNote } from '@/shared/hooks/use-daily-note'
import { useNotesLoading } from '@/shared/hooks/use-notes-loading'
import { useFolders } from '@/shared/hooks/use-folders'
import { getEditorPath } from '@/shared/utils/editor-path'
import { logError } from '@notes/shared/utils/log-error'
import { ROUTES } from '@/shared/constants/routes'
import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'

export default function DailyNote() {
    const loading = useNotesLoading()
    const { activeRepository } = useFolders()
    const openDailyNote = useDailyNote()
    const handled = useRef(false)

    useEffect(() => {
        if (handled.current || loading || !activeRepository) return

        handled.current = true

        openDailyNote()
            .catch((error) => {
                logError(LOG_MESSAGES.ERROR_OPENING_DAILY_NOTE, error)
                return null
            })
            .then((path) => {
                router.replace(path ? getEditorPath(path) : ROUTES.HOME)
            })
    }, [loading, activeRepository, openDailyNote])

    return null
}
