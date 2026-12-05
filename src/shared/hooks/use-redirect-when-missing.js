import { useEffect, useEffectEvent } from 'react'
import { router } from 'expo-router'

import { ROUTES } from '@/shared/constants/routes'

export function useRedirectWhenMissing({
    notes,
    loading,
    pathRef,
    runExclusive,
    isActive = () => true
}) {
    const redirectIfMissing = useEffectEvent(() => {
        runExclusive(() => {
            if (!pathRef.current || !isActive()) return
            if (!notes.some((note) => note.path === pathRef.current)) {
                router.replace(ROUTES.HOME)
            }
        })
    })

    useEffect(() => {
        if (!loading) redirectIfMissing()
    }, [notes, loading])
}
