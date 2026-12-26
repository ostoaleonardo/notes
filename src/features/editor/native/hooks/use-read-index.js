import { useEffect, useState } from 'react'

import { useLatestRef } from '@/ui/hooks/use-latest-ref'
import { perfMark } from '../utils/perf-mark'
import { sameReadIndex } from '../utils/read-index'
import { loadReadIndex } from '../utils/read-index-cache'
import { useFileStorage } from '@/shared/hooks/use-file-storage'
import { logError } from '@/shared/utils/log-error'

import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { PERF_MARK_READ_INDEX_READY } from '@/features/editor/shared/constants/perf-marks'
import { VIRTUAL_READ_MIN_CHARS } from '../constants/virtual-read'
import { NO_READ_INDEX_VERSION } from '@/features/editor/shared/constants/read-text'

const IDLE = { index: null, version: NO_READ_INDEX_VERSION, failed: false }

export const useReadIndex = ({ value, enabled }) => {
    const { scanTextBlocks: scan } = useFileStorage()
    const eligible = enabled && !!value && value.length >= VIRTUAL_READ_MIN_CHARS
    const [state, setState] = useState(IDLE)
    const [wasEligible, setWasEligible] = useState(eligible)
    const scanRef = useLatestRef(scan)

    if (wasEligible !== eligible) {
        setWasEligible(eligible)
        if (!eligible) setState(IDLE)
    }

    useEffect(() => {
        if (!eligible) return undefined

        let cancelled = false

        loadReadIndex(value, scanRef.current)
            .then((index) => {
                if (cancelled) return

                perfMark(PERF_MARK_READ_INDEX_READY)

                setState((current) => (
                    sameReadIndex(current.index, index)
                        ? { ...current, version: current.version + 1 }
                        : { index, version: current.version + 1, failed: false }
                ))
            })
            .catch((error) => {
                logError(LOG_MESSAGES.ERROR_SCANNING_NOTE_BLOCKS, error)
                if (!cancelled) setState({ index: null, version: NO_READ_INDEX_VERSION, failed: true })
            })

        return () => {
            cancelled = true
        }
    }, [eligible, value, scanRef])

    return {
        virtual: eligible && !state.failed,
        readIndex: eligible ? state.index : null,
        readVersion: state.version
    }
}
