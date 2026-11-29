import { useCallback, useState } from 'react'

import { withEmittedValue } from '@/features/editor/shared/utils/emitted-values'

export function useDomValue(value, onChangeText) {
    const [emitted, setEmitted] = useState(() => new Set([value]))
    const [synced, setSynced] = useState({ previous: value, value, nonce: 0 })

    if (synced.previous !== value) {
        const external = !emitted.has(value)

        setSynced({
            previous: value,
            value: external ? value : synced.value,
            nonce: external ? synced.nonce + 1 : synced.nonce
        })
    }

    const onDomChange = useCallback((text) => {
        setEmitted((current) => withEmittedValue(current, text))
        onChangeText(text)
    }, [onChangeText])

    return { domValue: synced.value, valueNonce: synced.nonce, onDomChange }
}
