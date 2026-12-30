import { useEffect, useState } from 'react'

import { logError } from '@notes/shared/utils/log-error'

import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'

export function useConnectionQuery(source, query, initial) {
    const [value, setValue] = useState(initial)
    const { repositoryId, version } = source

    useEffect(() => {
        if (!repositoryId || !version) return undefined

        let cancelled = false

        query(repositoryId)
            .then((result) => {
                if (!cancelled) setValue(result)
            })
            .catch((error) => logError(LOG_MESSAGES.ERROR_CONNECTIONS_QUERY, error))

        return () => { cancelled = true }
    }, [repositoryId, version, query])

    return value
}
