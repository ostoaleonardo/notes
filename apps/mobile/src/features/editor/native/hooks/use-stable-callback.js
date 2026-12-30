import { useCallback } from 'react'

import { useLatestRef } from '@notes/shared/hooks/use-latest-ref'

export const useStableCallback = (callback) => {
    const ref = useLatestRef(callback)

    return useCallback((...args) => ref.current?.(...args), [ref])
}
