import { createContext, useContext, useMemo } from 'react'

import { NAVIGATION_PHASES } from '@/shared/constants/navigation-phase'

const DEFAULT_NAVIGATION = { phase: NAVIGATION_PHASES.READY, isReady: true }

const NavigationReadinessContext = createContext(DEFAULT_NAVIGATION)

export const NavigationReadinessProvider = ({ readiness, children }) => {
    const { phase, isReady } = readiness

    const value = useMemo(() => ({ phase, isReady }), [phase, isReady])

    return (
        <NavigationReadinessContext value={value}>
            {children}
        </NavigationReadinessContext>
    )
}

export const useNavigationState = () => useContext(NavigationReadinessContext)
