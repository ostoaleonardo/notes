import { useCallback, useRef } from 'react'

import { useLatestRef } from '@notes/shared/hooks/use-latest-ref'
import { useNotes } from './use-notes'
import { useFolders } from './use-folders'
import { useTemplates } from './use-templates'
import { useRenderTemplate } from './use-render-template'
import { useLanguage } from './use-language'
import { useDailyNoteSettings } from './use-daily-note-settings'
import { useFileStorage } from './use-file-storage'
import { getDate } from '@/shared/utils/date'
import { openDailyNote } from '@/shared/utils/open-daily-note'

export function useDailyNote() {
    const { getTemplate } = useTemplates()
    const { settings, updateSettings } = useDailyNoteSettings()
    const renderTemplate = useRenderTemplate()
    const { currentLanguage } = useLanguage()
    const { folderExists } = useFileStorage()
    const { notes, saveNote, updateNote } = useNotes()
    const { activeRepository, folders, ensureSubfolders } = useFolders()
    const busy = useRef(false)

    const open = async ({ append } = {}) => {
        if (busy.current || !activeRepository) return null

        busy.current = true

        return openDailyNote({
            append,
            settings,
            language: currentLanguage,
            notes,
            folders,
            folderExists,
            ensureSubfolders,
            getTemplate,
            renderTemplate,
            saveNote,
            updateNote,
            updateSettings,
            getDate
        }).finally(() => {
            busy.current = false
        })
    }

    const latest = useLatestRef(open)

    return useCallback((options) => latest.current(options), [latest])
}
