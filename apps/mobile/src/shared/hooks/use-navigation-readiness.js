import { useState } from 'react'

import { NAVIGATION_PHASES } from '@/shared/constants/navigation-phase'

export function useNavigationReadiness({
    loading,
    activeRepository,
    notesLoading
}) {
    const isReady = !loading && !!activeRepository && !notesLoading
    const needsGate = !loading && !activeRepository

    const [history, setHistory] = useState({ neededGate: false, beenReady: false })
    const neededGate = history.neededGate || needsGate
    const beenReady = !needsGate && (history.beenReady || isReady)

    if (neededGate !== history.neededGate || beenReady !== history.beenReady) {
        setHistory({ neededGate, beenReady })
    }

    const phase = resolvePhase({ loading, needsGate, beenReady, neededGate })

    return { phase, isReady }
}

const resolvePhase = ({ loading, needsGate, beenReady, neededGate }) => {
    if (loading) return NAVIGATION_PHASES.BOOTING
    if (needsGate) return NAVIGATION_PHASES.GATE
    if (beenReady) return NAVIGATION_PHASES.READY

    return neededGate ? NAVIGATION_PHASES.GATE : NAVIGATION_PHASES.BOOTING
}
