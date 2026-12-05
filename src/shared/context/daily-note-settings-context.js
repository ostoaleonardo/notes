import { createContext, useCallback, useMemo } from 'react'

import { useRepositoryStateFile } from '@/shared/hooks/use-repository-state-file'
import {
    isSameDailyNoteSettings,
    parseDailyNoteSettings,
    serializeDailyNoteSettings
} from '@/shared/utils/daily-note-settings'

import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { STATE_FILES } from '@/shared/constants/repository-state'

export const DailyNoteSettingsContext = createContext()

const FALLBACK = {}

export const DailyNoteSettingsProvider = ({ children }) => {
    const { model, update } = useRepositoryStateFile({
        file: STATE_FILES.DAILY_NOTES,
        fallback: FALLBACK,
        parse: parseDailyNoteSettings,
        serialize: serializeDailyNoteSettings,
        isSame: isSameDailyNoteSettings,
        readError: LOG_MESSAGES.ERROR_READING_DAILY_NOTE_SETTINGS,
        saveError: LOG_MESSAGES.ERROR_SAVING_DAILY_NOTE_SETTINGS
    })

    const updateSettings = useCallback((patch) => {
        update((current) => ({ ...current, ...patch }))
    }, [update])

    const value = useMemo(
        () => ({ settings: model, updateSettings }),
        [model, updateSettings]
    )

    return (
        <DailyNoteSettingsContext.Provider value={value}>
            {children}
        </DailyNoteSettingsContext.Provider>
    )
}
