import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'

import { useFileStorage } from './use-file-storage'
import { useFolders } from './use-folders'
import { useLatestRef } from '@notes/shared/hooks/use-latest-ref'
import { logError } from '@notes/shared/utils/log-error'
import { applyStateAction, normalizeState } from '@/shared/utils/state-document'
import {
    getStateRevision,
    queueStateTask,
    subscribeStateRevision
} from '@/shared/utils/repository-state-sync'

const isSameDocument = (first, second) => JSON.stringify(first) === JSON.stringify(second)

export const useRepositoryStateFile = ({ file, readError, saveError }) => {
    const { activeRepository } = useFolders()
    const { readState, updateState } = useFileStorage()
    const revision = useSyncExternalStore(subscribeStateRevision, getStateRevision)

    const empty = useMemo(
        () => ({ repositoryId: null, model: normalizeState(file, null) }),
        [file]
    )

    const [stored, setStored] = useState(empty)
    const [failedRoot, setFailedRoot] = useState(null)

    const storedRef = useRef(empty)
    const sequenceRef = useRef(0)

    const repositoryId = activeRepository?.id ?? null
    const repositoryIdRef = useLatestRef(repositoryId)
    const model = stored.repositoryId === repositoryId ? stored.model : empty.model
    const loaded = !repositoryId || stored.repositoryId === repositoryId || failedRoot === repositoryId

    const commit = useCallback((targetId, next) => {
        const current = storedRef.current
        if (current.repositoryId === targetId && isSameDocument(current.model, next)) return

        storedRef.current = { repositoryId: targetId, model: next }
        setStored(storedRef.current)
    }, [])

    useEffect(() => {
        if (!repositoryId) return

        let cancelled = false
        const sequence = sequenceRef.current

        queueStateTask(() => readState(repositoryId, file, null))
            .then((data) => {
                const outdated = cancelled || sequence !== sequenceRef.current
                if (!outdated) commit(repositoryId, normalizeState(file, data))
            })
            .catch((error) => {
                logError(readError, error)
                if (!cancelled) setFailedRoot(repositoryId)
            })

        return () => {
            cancelled = true
        }
    }, [repositoryId, revision, file, readError, readState, commit])

    const update = useCallback((action) => {
        const current = storedRef.current
        const targetId = current.repositoryId
        if (!targetId || targetId !== repositoryIdRef.current) return

        const sequence = ++sequenceRef.current

        commit(targetId, applyStateAction(file, current.model, action))

        queueStateTask(() => updateState(targetId, file, action))
            .then((document) => {
                const latest = sequence === sequenceRef.current
                if (latest && targetId === repositoryIdRef.current) commit(targetId, document)
            })
            .catch((error) => logError(saveError, error))
    }, [file, saveError, updateState, commit, repositoryIdRef])

    return useMemo(() => ({ model, update, loaded }), [model, update, loaded])
}
