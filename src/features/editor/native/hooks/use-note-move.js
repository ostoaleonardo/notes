import { useTranslation } from 'react-i18next'

import { useBottomSheet } from '@/shared/hooks/use-bottom-sheet'
import { useNoteActions } from '@/shared/hooks/use-note-actions'
import { useRecentNotes } from '@/shared/hooks/use-recent-notes'
import { useUtils } from '@/shared/hooks/use-utils'
import { showSnackbar } from '@/ui/snackbar/snackbar-host'
import { replaceInSet } from '@/features/editor/native/utils/replace-in-set'
import { attempt } from '@/shared/utils/attempt'

import { DUPLICATE_TITLE_ERROR } from '@/shared/constants/note-errors'
import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { useSingleFlight } from '@/shared/hooks/use-single-flight'

const isDuplicateTitle = (error) => error.code === DUPLICATE_TITLE_ERROR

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

        const { error } = await attempt(async () => {
            await flush?.()

            const moved = await moveNote(id, destinationId)
            if (!moved) return

            if (pinned.has(id)) {
                updatePinned(replaceInSet(pinned, id, moved.path))
            }

            removeRecent(id)
            onMoved?.(moved)
        }, {
            log: LOG_MESSAGES.ERROR_MOVING_NOTE,
            expected: isDuplicateTitle
        })

        if (error) {
            showSnackbar(t(isDuplicateTitle(error) ? 'notes.move.duplicate' : 'notes.move.failed'))
        }

        if (busyRef) busyRef.current = false
    })

    return { sheet, onSelect }
}
