import { useEffect, useMemo, useState } from 'react'

import { useAttachmentFiles } from './use-attachment-files'
import { useNotes } from './use-notes'
import { useFolders } from './use-folders'
import { getConnectionModel } from '@/shared/utils/connection-model-cache'
import { logError } from '@/shared/utils/log-error'

import { LOG_MESSAGES } from '@/shared/constants/log-messages'

const NO_FILES = []

export function useConnectionModel() {
    const { notes, folderPathByNote } = useNotes()
    const { activeFolder, getRootRepository } = useFolders()
    const listFiles = useAttachmentFiles()
    const [files, setFiles] = useState(NO_FILES)

    useEffect(() => {
        let cancelled = false

        listFiles()
            .then((rows) => {
                if (!cancelled) setFiles(rows)
            })
            .catch((error) => logError(LOG_MESSAGES.ERROR_LISTING_ATTACHMENTS, error))

        return () => { cancelled = true }
    }, [listFiles, notes])

    const rootName = activeFolder ? getRootRepository(activeFolder).alias : ''

    return useMemo(() => (
        getConnectionModel({ notes, folderPathByNote, files, rootName })
    ), [notes, folderPathByNote, files, rootName])
}
