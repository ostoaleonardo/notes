import { useEffect, useState } from 'react'

import { diffLines } from '@/features/editor/native/utils/diff-lines'

export function useVersionDiff(selected, currentContentRef) {
    const [result, setResult] = useState({ selected: null, diff: null })

    useEffect(() => {
        if (!selected) return undefined

        const task = requestIdleCallback(() => {
            setResult({ selected, diff: diffLines(selected.content, currentContentRef.current.content) })
        })

        return () => cancelIdleCallback(task)
    }, [selected, currentContentRef])

    return result.selected === selected ? result.diff : null
}
