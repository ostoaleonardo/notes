import { useCallback, useRef, useState } from 'react'

import { useLatestRef } from '@notes/shared/hooks/use-latest-ref'

export function useSingleFlight(action) {
    const [pending, setPending] = useState(false)
    const running = useRef(false)
    const latest = useLatestRef(action)

    const run = useCallback(async (...args) => {
        if (running.current) return undefined

        running.current = true
        setPending(true)
        return Promise.resolve()
            .then(() => latest.current(...args))
            .finally(() => {
                running.current = false
                setPending(false)
            })
    }, [latest])

    return [run, pending]
}
