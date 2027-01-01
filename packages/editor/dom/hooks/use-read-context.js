import { useEffect, useRef, useState } from 'react'

import { useLatestRef } from '@notes/shared/hooks/use-latest-ref'
import { createReadCache, resolveReadContext } from '../read-resolution'
import { logError } from '@notes/shared/utils/log-error'

import { EMPTY_READ_CONTEXT } from '@notes/editor/shared/constants/read-context'
import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'

export const useReadContext = (parsed, services, linkVersion) => {
    const [state, setState] = useState({ parsed: null, context: EMPTY_READ_CONTEXT })
    const cacheRef = useRef({ version: linkVersion, ...createReadCache() })
    const servicesRef = useLatestRef(services)
    const needsResolution = !!parsed && (parsed.targets.length > 0 || parsed.mediaNames.length > 0 || parsed.localUrls.length > 0)

    useEffect(() => {
        if (!needsResolution) return undefined

        const cache = cacheRef.current
        if (cache.version !== linkVersion) {
            Object.assign(cache, { version: linkVersion, ...createReadCache() })
        }

        let cancelled = false

        resolveReadContext(parsed, servicesRef.current, cache)
            .catch((error) => {
                logError(LOG_MESSAGES.ERROR_RESOLVING_READ_CONTEXT, error)
                return EMPTY_READ_CONTEXT
            })
            .then((context) => {
                if (!cancelled) setState({ parsed, context })
            })

        return () => {
            cancelled = true
        }
    }, [parsed, needsResolution, linkVersion, servicesRef])

    if (!parsed) return null
    if (!needsResolution) return EMPTY_READ_CONTEXT

    return state.parsed === parsed ? state.context : null
}
