import { useCallback, useState } from 'react'
import { setStringAsync } from 'expo-clipboard'

import { logError } from '@notes/shared/utils/log-error'

import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'

export const useCopyToken = () => {
    const [copied, setCopied] = useState('')

    const onCopy = useCallback((token) => {
        setStringAsync(token)
            .then(() => setCopied(token))
            .catch((error) => logError(LOG_MESSAGES.ERROR_COPYING_TOKEN, error))
    }, [])

    return { copied, onCopy }
}
