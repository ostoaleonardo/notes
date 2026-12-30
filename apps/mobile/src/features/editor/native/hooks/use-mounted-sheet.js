import { useCallback, useMemo, useState } from 'react'

export function useMountedSheet() {
    const [opened, setOpened] = useState(null)

    const onOpen = useCallback((payload) => setOpened({ payload }), [])
    const onClose = useCallback(() => setOpened(null), [])

    return useMemo(() => ({
        mounted: opened !== null,
        payload: opened?.payload,
        onOpen,
        onClose
    }), [opened, onOpen, onClose])
}
