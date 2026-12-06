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

    const empty = useMemo(() => ({ repositoryId: null, model: parse(fallback) }), [parse, fallback])
    const [stored, setStored] = useState(empty)
    const [failedRoot, setFailedRoot] = useState(null)
    const storedRef = useRef(empty)
    const writeQueueRef = useRef(Promise.resolve())

    const repositoryId = activeRepository?.id ?? null
    const repositoryIdRef = useLatestRef(repositoryId)
    const model = stored.repositoryId === repositoryId ? stored.model : empty.model
    const loaded = !repositoryId || stored.repositoryId === repositoryId || failedRoot === repositoryId

    const commit = useCallback((next) => {
        storedRef.current = next
        setStored(next)
    }, [])

    useEffect(() => {
        if (!repositoryId) return

        let cancelled = false

        readState(repositoryId, file, fallback)
            .then((data) => {
                if (!cancelled) commit({ repositoryId, model: parse(data) })
            })
            .catch((error) => {
                logError(readError, error)
                if (!cancelled) setFailedRoot(repositoryId)
            })

        return () => {
            cancelled = true
        }
    }, [repositoryId, file, fallback, parse, readError, readState, commit])

    const update = useCallback((change) => {
        const current = storedRef.current
        if (!current.repositoryId || current.repositoryId !== repositoryIdRef.current) return

        const next = change(current.model)
        if (isSame(current.model, next)) return

        commit({ repositoryId: current.repositoryId, model: next })

        writeQueueRef.current = writeQueueRef.current
            .then(() => writeState(current.repositoryId, file, serialize(next)))
            .catch((error) => logError(saveError, error))
    }, [commit, repositoryIdRef, file, isSame, serialize, saveError, writeState])

    return useMemo(() => ({ model, update, loaded }), [model, update, loaded])
}
