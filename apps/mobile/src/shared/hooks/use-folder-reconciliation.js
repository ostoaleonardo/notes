import { useEffect, useEffectEvent } from 'react'

import { useOnForeground } from './use-on-foreground'
import { useFolders } from './use-folders'

export function useFolderReconciliation() {
    const { loading, reconcileFolders } = useFolders()

    const reconcile = useEffectEvent(() => reconcileFolders())

    useEffect(() => {
        if (loading) return
        reconcile()
    }, [loading])

    useOnForeground(() => {
        if (!loading) reconcileFolders()
    })
}
