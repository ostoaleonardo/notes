import { useEffect, useState } from 'react'

import { useTimer } from '@/shared/hooks/use-timer'

export function useDebouncedValue(value, delay, isImmediate) {
    const { schedule, cancel } = useTimer()

    const [debounced, setDebounced] = useState(value)
    const immediate = isImmediate?.(value) ?? false

    if (immediate && debounced !== value) setDebounced(value)

    useEffect(() => {
        if (immediate) {
            cancel()
            return
        }

        schedule(() => setDebounced(value), delay)
    }, [
        value,
        delay,
        immediate,
        schedule,
        cancel
    ])

    return immediate ? value : debounced
}
