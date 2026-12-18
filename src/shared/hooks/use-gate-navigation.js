import { useEffect, useRef } from 'react'
import { router } from 'expo-router'

import { ROUTES } from '@/shared/constants/routes'
import { NAVIGATION_PHASES } from '@/shared/constants/navigation-phase'

const getDestination = (previous, phase) => {
    if (previous === NAVIGATION_PHASES.GATE && phase === NAVIGATION_PHASES.READY) {
        return ROUTES.HOME
    }

    if (previous === NAVIGATION_PHASES.READY && phase === NAVIGATION_PHASES.GATE) {
        return ROUTES.REPOSITORY_GATE
    }

    return null
}

export const useGateNavigation = (phase) => {
    const previous = useRef(phase)

    useEffect(() => {
        const destination = getDestination(previous.current, phase)

        previous.current = phase
        if (destination) router.replace(destination)
    }, [phase])
}
