import { createContext, useCallback, useMemo } from 'react'

import { useRepositoryStateFile } from '@/shared/hooks/use-repository-state-file'
import { applyStateAction, stateCodec } from '@/shared/utils/state-document'

import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { STATE_ACTIONS } from '@/shared/constants/state-actions'
import { STATE_FILES } from '@/shared/constants/repository-state'

export const DailyNoteSettingsContext = createContext()

const FALLBACK = {}
const CODEC = stateCodec(STATE_FILES.DAILY_NOTES)

export const DailyNoteSettingsProvider = ({ children }) => {
    const { model, update } = useRepositoryStateFile({
        file: STATE_FILES.DAILY_NOTES,
        fallback: FALLBACK,
        ...CODEC,
        readError: LOG_MESSAGES.ERROR_READING_DAILY_NOTE_SETTINGS,
        saveError: LOG_MESSAGES.ERROR_SAVING_DAILY_NOTE_SETTINGS
    })

    const updateSettings = useCallback(({ folderPath, format, template }) => {
        update((current) => applyStateAction(STATE_FILES.DAILY_NOTES, current, {
            type: STATE_ACTIONS.SET,
            folder: folderPath,
            format,
            template
        }))
    }, [update])

    const settings = useMemo(() => ({
        folderPath: model.folder,
        format: model.format,
        template: model.template
    }), [model])

    const value = useMemo(() => ({ settings, updateSettings }), [settings, updateSettings])

    return (
        <DailyNoteSettingsContext.Provider value={value}>
            {children}
        </DailyNoteSettingsContext.Provider>
    )
}
