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
    const { activeFolderTree } = useFolders()
    const { readState, writeState } = useFileStorage()

    const empty = useMemo(() => ({ rootUri: null, model: parse(fallback) }), [parse, fallback])
    const [stored, setStored] = useState(empty)
    const [failedRoot, setFailedRoot] = useState(null)
    const storedRef = useRef(empty)
    const writeQueueRef = useRef(Promise.resolve())

    const rootUri = activeFolderTree[0]?.uri ?? null
    const rootUriRef = useLatestRef(rootUri)
    const model = stored.rootUri === rootUri ? stored.model : empty.model
    const loaded = !rootUri || stored.rootUri === rootUri || failedRoot === rootUri

    const commit = useCallback((next) => {
        storedRef.current = next
        setStored(next)
    }, [])

    useEffect(() => {
        if (!rootUri) return

        let cancelled = false

        readState(rootUri, file, fallback)
            .then((data) => {
                if (!cancelled) commit({ rootUri, model: parse(data) })
            })
            .catch((error) => {
                logError(readError, error)
                if (!cancelled) setFailedRoot(rootUri)
            })

        return () => {
            cancelled = true
        }
    }, [rootUri, file, fallback, parse, readError, readState, commit])

    const update = useCallback((change) => {
        const current = storedRef.current
        if (!current.rootUri || current.rootUri !== rootUriRef.current) return

        const next = change(current.model)
        if (isSame(current.model, next)) return

        commit({ rootUri: current.rootUri, model: next })

        writeQueueRef.current = writeQueueRef.current
            .then(() => writeState(current.rootUri, file, serialize(next)))
            .catch((error) => logError(saveError, error))
    }, [commit, rootUriRef, file, isSame, serialize, saveError, writeState])

    return useMemo(() => ({ model, update, loaded }), [model, update, loaded])
}
