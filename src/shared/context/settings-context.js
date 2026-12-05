import { createContext, useCallback, useMemo } from 'react'

import { useRepositoryStateFile } from '@/shared/hooks/use-repository-state-file'
import { SETTINGS, SETTINGS_FILES } from '@/shared/constants/settings-schema'
import { SETTINGS_CODECS } from '@/shared/utils/settings-files'

import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { STATE_FILES } from '@/shared/constants/repository-state'

export const SettingsContext = createContext()

const FALLBACK = {}

const useSettingsFile = (file) => useRepositoryStateFile({
    file,
    fallback: FALLBACK,
    ...SETTINGS_CODECS[file],
    readError: LOG_MESSAGES.ERROR_READING_APP_SETTINGS,
    saveError: LOG_MESSAGES.ERROR_SAVING_APP_SETTINGS
})

export const SettingsProvider = ({ children }) => {
    const appearance = useSettingsFile(STATE_FILES.APPEARANCE)
    const app = useSettingsFile(STATE_FILES.APP)
    const fileRecovery = useSettingsFile(STATE_FILES.FILE_RECOVERY)
    const workspace = useSettingsFile(STATE_FILES.WORKSPACE)

    const files = useMemo(() => ({
        [STATE_FILES.APPEARANCE]: appearance,
        [STATE_FILES.APP]: app,
        [STATE_FILES.FILE_RECOVERY]: fileRecovery,
        [STATE_FILES.WORKSPACE]: workspace
    }), [appearance, app, fileRecovery, workspace])

    const values = useMemo(() => Object.assign(
        {},
        ...SETTINGS_FILES.map((file) => files[file].model.values)
    ), [files])

    const loaded = SETTINGS_FILES.every((file) => files[file].loaded)

    const setSetting = useCallback((key, value) => {
        files[SETTINGS[key].file].update((model) => ({
            ...model,
            values: { ...model.values, [key]: value }
        }))
    }, [files])

    const context = useMemo(
        () => ({ values, loaded, setSetting }),
        [values, loaded, setSetting]
    )

    return (
        <SettingsContext.Provider value={context}>
            {children}
        </SettingsContext.Provider>
    )
}
