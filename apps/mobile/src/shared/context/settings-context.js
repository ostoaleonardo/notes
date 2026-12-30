import { createContext, useCallback, useMemo } from 'react'

import { useRepositoryStateFile } from '@/shared/hooks/use-repository-state-file'
import { SETTINGS, SETTINGS_FILES } from '@/shared/constants/settings-schema'

import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'
import { STATE_ACTIONS } from '@/shared/constants/state-actions'
import { STATE_FILES } from '@notes/shared/constants/repository-state'

export const SettingsContext = createContext()

const readValues = (file, document) => Object.fromEntries(
    Object.entries(SETTINGS)
        .filter(([, setting]) => setting.file === file)
        .map(([key, { field }]) => [key, document[field]])
)

const useSettingsFile = (file) => useRepositoryStateFile({
    file,
    readError: LOG_MESSAGES.ERROR_READING_REPOSITORY_SETTINGS,
    saveError: LOG_MESSAGES.ERROR_SAVING_REPOSITORY_SETTINGS
})

export const SettingsProvider = ({ children }) => {
    const appearance = useSettingsFile(STATE_FILES.APPEARANCE)
    const repository = useSettingsFile(STATE_FILES.REPOSITORY)
    const fileRecovery = useSettingsFile(STATE_FILES.FILE_RECOVERY)

    const files = useMemo(() => ({
        [STATE_FILES.APPEARANCE]: appearance,
        [STATE_FILES.REPOSITORY]: repository,
        [STATE_FILES.FILE_RECOVERY]: fileRecovery
    }), [appearance, repository, fileRecovery])

    const values = useMemo(() => Object.assign(
        {},
        ...SETTINGS_FILES.map((file) => readValues(file, files[file].model))
    ), [files])

    const loaded = SETTINGS_FILES.every((file) => files[file].loaded)

    const setSettings = useCallback((patch) => {
        SETTINGS_FILES.forEach((file) => {
            const changes = Object.entries(patch).filter(([key]) => SETTINGS[key].file === file)

            if (changes.length === 0) return

            const action = {
                type: STATE_ACTIONS.SET,
                values: Object.fromEntries(
                    changes.map(([key, value]) => [SETTINGS[key].field, value])
                )
            }

            files[file].update(action)
        })
    }, [files])

    const setSetting = useCallback((key, value) => {
        setSettings({ [key]: value })
    }, [setSettings])

    const context = useMemo(
        () => ({ values, loaded, setSetting, setSettings }),
        [values, loaded, setSetting, setSettings]
    )

    return (
        <SettingsContext.Provider value={context}>
            {children}
        </SettingsContext.Provider>
    )
}
