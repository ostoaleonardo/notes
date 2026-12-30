import { useEffect, useEffectEvent } from 'react'
import { AppState } from 'react-native'

import { APP_STATES } from '@/shared/constants/app-state'

export function useOnForeground(callback) {
    const onActive = useEffectEvent(() => callback())

    useEffect(() => {
        const subscription = AppState.addEventListener('change', (state) => {
            if (state === APP_STATES.ACTIVE) onActive()
        })

        return () => subscription.remove()
    }, [])
}
