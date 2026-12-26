import { useEffect, useState } from 'react'

import { useLatestRef } from '@/ui/hooks/use-latest-ref'
import { logError } from '@/shared/utils/log-error'

import { LOG_MESSAGES } from '@/shared/constants/log-messages'

export const useRemoteReadIndex = ({ enabled, version, load }) => {
    const [index, setIndex] = useState(null)
    const loadRef = useLatestRef(load)

    useEffect(() => {
        if (!enabled) return undefined

        let cancelled = false

        loadRef.current()
            .then((loaded) => {
                if (!cancelled) setIndex(loaded)
            })
            .catch((error) => logError(LOG_MESSAGES.ERROR_RESOLVING_READ_CONTEXT, error))

        return () => {
            cancelled = true
        }
    }, [enabled, version, loadRef])

    return enabled ? index : null
}
