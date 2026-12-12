import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'

import { useFileStorage } from './use-file-storage'
import { useFolders } from './use-folders'
import { useLatestRef } from '@/ui/hooks/use-latest-ref'
import { logError } from '@/shared/utils/log-error'
import {
    getStateRevision,
    subscribeStateRevision,
    trackStateTask
} from '@/shared/utils/repository-state-sync'

const NO_REVISION = -1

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
    const revision = useSyncExternalStore(subscribeStateRevision, getStateRevision)

    const empty = useMemo(() => ({
        repositoryId: null,
        revision: NO_REVISION,
        model: parse(fallback)
    }), [parse, fallback])

    const [stored, setStored] = useState(empty)
    const [failedRoot, setFailedRoot] = useState(null)

    const storedRef = useRef(empty)
    const writeQueueRef = useRef(Promise.resolve())
    const deferredRef = useRef([])

    const repositoryId = activeRepository?.id ?? null
    const repositoryIdRef = useLatestRef(repositoryId)
    const model = stored.repositoryId === repositoryId ? stored.model : empty.model
    const loaded = !repositoryId || stored.repositoryId === repositoryId || failedRoot === repositoryId

    const commit = useCallback((next) => {
        storedRef.current = next
        setStored(next)
    }, [])

    const enqueueWrite = useCallback((targetId, next) => {
        writeQueueRef.current = trackStateTask(writeQueueRef.current
            .then(() => writeState(targetId, file, serialize(next)))
            .catch((error) => logError(saveError, error)))
    }, [file, serialize, saveError, writeState])

    useEffect(() => {
        if (!repositoryId) return

        let cancelled = false

        const takeDeferred = () => {
            const reloading = storedRef.current.repositoryId === repositoryId
            const changes = reloading ? deferredRef.current : []

            deferredRef.current = []

            return changes
        }

        const settle = (base) => {
            const next = takeDeferred().reduce((current, change) => change(current), base)

            commit({ repositoryId, revision, model: next })

            if (!isSame(base, next)) enqueueWrite(repositoryId, next)
        }

        const keepCurrent = () => {
            const current = storedRef.current

            if (current.repositoryId !== repositoryId) return setFailedRoot(repositoryId)
            if (takeDeferred().length > 0) enqueueWrite(repositoryId, current.model)

            commit({ ...current, revision })
        }

        trackStateTask(readState(repositoryId, file, fallback)
            .then((data) => {
                if (!cancelled) settle(parse(data))
            })
            .catch((error) => {
                logError(readError, error)
                if (!cancelled) keepCurrent()
            }))

        return () => {
            cancelled = true
        }
    }, [repositoryId, revision, file, fallback, parse, isSame, readError, readState, commit, enqueueWrite])

    const update = useCallback((change) => {
        const current = storedRef.current
        if (!current.repositoryId || current.repositoryId !== repositoryIdRef.current) return

        const stale = current.revision !== getStateRevision()
        if (stale) deferredRef.current.push(change)

        const next = change(current.model)
        if (isSame(current.model, next)) return

        commit({ ...current, model: next })

        if (!stale) enqueueWrite(current.repositoryId, next)
    }, [commit, repositoryIdRef, isSame, enqueueWrite])

    return useMemo(() => ({ model, update, loaded }), [model, update, loaded])
}
