import { useState } from 'react'

export function useNavigationReadiness({
    loading,
    activeFolder,
    notesLoading
}) {
    const isReady = !loading && !!activeFolder && !notesLoading
    const needsGate = !loading && !activeFolder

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
