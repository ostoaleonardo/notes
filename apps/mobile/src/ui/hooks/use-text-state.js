import { useCallback, useEffect, useRef } from 'react'
import { useNativeState } from '@expo/ui/jetpack-compose'

import { useLatestRef } from '@notes/shared/hooks/use-latest-ref'

export function useTextState(value, syncWhileFocused = false) {
    const text = useNativeState(value)
    const focused = useRef(false)
    const latestRef = useLatestRef(value)
    const typed = useRef(value)

    const sync = useCallback(() => {
        if (text.get() !== latestRef.current) text.set(latestRef.current)
    }, [latestRef, text])

    useEffect(() => {
        if (!focused.current || (syncWhileFocused && value !== typed.current)) sync()
    }, [value, sync, syncWhileFocused])

    const onFocusChanged = useCallback((isFocused) => {
        focused.current = isFocused
        if (!isFocused) sync()
    }, [sync])

    const onTyped = useCallback((next) => {
        typed.current = next
    }, [])

    return { text, onFocusChanged, onTyped }
}
