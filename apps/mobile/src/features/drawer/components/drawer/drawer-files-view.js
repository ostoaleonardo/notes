import { useCallback, useEffect, useState } from 'react'

import { DrawerList } from './drawer-list'
import { DrawerFilesEmpty } from './drawer-empty'
import { DrawerFileItem } from './drawer-file-item'

import { useAttachmentFiles } from '@/shared/hooks/use-attachment-files'
import { useOpenFile } from '@/shared/hooks/use-open-file'
import { logError } from '@notes/shared/utils/log-error'

import { FILE_KINDS } from '@notes/shared/constants/file-types'
import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'

export const DrawerFilesView = ({ closeDrawer }) => {
    const listFiles = useAttachmentFiles()
    const [rows, setRows] = useState([])

    useEffect(() => {
        let cancelled = false

        listFiles()
            .then((files) => {
                if (!cancelled) setRows(files)
            })
            .catch((error) => logError(LOG_MESSAGES.ERROR_LISTING_ATTACHMENTS, error))

        return () => { cancelled = true }
    }, [listFiles])

    const openFile = useOpenFile()

    const onOpenFile = useCallback((file) => {
        if (file.kind === FILE_KINDS.IMAGE) closeDrawer()
        openFile(file)
    }, [closeDrawer, openFile])

    const renderItem = useCallback(({ item }) => (
        <DrawerFileItem
            file={item}
            onOpenFile={onOpenFile}
        />
    ), [onOpenFile])

    return (
        <DrawerList
            data={rows}
            renderItem={renderItem}
            ListEmptyComponent={DrawerFilesEmpty}
        />
    )
}
