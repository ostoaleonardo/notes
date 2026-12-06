import { useEffect, useRef } from 'react'
import { router } from 'expo-router'

import { useDailyNote } from '@/shared/hooks/use-daily-note'
import { useNotesLoading } from '@/shared/hooks/use-notes-loading'
import { useFolders } from '@/shared/hooks/use-folders'
import { getEditorPath } from '@/shared/utils/editor-path'

export default function DailyNote() {
    const loading = useNotesLoading()
    const { activeRepository } = useFolders()
    const openDailyNote = useDailyNote()
    const handled = useRef(false)

    useEffect(() => {
        if (handled.current || loading || !activeRepository) return

        handled.current = true

        openDailyNote().then((path) => {
            if (path) router.replace(getEditorPath(path))
        })
    }, [loading, activeRepository, openDailyNote])

    return null
}
