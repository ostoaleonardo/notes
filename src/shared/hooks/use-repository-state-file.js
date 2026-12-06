import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { useFileStorage } from './use-file-storage'
import { useFolders } from './use-folders'
import { useLatestRef } from '@/ui/hooks/use-latest-ref'
import { logError } from '@/shared/utils/log-error'

export const useRepositoryStateFile = ({
    file,
    fallback,
    parse,
    serialize,
    isSame = Object.is,
    readError,
    saveError
}) => {
    const { activeRepository } = useFolders()
    const { readState, writeState } = useFileStorage()

    const empty = useMemo(() => ({ rootPath: null, model: parse(fallback) }), [parse, fallback])
    const [stored, setStored] = useState(empty)
    const [failedRoot, setFailedRoot] = useState(null)
    const storedRef = useRef(empty)
    const writeQueueRef = useRef(Promise.resolve())

    const rootPath = activeRepository?.rootPath ?? null
    const rootPathRef = useLatestRef(rootPath)
    const model = stored.rootPath === rootPath ? stored.model : empty.model
    const loaded = !rootPath || stored.rootPath === rootPath || failedRoot === rootPath

    const commit = useCallback((next) => {
        storedRef.current = next
        setStored(next)
    }, [])

    useEffect(() => {
        if (!rootPath) return

        let cancelled = false

        readState(rootPath, file, fallback)
            .then((data) => {
                if (!cancelled) commit({ rootPath, model: parse(data) })
            })
            .catch((error) => {
                logError(readError, error)
                if (!cancelled) setFailedRoot(rootPath)
            })

        return () => {
            cancelled = true
        }
    }, [rootPath, file, fallback, parse, readError, readState, commit])

    const update = useCallback((change) => {
        const current = storedRef.current
        if (!current.rootPath || current.rootPath !== rootPathRef.current) return

        const next = change(current.model)
        if (isSame(current.model, next)) return

        commit({ rootPath: current.rootPath, model: next })

        writeQueueRef.current = writeQueueRef.current
            .then(() => writeState(current.rootPath, file, serialize(next)))
            .catch((error) => logError(saveError, error))
    }, [commit, rootPathRef, file, isSame, serialize, saveError, writeState])

    return useMemo(() => ({ model, update, loaded }), [model, update, loaded])
}
