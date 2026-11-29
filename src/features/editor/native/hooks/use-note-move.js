import { useTranslation } from 'react-i18next'

import { useBottomSheet } from '@/shared/hooks/use-bottom-sheet'
import { useNoteActions } from '@/shared/hooks/use-note-actions'
import { useRecentNotes } from '@/shared/hooks/use-recent-notes'
import { useUtils } from '@/shared/hooks/use-utils'
import { showSnackbar } from '@/ui/snackbar/snackbar-host'
import { logError } from '@/shared/utils/log-error'
import { replaceInSet } from '@/features/editor/native/utils/replace-in-set'

import { DUPLICATE_TITLE_ERROR } from '@/shared/constants/note-errors'
import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { useSingleFlight } from '@/shared/hooks/use-single-flight'

export function useNoteMove({ id, busyRef, flush, onMoved }) {
    const { t } = useTranslation()
    const { moveNote } = useNoteActions()
    const { pinned, updatePinned } = useUtils()
    const { removeRecent } = useRecentNotes()
    const sheet = useBottomSheet()
    const { onClose } = sheet

    const [onSelect] = useSingleFlight(async (destinationId) => {
        onClose()

        if (busyRef) busyRef.current = true

        try {
            await flush?.()

            const moved = await moveNote(id, destinationId)
            if (!moved) return

            if (pinned.has(id)) {
                updatePinned(replaceInSet(pinned, id, moved.path))
            }

            removeRecent(id)
            onMoved?.(moved)
        } catch (error) {
            if (error.code === DUPLICATE_TITLE_ERROR) {
                showSnackbar(t('notes.move.duplicate'))
            } else {
                logError(LOG_MESSAGES.ERROR_MOVING_NOTE, error)
                showSnackbar(t('notes.move.failed'))
            }
        } finally {
            if (busyRef) busyRef.current = false
        }
    })

    return { sheet, onSelect }
}
