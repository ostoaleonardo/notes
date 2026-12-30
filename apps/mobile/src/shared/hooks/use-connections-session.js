import { useCallback, useMemo } from 'react'

import { useBottomSheet } from './use-bottom-sheet'
import { useConnectionQuery } from './use-connection-query'
import { useConnectionSource } from './use-connection-source'
import { useMissingNote } from './use-missing-note'
import { useOpenFile } from './use-open-file'
import { connectionQueries } from '@/shared/utils/connection-engine'
import { getEditorPath } from '@/shared/utils/editor-path'
import { pushOnce } from '@/shared/utils/navigation'

import { CONNECTION_TYPES, PENDING_TABS, PENDING_TAB_PARAM } from '@/shared/constants/connections'
import { ROUTES } from '@/shared/constants/routes'

const EMPTY_SUMMARY = { total: 0, connected: 0, percent: 100, brokenNotes: 0, orphans: 0, unresolved: 0 }

export function useConnectionsSession() {
    const source = useConnectionSource()
    const openFile = useOpenFile()
    const missingNote = useMissingNote()
    const { setMissing } = missingNote
    const relationsSheet = useBottomSheet()
    const originSheet = useBottomSheet()
    const { fileById } = source

    const readSummary = useCallback(
        (repositoryId) => connectionQueries.summary(repositoryId),
        []
    )
    const summary = useConnectionQuery(source, readSummary, EMPTY_SUMMARY)

    const onOpenEntity = useCallback((entity) => {
        relationsSheet.onClose()

        if (entity.type === CONNECTION_TYPES.NOTE) pushOnce(getEditorPath(entity.id))
        else openFile(fileById.get(entity.id))
    }, [relationsSheet, openFile, fileById])

    const onCreate = useCallback((entity) => {
        relationsSheet.onClose()
        setMissing({ title: entity.title, path: '' })
    }, [relationsSheet, setMissing])

    const onOpenPending = useCallback(() => {
        pushOnce({
            pathname: ROUTES.CONNECTIONS_PENDING,
            params: { [PENDING_TAB_PARAM]: PENDING_TABS.ORPHANS }
        })
    }, [])

    return useMemo(() => ({
        source,
        summary,
        missingNote,
        relationsSheet,
        originSheet,
        onOpenEntity,
        onCreate,
        onOpenPending
    }), [
        source,
        summary,
        missingNote,
        relationsSheet,
        originSheet,
        onOpenEntity,
        onCreate,
        onOpenPending
    ])
}
