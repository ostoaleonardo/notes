import { useEffect, useState } from 'react'

import { useLatestRef } from '@/ui/hooks/use-latest-ref'
import { decodeReadIndex } from '@/features/editor/shared/utils/read-index-columns'
import { logError } from '@/shared/utils/log-error'

import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { NO_READ_INDEX_VERSION } from '@/features/editor/shared/constants/read-text'

export const useRemoteReadIndex = ({ enabled, version, load }) => {
    const [index, setIndex] = useState(null)
    const loadRef = useLatestRef(load)
    const ready = enabled && version > NO_READ_INDEX_VERSION

    useEffect(() => {
        if (!ready) return undefined

        let cancelled = false

        loadRef.current()
            .then((loaded) => {
                if (!cancelled) setIndex(decodeReadIndex(loaded))
            })
            .catch((error) => logError(LOG_MESSAGES.ERROR_RESOLVING_READ_CONTEXT, error))

        return () => {
            cancelled = true
        }
    }, [ready, version, loadRef])

    return ready ? index : null
}
