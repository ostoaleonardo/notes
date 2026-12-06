import { useState } from 'react'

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

    const showDrawer = !needsGate && beenReady
    const hasResolvedOnce = isReady || needsGate || neededGate || beenReady

    return {
        isReady,
        needsGate,
        showDrawer,
        shouldRenderNothing: loading || !hasResolvedOnce
    }
}
