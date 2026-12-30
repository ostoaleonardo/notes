import { useCallback, useState } from 'react'

import { useOnForeground } from './use-on-foreground'
import { hasDirectAccess, requestDirectAccess } from '@/shared/utils/direct-access'

export function useDirectAccess() {
    const [granted, setGranted] = useState(hasDirectAccess)

    useOnForeground(() => setGranted(hasDirectAccess()))

    const request = useCallback(async () => {
        await requestDirectAccess()
        setGranted(hasDirectAccess())
    }, [])

    return { granted, request }
}
