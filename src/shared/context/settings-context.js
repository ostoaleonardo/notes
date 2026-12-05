import { createContext, useCallback, useMemo } from 'react'

import { useRepositoryStateFile } from '@/shared/hooks/use-repository-state-file'
import { SETTINGS, SETTINGS_FILES } from '@/shared/constants/settings-schema'
import { rewriteRepositoryPaths } from '@/shared/utils/rewrite-paths'
import { SETTINGS_CODECS } from '@/shared/utils/settings-files'

import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { STATE_FILES } from '@/shared/constants/repository-state'

export const SettingsContext = createContext()

const FALLBACK = {}

const useSettingsFile = (file) => useRepositoryStateFile({
    file,
    fallback: FALLBACK,
    ...SETTINGS_CODECS[file],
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
        ...SETTINGS_FILES.map((file) => files[file].model.values)
    ), [files])

    const loaded = SETTINGS_FILES.every((file) => files[file].loaded)

    const setSettings = useCallback((patch) => {
        SETTINGS_FILES.forEach((file) => {
            const changes = Object.entries(patch).filter(([key]) => SETTINGS[key].file === file)

            if (changes.length === 0) return

            files[file].update((model) => ({
                ...model,
                values: { ...model.values, ...Object.fromEntries(changes) }
            }))
        })
    }, [files])

    const setSetting = useCallback((key, value) => {
        setSettings({ [key]: value })
    }, [setSettings])

    const renamePaths = useCallback((from, to) => {
        const patch = rewriteRepositoryPaths(values, from, to)

        if (Object.keys(patch).length > 0) setSettings(patch)
    }, [values, setSettings])

    const context = useMemo(
        () => ({ values, loaded, setSetting, setSettings, renamePaths }),
        [values, loaded, setSetting, setSettings, renamePaths]
    )

    return (
        <SettingsContext.Provider value={context}>
            {children}
        </SettingsContext.Provider>
    )
}
