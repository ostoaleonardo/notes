import { useCallback, useContext, useMemo } from 'react'

import { useDailyNoteSettings } from './use-daily-note-settings'
import { useDrawerState } from './use-drawer-state'
import { useRecentNotes } from './use-recent-notes'
import { useSettings } from './use-settings'
import { PinnedContext } from '@/shared/context/pinned-context'
import { noteIdToPath } from '@/shared/utils/note-ids'

export const useRenamePaths = () => {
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
        renamePaths(noteIdToPath(fromId), noteIdToPath(toId))
    }, [renamePaths])

    return useMemo(() => ({ renamePaths, renameNote }), [renamePaths, renameNote])
}
