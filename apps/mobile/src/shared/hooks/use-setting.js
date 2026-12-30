import { useCallback } from 'react'

import { useSettings } from './use-settings'

export const useSetting = (key) => {
    const { values, setSetting } = useSettings()

    const setValue = useCallback((value) => setSetting(key, value), [setSetting, key])

    return [values[key], setValue]
}
