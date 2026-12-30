import { useCallback, useMemo } from 'react'

import { useSettings } from './use-settings'

import { REPOSITORY_SETTING_KEYS } from '@/shared/constants/repository-settings'

export const useRepositorySettings = () => {
    const { values, setSettings } = useSettings()

    const settings = useMemo(() => Object.fromEntries(
        Object.entries(REPOSITORY_SETTING_KEYS).map(([name, key]) => [name, values[key]])
    ), [values])

    const updateSettings = useCallback((patch) => {
        setSettings(Object.fromEntries(
            Object.entries(patch).map(([name, value]) => [REPOSITORY_SETTING_KEYS[name], value])
        ))
    }, [setSettings])

    return useMemo(() => ({ settings, updateSettings }), [settings, updateSettings])
}
