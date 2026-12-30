import { useEffect, useEffectEvent } from 'react'

import { useStorage } from './use-storage'
import { logError } from '@/shared/utils/log-error'

import { LOG_MESSAGES } from '@/shared/constants/log-messages'

export function useStorageEffect(key, onValue) {
    const { getItem } = useStorage()
    const onStoredValue = useEffectEvent((value) => onValue(value))

    useEffect(() => {
        if (!key) return

        let cancelled = false

        getItem(key)
            .then((value) => {
                if (!cancelled) onStoredValue(value)
            })
            .catch((error) => logError(LOG_MESSAGES.ERROR_READING_SETTING, error))

        return () => { cancelled = true }
    }, [key, getItem])
}
