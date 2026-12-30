import { useCallback, useState } from 'react'

export const useUndoRedoState = () => {
    const [canUndo, setCanUndo] = useState(false)
    const [canRedo, setCanRedo] = useState(false)

    const onHistoryChange = useCallback((history) => {
        setCanUndo(history.canUndo)
        setCanRedo(history.canRedo)
    }, [])

    return { canUndo, canRedo, onHistoryChange }
}
