import { useEffect, useState } from 'react'

import { useLatestRef } from '@notes/shared/hooks/use-latest-ref'
import { perfMark } from '../utils/perf-mark'
import { sameReadIndex } from '../utils/read-index'
import { loadReadIndex } from '../utils/read-index-cache'
import { useFileStorage } from '@/shared/hooks/use-file-storage'
import { logError } from '@notes/shared/utils/log-error'

import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'
import { PERF_MARK_READ_INDEX_READY } from '@notes/editor/shared/constants/perf-marks'
import { VIRTUAL_READ_MIN_CHARS } from '../constants/virtual-read'
import { NO_READ_INDEX_VERSION } from '@notes/editor/shared/constants/read-text'

const IDLE = { index: null, document: null, version: NO_READ_INDEX_VERSION, failed: false }

export const useReadIndex = ({ value, enabled }) => {
    const { openReadDocument: open } = useFileStorage()
    const eligible = enabled && !!value && value.length >= VIRTUAL_READ_MIN_CHARS
    const [state, setState] = useState(IDLE)
    const [wasEligible, setWasEligible] = useState(eligible)
    const openRef = useLatestRef(open)

    if (wasEligible !== eligible) {
        setWasEligible(eligible)
        if (!eligible) setState(IDLE)
    }

    useEffect(() => {
        if (!eligible) return undefined

        let cancelled = false

        loadReadIndex(value, openRef.current)
            .then(({ document, columns }) => {
                if (cancelled) return

                perfMark(PERF_MARK_READ_INDEX_READY)

                setState((current) => (
                    sameReadIndex(current.index, columns)
                        ? { ...current, document, version: current.version + 1 }
                        : { index: columns, document, version: current.version + 1, failed: false }
                ))
            })
            .catch((error) => {
                logError(LOG_MESSAGES.ERROR_SCANNING_NOTE_BLOCKS, error)
                if (!cancelled) setState({ index: null, document: null, version: NO_READ_INDEX_VERSION, failed: true })
            })

        return () => {
            cancelled = true
        }
    }, [eligible, value, openRef])

    return {
        virtual: eligible && !state.failed,
        readIndex: eligible ? state.index : null,
        readDocument: eligible ? state.document : null,
        readVersion: state.version
    }
}
