import { useCallback, useContext, useMemo } from 'react'

import { useDailyNoteSettings } from './use-daily-note-settings'
import { useDrawerState } from './use-drawer-state'
import { useFolders } from './use-folders'
import { useRecentNotes } from './use-recent-notes'
import { useSettings } from './use-settings'
import { PinnedContext } from '@/shared/context/pinned-context'
import { useLatestRef } from '@/ui/hooks/use-latest-ref'
import { noteIdToPath } from '@/shared/utils/note-ids'
import { buildFolderPathById } from '@/shared/utils/note-path'

export const useRenamePaths = () => {
    const { activeFolderTree } = useFolders()
    const treeRef = useLatestRef(activeFolderTree)
    const { renamePaths: renamePinned } = useContext(PinnedContext)
    const { renamePaths: renameRecents } = useRecentNotes()
    const { renamePaths: renameDrawer } = useDrawerState()
    const { renamePaths: renameRepository } = useSettings()
    const { renamePaths: renameDailyNote } = useDailyNoteSettings()

    const renamePaths = useCallback((from, to) => {
        if (!from || !to || from === to) return

        renamePinned(from, to)
        renameRecents(from, to)
        renameDrawer(from, to)
        renameRepository(from, to)
        renameDailyNote(from, to)
    }, [renamePinned, renameRecents, renameDrawer, renameRepository, renameDailyNote])

    const renameNote = useCallback((fromId, toId) => {
        const pathByFolderId = buildFolderPathById(treeRef.current)
        const from = noteIdToPath(fromId, pathByFolderId)
        const to = noteIdToPath(toId, pathByFolderId)

        if (from && to) renamePaths(from, to)
    }, [treeRef, renamePaths])

    return useMemo(() => ({ renamePaths, renameNote }), [renamePaths, renameNote])
}
