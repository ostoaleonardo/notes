import { createContext, useCallback, useMemo } from 'react'

import { useRepositoryStateFile } from '@/shared/hooks/use-repository-state-file'
import {
    isSameRepositorySettings,
    parseRepositorySettings,
    serializeRepositorySettings
} from '@/shared/utils/repository-settings'

import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { STATE_FILES } from '@/shared/constants/repository-state'

export const RepositorySettingsContext = createContext()

const FALLBACK = {}

export const RepositorySettingsProvider = ({ children }) => {
    const { model, update } = useRepositoryStateFile({
        file: STATE_FILES.REPOSITORY,
        fallback: FALLBACK,
        parse: parseRepositorySettings,
        serialize: serializeRepositorySettings,
        isSame: isSameRepositorySettings,
        readError: LOG_MESSAGES.ERROR_READING_REPOSITORY_SETTINGS,
        saveError: LOG_MESSAGES.ERROR_SAVING_REPOSITORY_SETTINGS
    })

    const updateSettings = useCallback((patch) => {
        update((current) => ({ ...current, ...patch }))
    }, [update])

    const value = useMemo(
        () => ({ settings: model, updateSettings }),
        [model, updateSettings]
    )

    return (
        <RepositorySettingsContext.Provider value={value}>
            {children}
        </RepositorySettingsContext.Provider>
    )
}
