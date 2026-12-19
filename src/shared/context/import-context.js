import { createContext, useCallback, useEffect, useMemo, useState } from 'react'
import * as Linking from 'expo-linking'
import { useTranslation } from 'react-i18next'

import { useNotes } from '@/shared/hooks/use-notes'
import { decomposeNoteFile } from '@/shared/utils/note-file-content'

import { ROUTES } from '@/shared/constants/routes'
import { MARKDOWN_FILE_NAME_PATTERN } from '@/shared/constants/markdown-patterns'
import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { logError } from '@/shared/utils/log-error'
import { pushOnce } from '@/shared/utils/navigation'
import { attempt } from '@/shared/utils/attempt'
import { showImportError } from '@/shared/utils/show-import-error'
import { isIntentImportable, readImportFile } from '@/shared/utils/import-source'
import { takeOnce } from '@/shared/utils/startup-session'
import { STARTUP_STEPS } from '@/shared/constants/startup-steps'

export const ImportContext = createContext()

export const ImportProvider = ({ children }) => {
    const { t } = useTranslation()
    const { saveNote, loading } = useNotes()

    const [importing, setImporting] = useState(false)

    const importFile = useCallback(async (url, name, folderPath) => {
        const { error } = await attempt(async () => {
            setImporting(true)

            const file = await readImportFile(url)
            const { body, tags, properties } = decomposeNoteFile(file.text)
            const match = (name || file.name).match(MARKDOWN_FILE_NAME_PATTERN)
            const title = match ? match[1] : t('notes.untitled')

            await saveNote({
                title,
                note: body,
                tags: tags ?? [],
                properties: properties ?? {}
            }, folderPath)

            pushOnce(ROUTES.HOME)
        }, { log: LOG_MESSAGES.ERROR_IMPORTING_MARKDOWN_FILE })

        if (error) showImportError(t, error)
        setImporting(false)
    }, [saveNote, t])

    useEffect(() => {
        const isImportable = (url) => !loading && isIntentImportable(url)

        Linking.getInitialURL()
            .then((url) => {
                if (isImportable(url) && takeOnce(STARTUP_STEPS.INITIAL_URL)) importFile(url)
            })
            .catch((error) => logError(LOG_MESSAGES.ERROR_READING_INITIAL_URL, error))
        const subscription = Linking.addEventListener('url', ({ url }) => {
            if (isImportable(url)) importFile(url)
        })

        return () => subscription.remove()
    }, [loading, importFile])

    const value = useMemo(() => ({ importing, importFile }), [importing, importFile])

    return (
        <ImportContext.Provider value={value}>
            {children}
        </ImportContext.Provider>
    )
}
