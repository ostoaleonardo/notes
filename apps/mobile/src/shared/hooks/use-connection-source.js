import { useEffect, useMemo, useState } from 'react'

import { useAttachmentFiles } from './use-attachment-files'
import { useNotes } from './use-notes'
import { useFolders } from './use-folders'
import { connectionQueries } from '@/shared/utils/connection-engine'
import { logError } from '@notes/shared/utils/log-error'

import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'

const NO_FILES = []

export function useConnectionSource() {
    const { notes } = useNotes()
    const { activeRepository } = useFolders()
    const listFiles = useAttachmentFiles()
    const [files, setFiles] = useState(NO_FILES)
    const [version, setVersion] = useState(0)

    const repositoryId = activeRepository?.id
    const rootName = activeRepository?.name ?? ''

    useEffect(() => {
        let cancelled = false

        listFiles()
            .then((rows) => {
                if (!cancelled) setFiles(rows)
            })
            .catch((error) => logError(LOG_MESSAGES.ERROR_LISTING_ATTACHMENTS, error))

        return () => { cancelled = true }
    }, [listFiles, notes])

    useEffect(() => {
        if (!repositoryId) return undefined

        let cancelled = false

        connectionQueries.setContext(repositoryId, rootName, files)
            .then((revision) => {
                if (!cancelled) setVersion(revision)
            })
            .catch((error) => logError(LOG_MESSAGES.ERROR_CONNECTIONS_CONTEXT, error))

        return () => { cancelled = true }
    }, [repositoryId, rootName, files, notes])

    const fileById = useMemo(() => new Map(files.map((file) => [file.id, file])), [files])

    return useMemo(() => ({
        repositoryId,
        version,
        fileById
    }), [repositoryId, version, fileById])
}
